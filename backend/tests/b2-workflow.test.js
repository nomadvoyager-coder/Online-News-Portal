import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDb } from '../src/db/connection.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

describe('B2: Journalist & Publisher workflows (J1-J7, R1-R6)', () => {
  let db;
  let app;
  let rahulToken;
  let meeraToken;
  let publisherToken;
  let readerToken;

  const validArticleBody = {
    title: '  New Metro Line Opens in Bengaluru  ',
    content:
      'Commuters in Bengaluru celebrated the opening of the new metro corridor today.\n' +
      'Officials said the line will cut travel time by forty percent across the eastern IT belt and ease peak-hour congestion.',
    category_id: 1,
    tags: ['  Metro ', 'bengaluru', 'METRO', 'Transit'],
    media_link: 'https://example.com/images/metro.jpg',
  };

  async function loginAs(username, password) {
    const res = await request(app).post('/api/auth/login').send({ username, password });
    expect(res.status).toBe(200);
    return res.body.token;
  }

  beforeEach(async () => {
    db = initDb(':memory:');
    seedIfEmpty(db);
    app = createApp({ db });
    rahulToken = await loginAs('rahul_sen', 'Journalist@123');
    meeraToken = await loginAs('meera_das', 'Journalist@123');
    publisherToken = await loginAs('editor_anita', 'Publisher@123');
    readerToken = await loginAs('reader_asha', 'Reader@123');
  });

  afterEach(() => {
    db.close();
  });

  describe('Full lifecycle: J1 -> J4 -> J5 -> R1/R2 -> R5 -> J2/J3 -> J4 -> J5 -> R3 -> R6', () => {
    it('completes the full editorial workflow and soft-delete', async () => {
      // J1: Create draft
      const createRes = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);

      expect(createRes.status).toBe(201);
      expect(createRes.body.message).toBe('Draft saved');
      const created = createRes.body.article;
      expect(created).toMatchObject({
        article_id: expect.any(Number),
        title: 'New Metro Line Opens in Bengaluru',
        content: validArticleBody.content,
        category_id: 1,
        category: { category_id: 1, name: 'India' },
        media_link: 'https://example.com/images/metro.jpg',
        tags: ['metro', 'bengaluru', 'transit'],
        status: 'draft',
        review_note: null,
        reviewed_at: null,
        submitted_at: null,
        published_at: null,
        like_count: 0,
        comment_count: 0,
        share_count: 0,
      });
      const articleId = created.article_id;

      // J4: Update draft & replace tags in transaction
      const updatedBody = {
        title: 'Bengaluru Metro Phase 2B Opens',
        content:
          'Updated report: Commuters in Bengaluru welcomed the inauguration of Phase 2B.\n' +
          'The corridor connects major tech parks with central railway stations and operates every five minutes.',
        category_id: 5,
        tags: ['Infrastructure', 'Bengaluru'],
        media_link: null,
      };
      const updateRes = await request(app)
        .put(`/api/journalist/articles/${articleId}`)
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(updatedBody);

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.message).toBe('Changes saved');
      expect(updateRes.body.article).toMatchObject({
        article_id: articleId,
        title: 'Bengaluru Metro Phase 2B Opens',
        category_id: 5,
        category: { category_id: 5, name: 'Technology' },
        tags: ['infrastructure', 'bengaluru'],
        media_link: null,
        status: 'draft',
      });
      expect(updateRes.body.article.updated_at >= created.updated_at).toBe(true);

      // J5: Submit for review
      const submitRes = await request(app)
        .post(`/api/journalist/articles/${articleId}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      expect(submitRes.status).toBe(200);
      expect(submitRes.body.message).toBe('Article submitted for review');
      expect(submitRes.body.article.status).toBe('pending');
      expect(submitRes.body.article.submitted_at).toEqual(expect.any(String));

      // R1: Publisher views queue (ordered submitted_at ASC, article_id ASC)
      const queueRes = await request(app)
        .get('/api/publisher/queue?page=1&limit=20')
        .set('Authorization', `Bearer ${publisherToken}`);

      expect(queueRes.status).toBe(200);
      const queuedItem = queueRes.body.items.find((item) => item.article_id === articleId);
      expect(queuedItem).toBeDefined();
      expect(queuedItem).toMatchObject({
        article_id: articleId,
        title: 'Bengaluru Metro Phase 2B Opens',
        excerpt: expect.any(String),
        category: { category_id: 5, name: 'Technology' },
        author: { user_id: expect.any(Number), full_name: 'Rahul Sen' },
        tags: ['infrastructure', 'bengaluru'],
        media_link: null,
        submitted_at: expect.any(String),
      });
      expect(queuedItem.content).toBeUndefined();

      // R2: Publisher views article detail
      const reviewRes = await request(app)
        .get(`/api/publisher/articles/${articleId}`)
        .set('Authorization', `Bearer ${publisherToken}`);

      expect(reviewRes.status).toBe(200);
      expect(reviewRes.body).toMatchObject({
        article_id: articleId,
        title: 'Bengaluru Metro Phase 2B Opens',
        content: updatedBody.content,
        status: 'pending',
        published_at: null,
      });

      // R5: Publisher requests changes
      const reqChangesRes = await request(app)
        .post(`/api/publisher/articles/${articleId}/request-changes`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ comment: '  Please add passenger capacity figures from BMRCL.  ' });

      expect(reqChangesRes.status).toBe(200);
      expect(reqChangesRes.body.message).toBe('Changes requested');
      expect(reqChangesRes.body.article.status).toBe('modification_required');

      // J2 & J3: Journalist sees modification_required + review_note
      const listRes = await request(app)
        .get('/api/journalist/articles?status=modification_required')
        .set('Authorization', `Bearer ${rahulToken}`);

      expect(listRes.status).toBe(200);
      const listed = listRes.body.items.find((item) => item.article_id === articleId);
      expect(listed).toBeDefined();
      expect(listed.content).toBeUndefined();
      expect(listed.excerpt).toEqual(expect.any(String));
      expect(listed.review_note).toBe('Please add passenger capacity figures from BMRCL.');

      const detailRes = await request(app)
        .get(`/api/journalist/articles/${articleId}`)
        .set('Authorization', `Bearer ${rahulToken}`);

      expect(detailRes.status).toBe(200);
      expect(detailRes.body.review_note).toBe('Please add passenger capacity figures from BMRCL.');

      // J4 & J5: Journalist edits and resubmits
      const editAfterChangesRes = await request(app)
        .put(`/api/journalist/articles/${articleId}`)
        .set('Authorization', `Bearer ${rahulToken}`)
        .send({
          ...updatedBody,
          content: updatedBody.content + ' BMRCL estimates 300,000 daily riders on the route.',
        });
      expect(editAfterChangesRes.status).toBe(200);
      expect(editAfterChangesRes.body.article.status).toBe('modification_required');

      const resubmitRes = await request(app)
        .post(`/api/journalist/articles/${articleId}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(resubmitRes.status).toBe(200);
      expect(resubmitRes.body.message).toBe('Article submitted for review');
      expect(resubmitRes.body.article.status).toBe('pending');

      // R3: Publisher accepts -> published, review_note cleared
      const acceptRes = await request(app)
        .post(`/api/publisher/articles/${articleId}/accept`)
        .set('Authorization', `Bearer ${publisherToken}`);

      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.message).toBe('Article published');
      expect(acceptRes.body.article.status).toBe('published');
      expect(acceptRes.body.article.published_at).toEqual(expect.any(String));

      const journalistAfterAccept = await request(app)
        .get(`/api/journalist/articles/${articleId}`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(journalistAfterAccept.status).toBe(200);
      expect(journalistAfterAccept.body.review_note).toBeNull();

      // R6: Publisher deletes published article
      const pubDeleteRes = await request(app)
        .delete(`/api/publisher/articles/${articleId}`)
        .set('Authorization', `Bearer ${publisherToken}`);

      expect(pubDeleteRes.status).toBe(200);
      expect(pubDeleteRes.body.message).toBe('Article removed');

      // Deleted article gives 404 to both journalist and publisher
      const j3AfterDel = await request(app)
        .get(`/api/journalist/articles/${articleId}`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(j3AfterDel.status).toBe(404);

      const r2AfterDel = await request(app)
        .get(`/api/publisher/articles/${articleId}`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(r2AfterDel.status).toBe(404);
    });
  });

  describe('Recall (J6), Reject (R4), and Journalist Delete (J7)', () => {
    it('J6 recalls pending article back to draft and clears submitted_at', async () => {
      const createRes = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = createRes.body.article.article_id;

      await request(app)
        .post(`/api/journalist/articles/${id}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      const recallRes = await request(app)
        .post(`/api/journalist/articles/${id}/recall`)
        .set('Authorization', `Bearer ${rahulToken}`);

      expect(recallRes.status).toBe(200);
      expect(recallRes.body.message).toBe('Article recalled to drafts');
      expect(recallRes.body.article.status).toBe('draft');
      expect(recallRes.body.article.submitted_at).toBeNull();
    });

    it('R4 rejects pending article with reason', async () => {
      const createRes = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = createRes.body.article.article_id;

      await request(app)
        .post(`/api/journalist/articles/${id}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      const rejectRes = await request(app)
        .post(`/api/publisher/articles/${id}/reject`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ reason: '  Sources could not be independently verified.  ' });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.message).toBe('Article rejected');
      expect(rejectRes.body.article.status).toBe('rejected');

      // Journalist sees review_note
      const j3 = await request(app)
        .get(`/api/journalist/articles/${id}`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(j3.body.review_note).toBe('Sources could not be independently verified.');

      // Publisher no longer sees rejected article
      const r2 = await request(app)
        .get(`/api/publisher/articles/${id}`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(r2.status).toBe(404);
    });

    it('J7 soft-deletes own article and excludes it from J2', async () => {
      const createRes = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = createRes.body.article.article_id;

      const delRes = await request(app)
        .delete(`/api/journalist/articles/${id}`)
        .set('Authorization', `Bearer ${rahulToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.message).toBe('Article deleted');

      const listRes = await request(app)
        .get('/api/journalist/articles?limit=50')
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(listRes.body.items.some((a) => a.article_id === id)).toBe(false);
    });
  });

  describe('Illegal transitions (409 INVALID_STATE) & Publisher visibility (404)', () => {
    it('rejects all illegal journalist transitions with 409 INVALID_STATE', async () => {
      // Create draft
      const c1 = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const draftId = c1.body.article.article_id;

      // Recall from draft -> 409
      const recallDraft = await request(app)
        .post(`/api/journalist/articles/${draftId}/recall`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(recallDraft.status).toBe(409);
      expect(recallDraft.body.error.code).toBe('INVALID_STATE');

      // Submit -> pending
      await request(app)
        .post(`/api/journalist/articles/${draftId}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      // Edit pending -> 409 (even with invalid body, check order 409 before 400!)
      const editPending = await request(app)
        .put(`/api/journalist/articles/${draftId}`)
        .set('Authorization', `Bearer ${rahulToken}`)
        .send({ title: 'bad' });
      expect(editPending.status).toBe(409);
      expect(editPending.body.error.code).toBe('INVALID_STATE');

      // Submit pending -> 409
      const submitPending = await request(app)
        .post(`/api/journalist/articles/${draftId}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(submitPending.status).toBe(409);
      expect(submitPending.body.error.code).toBe('INVALID_STATE');

      // Reject -> rejected
      await request(app)
        .post(`/api/publisher/articles/${draftId}/reject`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ reason: 'Duplicate coverage of existing story.' });

      // Edit rejected -> 409
      const editRejected = await request(app)
        .put(`/api/journalist/articles/${draftId}`)
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      expect(editRejected.status).toBe(409);

      // Resubmit rejected -> 409
      const submitRejected = await request(app)
        .post(`/api/journalist/articles/${draftId}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(submitRejected.status).toBe(409);

      // Recall rejected -> 409
      const recallRejected = await request(app)
        .post(`/api/journalist/articles/${draftId}/recall`)
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(recallRejected.status).toBe(409);
    });

    it('rejects all illegal publisher transitions with 409 and non-visible states with 404', async () => {
      const c1 = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = c1.body.article.article_id;

      // Publisher cannot see draft (404)
      const pubDraft = await request(app)
        .get(`/api/publisher/articles/${id}`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(pubDraft.status).toBe(404);

      const pubAcceptDraft = await request(app)
        .post(`/api/publisher/articles/${id}/accept`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(pubAcceptDraft.status).toBe(404);

      // Submit -> pending
      await request(app)
        .post(`/api/journalist/articles/${id}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      // Publisher cannot delete pending (409)
      const delPending = await request(app)
        .delete(`/api/publisher/articles/${id}`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(delPending.status).toBe(409);
      expect(delPending.body.error.code).toBe('INVALID_STATE');

      // Accept -> published
      await request(app)
        .post(`/api/publisher/articles/${id}/accept`)
        .set('Authorization', `Bearer ${publisherToken}`);

      // Accept published -> 409
      const acceptPub = await request(app)
        .post(`/api/publisher/articles/${id}/accept`)
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(acceptPub.status).toBe(409);

      // Reject published with invalid body -> 409 (state before validation!)
      const rejectPub = await request(app)
        .post(`/api/publisher/articles/${id}/reject`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ reason: 'x' });
      expect(rejectPub.status).toBe(409);
      expect(rejectPub.body.error.code).toBe('INVALID_STATE');

      // Request-changes published with invalid body -> 409 (state before validation!)
      const rcPub = await request(app)
        .post(`/api/publisher/articles/${id}/request-changes`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ comment: '' });
      expect(rcPub.status).toBe(409);
      expect(rcPub.body.error.code).toBe('INVALID_STATE');
    });
  });

  describe('Check order: 401 -> 403 role -> 404 id -> 403 ownership -> 409 state -> 400 validation', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await request(app).get('/api/journalist/articles');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');

      const resPub = await request(app).get('/api/publisher/queue');
      expect(resPub.status).toBe(401);
      expect(resPub.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('returns 403 FORBIDDEN when reader or wrong role accesses journalist/publisher routes', async () => {
      const journalistEndpoints = [
        ['get', '/api/journalist/articles'],
        ['post', '/api/journalist/articles'],
        ['get', '/api/journalist/articles/1'],
        ['put', '/api/journalist/articles/1'],
        ['post', '/api/journalist/articles/1/submit'],
        ['post', '/api/journalist/articles/1/recall'],
        ['delete', '/api/journalist/articles/1'],
      ];
      for (const [method, path] of journalistEndpoints) {
        const rReader = await request(app)[method](path).set('Authorization', `Bearer ${readerToken}`);
        expect(rReader.status).toBe(403);
        expect(rReader.body.error.code).toBe('FORBIDDEN');

        const rPub = await request(app)[method](path).set('Authorization', `Bearer ${publisherToken}`);
        expect(rPub.status).toBe(403);
        expect(rPub.body.error.code).toBe('FORBIDDEN');
      }

      const publisherEndpoints = [
        ['get', '/api/publisher/queue'],
        ['get', '/api/publisher/articles/1'],
        ['post', '/api/publisher/articles/1/accept'],
        ['post', '/api/publisher/articles/1/reject'],
        ['post', '/api/publisher/articles/1/request-changes'],
        ['delete', '/api/publisher/articles/1'],
      ];
      for (const [method, path] of publisherEndpoints) {
        const rReader = await request(app)[method](path).set('Authorization', `Bearer ${readerToken}`);
        expect(rReader.status).toBe(403);
        expect(rReader.body.error.code).toBe('FORBIDDEN');

        const rJour = await request(app)[method](path).set('Authorization', `Bearer ${rahulToken}`);
        expect(rJour.status).toBe(403);
        expect(rJour.body.error.code).toBe('FORBIDDEN');
      }
    });

    it('returns 404 for non-numeric, zero, negative, or missing article IDs', async () => {
      for (const badId of ['abc', '0', '-5', '999999']) {
        const resJ = await request(app)
          .get(`/api/journalist/articles/${badId}`)
          .set('Authorization', `Bearer ${rahulToken}`);
        expect(resJ.status).toBe(404);
        expect(resJ.body.error.code).toBe('NOT_FOUND');

        const resP = await request(app)
          .get(`/api/publisher/articles/${badId}`)
          .set('Authorization', `Bearer ${publisherToken}`);
        expect(resP.status).toBe(404);
        expect(resP.body.error.code).toBe('NOT_FOUND');
      }
    });

    it('returns 403 FORBIDDEN when another journalist accesses/modifies an article (before 409/400)', async () => {
      const c1 = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = c1.body.article.article_id;

      // Submit so it is in pending (would be 409 for owner)
      await request(app)
        .post(`/api/journalist/articles/${id}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      // Meera tries to edit with invalid body -> 403 ownership before 409 state or 400 validation
      const editOther = await request(app)
        .put(`/api/journalist/articles/${id}`)
        .set('Authorization', `Bearer ${meeraToken}`)
        .send({ title: 'x' });
      expect(editOther.status).toBe(403);
      expect(editOther.body.error.code).toBe('FORBIDDEN');

      const getOther = await request(app)
        .get(`/api/journalist/articles/${id}`)
        .set('Authorization', `Bearer ${meeraToken}`);
      expect(getOther.status).toBe(403);

      const recallOther = await request(app)
        .post(`/api/journalist/articles/${id}/recall`)
        .set('Authorization', `Bearer ${meeraToken}`);
      expect(recallOther.status).toBe(403);

      const delOther = await request(app)
        .delete(`/api/journalist/articles/${id}`)
        .set('Authorization', `Bearer ${meeraToken}`);
      expect(delOther.status).toBe(403);
    });

    it('returns 400 VALIDATION_ERROR with fields for invalid bodies and query params', async () => {
      const badCreate = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send({
          title: 'Hi',
          content: 'Too short',
          category_id: 999,
          tags: ['a', 'b', 'c', 'd', 'e', 'f'],
          media_link: 'ftp://invalid-protocol.com/file',
        });
      expect(badCreate.status).toBe(400);
      expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');
      expect(badCreate.body.error.fields.title).toBeDefined();
      expect(badCreate.body.error.fields.content).toBeDefined();
      expect(badCreate.body.error.fields.category_id).toBeDefined();
      expect(badCreate.body.error.fields.tags).toBeDefined();
      expect(badCreate.body.error.fields.media_link).toBeDefined();

      // Bad query params on J2 and R1
      const badStatus = await request(app)
        .get('/api/journalist/articles?status=deleted')
        .set('Authorization', `Bearer ${rahulToken}`);
      expect(badStatus.status).toBe(400);
      expect(badStatus.body.error.fields.status).toBeDefined();

      const badLimit = await request(app)
        .get('/api/publisher/queue?limit=100')
        .set('Authorization', `Bearer ${publisherToken}`);
      expect(badLimit.status).toBe(400);
      expect(badLimit.body.error.fields.limit).toBeDefined();

      // Bad reason on R4
      const c1 = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send(validArticleBody);
      const id = c1.body.article.article_id;
      await request(app)
        .post(`/api/journalist/articles/${id}/submit`)
        .set('Authorization', `Bearer ${rahulToken}`);

      const badReject = await request(app)
        .post(`/api/publisher/articles/${id}/reject`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ reason: 'No' });
      expect(badReject.status).toBe(400);
      expect(badReject.body.error.fields.reason).toBeDefined();

      const badReqChanges = await request(app)
        .post(`/api/publisher/articles/${id}/request-changes`)
        .set('Authorization', `Bearer ${publisherToken}`)
        .send({ comment: '   ' });
      expect(badReqChanges.status).toBe(400);
      expect(badReqChanges.body.error.fields.comment).toBeDefined();
    });
  });

  describe('Excerpt formatting', () => {
    it('truncates content > 200 chars after replacing line breaks with spaces and appends ellipsis', async () => {
      const longContent = 'Line one.\nLine two.\r\n' + 'A'.repeat(220);
      const res = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${rahulToken}`)
        .send({
          title: 'Long Content Excerpt Test',
          content: longContent,
          category_id: 1,
        });
      expect(res.status).toBe(201);
      const id = res.body.article.article_id;

      const listRes = await request(app)
        .get('/api/journalist/articles?limit=50')
        .set('Authorization', `Bearer ${rahulToken}`);
      const item = listRes.body.items.find((a) => a.article_id === id);
      expect(item.excerpt).toBeDefined();
      expect(item.excerpt.includes('\n')).toBe(false);
      expect(item.excerpt.includes('\r')).toBe(false);
      expect(item.excerpt.endsWith('…')).toBe(true);
      expect(item.excerpt.length).toBeLessThanOrEqual(201);
    });
  });
});
