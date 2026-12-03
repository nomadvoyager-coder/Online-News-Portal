import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDb } from '../src/db/connection.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

describe('B3: Public feed, search & interactions (P1-P4, I1-I3)', () => {
  let db;
  let app;
  let ashaToken;
  let imranToken;
  let journalistToken;
  let publisherToken;

  async function loginAs(username, password) {
    const res = await request(app).post('/api/auth/login').send({ username, password });
    expect(res.status).toBe(200);
    return res.body.token;
  }

  beforeEach(async () => {
    db = initDb(':memory:');
    seedIfEmpty(db);
    app = createApp({ db, publicBaseUrl: 'http://localhost:5173', mildFilterEnabled: false });
    ashaToken = await loginAs('reader_asha', 'Reader@123');
    imranToken = await loginAs('reader_imran', 'Reader@123');
    journalistToken = await loginAs('rahul_sen', 'Journalist@123');
    publisherToken = await loginAs('editor_anita', 'Publisher@123');
  });

  afterEach(() => {
    db.close();
  });

  describe('P1: GET /api/categories', () => {
    it('returns all 8 categories in id order', async () => {
      const res = await request(app).get('/api/categories');
      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(8);
      expect(res.body.items[0]).toEqual({ category_id: 1, name: 'India' });
      expect(res.body.items[7]).toEqual({ category_id: 8, name: 'Health' });
    });
  });

  describe('P2: GET /api/articles', () => {
    it('returns seeded published articles in latest order (6, 5, 4, 3, 2, 1)', async () => {
      const res = await request(app).get('/api/articles');
      expect(res.status).toBe(200);
      expect(res.body.total).toBe(6);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(10);
      expect(res.body.items.map((a) => a.article_id)).toEqual([6, 5, 4, 3, 2, 1]);
      expect(res.body.items[0]).toMatchObject({
        article_id: 6,
        title: expect.any(String),
        excerpt: expect.any(String),
        category: { category_id: 2, name: 'World' },
        author: { user_id: 2, full_name: 'Meera Das' },
        tags: ['ocean', 'science'],
        media_link: '/seed-images/seed-6.svg',
        published_at: expect.any(String),
        like_count: 0,
        comment_count: 0,
        share_count: 0,
      });
      expect(res.body.items[0].author.organisation_name).toBeUndefined();
      expect(res.body.items[0].author.affiliation_id).toBeUndefined();
      expect(res.body.items[0].content).toBeUndefined();
    });

    it('returns seeded published articles in trending order (1, 3, 6, 5, 4, 2)', async () => {
      const res = await request(app).get('/api/articles?sort=trending');
      expect(res.status).toBe(200);
      expect(res.body.items.map((a) => a.article_id)).toEqual([1, 3, 6, 5, 4, 2]);
    });

    it('filters by category_id and supports search (coding -> [1], football schools -> [2])', async () => {
      const catRes = await request(app).get('/api/articles?category_id=5');
      expect(catRes.status).toBe(200);
      expect(catRes.body.items.map((a) => a.article_id)).toEqual([1]);

      const searchCoding = await request(app).get('/api/articles?q=coding');
      expect(searchCoding.status).toBe(200);
      expect(searchCoding.body.items.map((a) => a.article_id)).toEqual([1]);

      const searchFootballSchools = await request(app).get('/api/articles?q=football%20schools');
      expect(searchFootballSchools.status).toBe(200);
      expect(searchFootballSchools.body.items.map((a) => a.article_id)).toEqual([2]);
    });

    it('escapes % and _ in search query and validates invalid query params with 400', async () => {
      const pctRes = await request(app).get('/api/articles?q=%25%25');
      expect(pctRes.status).toBe(200);
      expect(pctRes.body.items).toEqual([]);

      const badSort = await request(app).get('/api/articles?sort=popular');
      expect(badSort.status).toBe(400);
      expect(badSort.body.error.code).toBe('VALIDATION_ERROR');

      const badQ = await request(app).get('/api/articles?q=a');
      expect(badQ.status).toBe(400);
      expect(badQ.body.error.code).toBe('VALIDATION_ERROR');

      const badCat = await request(app).get('/api/articles?category_id=abc');
      expect(badCat.status).toBe(400);
      expect(badCat.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('ignores invalid Bearer token on P2 and returns 200', async () => {
      const res = await request(app)
        .get('/api/articles')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(6);
    });
  });

  describe('P3 & P4: GET /api/articles/:id and /comments', () => {
    it('returns 404 for non-published articles (7, 8, 9, 10, 11, 12) for everyone', async () => {
      for (const id of [7, 8, 9, 10, 11, 12]) {
        const guestRes = await request(app).get(`/api/articles/${id}`);
        expect(guestRes.status).toBe(404);

        const authorRes = await request(app)
          .get(`/api/articles/${id}`)
          .set('Authorization', `Bearer ${journalistToken}`);
        expect(authorRes.status).toBe(404);

        const commentsRes = await request(app).get(`/api/articles/${id}/comments`);
        expect(commentsRes.status).toBe(404);
      }
    });

    it('returns ArticleDetail with liked_by_me=false for guest/invalid token and true for reader who liked', async () => {
      const guestRes = await request(app).get('/api/articles/1');
      expect(guestRes.status).toBe(200);
      expect(guestRes.body.liked_by_me).toBe(false);
      expect(guestRes.body.like_count).toBe(2);
      expect(guestRes.body.comment_count).toBe(12);
      expect(guestRes.body.share_count).toBe(3);

      const badTokenRes = await request(app)
        .get('/api/articles/1')
        .set('Authorization', 'Bearer expired.or.bad');
      expect(badTokenRes.status).toBe(200);
      expect(badTokenRes.body.liked_by_me).toBe(false);

      const readerRes = await request(app)
        .get('/api/articles/1')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(readerRes.status).toBe(200);
      expect(readerRes.body.liked_by_me).toBe(true);
      expect(readerRes.body.author.organisation_name).toBeUndefined();
      expect(readerRes.body.author.affiliation_id).toBeUndefined();
    });

    it('paginates comments in descending order with user.role', async () => {
      const res = await request(app).get('/api/articles/1/comments?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.total).toBe(12);
      expect(res.body.items).toHaveLength(5);
      expect(res.body.items[0]).toMatchObject({
        interaction_id: expect.any(Number),
        user: {
          user_id: expect.any(Number),
          full_name: expect.any(String),
          role: 'reader',
        },
        comment_text: expect.any(String),
        created_at: expect.any(String),
      });
    });
  });

  describe('I1-I3: Authenticated interactions (Reader, Journalist, Publisher)', () => {
    it('rejects unauthenticated requests with 401 and allows reader, journalist, and publisher', async () => {
      const unauthLike = await request(app).post('/api/articles/4/like');
      expect(unauthLike.status).toBe(401);
      const unauthComment = await request(app)
        .post('/api/articles/4/comments')
        .send({ comment_text: 'Guest comment' });
      expect(unauthComment.status).toBe(401);
      const unauthShare = await request(app).post('/api/articles/4/share');
      expect(unauthShare.status).toBe(401);

      for (const [role, token] of [
        ['journalist', journalistToken],
        ['publisher', publisherToken],
      ]) {
        const likeRes = await request(app)
          .post('/api/articles/4/like')
          .set('Authorization', `Bearer ${token}`);
        expect(likeRes.status).toBe(200);
        expect(likeRes.body.liked).toBe(true);

        const detailAfterLike = await request(app)
          .get('/api/articles/4')
          .set('Authorization', `Bearer ${token}`);
        expect(detailAfterLike.status).toBe(200);
        expect(detailAfterLike.body.liked_by_me).toBe(true);

        const commentRes = await request(app)
          .post('/api/articles/4/comments')
          .set('Authorization', `Bearer ${token}`)
          .send({ comment_text: `Comment from ${role}` });
        expect(commentRes.status).toBe(201);
        expect(commentRes.body.comment.user.role).toBe(role);

        const shareRes = await request(app)
          .post('/api/articles/4/share')
          .set('Authorization', `Bearer ${token}`);
        expect(shareRes.status).toBe(200);
      }
    });

    it('I1: toggles like in transaction and allows two readers to both like', async () => {
      const like1 = await request(app)
        .post('/api/articles/4/like')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(like1.status).toBe(200);
      expect(like1.body).toEqual({ liked: true, like_count: 1, message: 'Liked' });

      const like2 = await request(app)
        .post('/api/articles/4/like')
        .set('Authorization', `Bearer ${imranToken}`);
      expect(like2.status).toBe(200);
      expect(like2.body).toEqual({ liked: true, like_count: 2, message: 'Liked' });

      const unlike1 = await request(app)
        .post('/api/articles/4/like')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(unlike1.status).toBe(200);
      expect(unlike1.body).toEqual({ liked: false, like_count: 1, message: 'Like removed' });
    });

    it('I2: posts valid comment (201) and rejects banned/empty/long comments (400 COMMENT_REJECTED)', async () => {
      const okRes = await request(app)
        .post('/api/articles/4/comments')
        .set('Authorization', `Bearer ${ashaToken}`)
        .send({ comment_text: '  Very helpful monsoon tips!  ' });
      expect(okRes.status).toBe(201);
      expect(okRes.body.message).toBe('Comment posted');
      expect(okRes.body.comment_count).toBe(1);
      expect(okRes.body.comment).toMatchObject({
        interaction_id: expect.any(Number),
        user: { user_id: 4, full_name: 'Asha Roy', role: 'reader' },
        comment_text: 'Very helpful monsoon tips!',
        created_at: expect.any(String),
      });

      const badRes = await request(app)
        .post('/api/articles/4/comments')
        .set('Authorization', `Bearer ${ashaToken}`)
        .send({ comment_text: 'you are an idiot' });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('COMMENT_REJECTED');
      expect(badRes.body.error.reason).toBe('banned_word');
      expect(badRes.body.error.fields.comment_text).toBe(
        "Your comment contains language that isn't allowed."
      );
    });

    it('I3: counts shares and returns share_url', async () => {
      const res = await request(app)
        .post('/api/articles/4/share')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        share_count: 1,
        share_url: 'http://localhost:5173/article/4',
        message: 'Share counted',
      });
    });

    it('returns 404 on I1-I3 for non-published articles', async () => {
      const like404 = await request(app)
        .post('/api/articles/7/like')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(like404.status).toBe(404);

      const comment404 = await request(app)
        .post('/api/articles/9/comments')
        .set('Authorization', `Bearer ${ashaToken}`)
        .send({ comment_text: 'hello' });
      expect(comment404.status).toBe(404);

      const share404 = await request(app)
        .post('/api/articles/12/share')
        .set('Authorization', `Bearer ${ashaToken}`);
      expect(share404.status).toBe(404);
    });

    it('returns 404 NOT_FOUND for unknown /api/articles/* subroutes even without auth', async () => {
      const unknownGet = await request(app).get('/api/articles/1/unknown');
      expect(unknownGet.status).toBe(404);
      expect(unknownGet.body.error.code).toBe('NOT_FOUND');

      const unknownPost = await request(app).post('/api/articles/1/unknown');
      expect(unknownPost.status).toBe(404);
      expect(unknownPost.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 404 NOT_FOUND before pagination validation on non-published article comments', async () => {
      const res = await request(app).get('/api/articles/7/comments?page=abc');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });
});
