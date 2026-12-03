import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { initDb } from '../src/db/connection.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

function makeLongContent(len) {
  return 'A'.repeat(len);
}

describe('BL Acceptance Suite (missing baseline cases)', () => {
  let db;
  let app;
  let tempFiles = [];

  async function loginAs(targetApp, username, password) {
    const res = await request(targetApp).post('/api/auth/login').send({ username, password });
    expect(res.status).toBe(200);
    return res.body.token;
  }

  beforeEach(() => {
    db = initDb(':memory:');
    seedIfEmpty(db);
    app = createApp({ db, publicBaseUrl: 'http://localhost:5173', mildFilterEnabled: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (db && db.open) {
      db.close();
    }
    for (const file of tempFiles) {
      for (const suffix of ['', '-wal', '-shm']) {
        const p = `${file}${suffix}`;
        if (fs.existsSync(p)) {
          fs.rmSync(p, { force: true });
        }
      }
    }
    tempFiles = [];
  });

  describe('1. Auth & Boundaries', () => {
    it('BL-002: normalizes username to lowercase and rejects duplicate case-insensitively with 409 USERNAME_TAKEN', async () => {
      const reg1 = await request(app).post('/api/auth/register').send({
        username: 'Alice_1',
        full_name: 'Alice One',
        password: 'Password@123',
      });
      expect(reg1.status).toBe(201);
      expect(reg1.body.user.username).toBe('alice_1');

      const row = db.prepare('SELECT username FROM users WHERE user_id = ?').get(reg1.body.user.user_id);
      expect(row.username).toBe('alice_1');

      const reg2 = await request(app).post('/api/auth/register').send({
        username: 'alice_1',
        full_name: 'Alice Two',
        password: 'Password@123',
      });
      expect(reg2.status).toBe(409);
      expect(reg2.body.error.code).toBe('USERNAME_TAKEN');
    });

    it('BL-003: enforces username length boundaries (2/3/30/31) and illegal characters', async () => {
      const invalidUsernames = ['ab', 'a'.repeat(31), 'user-name', 'user name', 'user@1'];
      for (const username of invalidUsernames) {
        const res = await request(app).post('/api/auth/register').send({
          username,
          full_name: 'Valid Name',
          password: 'Password@123',
        });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.fields.username).toBeDefined();
      }

      for (const username of ['abc', 'u'.repeat(30)]) {
        const res = await request(app).post('/api/auth/register').send({
          username,
          full_name: 'Valid Name',
          password: 'Password@123',
        });
        expect(res.status).toBe(201);
      }
    });

    it('BL-004: enforces full_name (1/2/80/81) and password (7/8/72/73) boundaries', async () => {
      // full_name boundaries
      const fn1 = await request(app).post('/api/auth/register').send({
        username: 'fn_len_1',
        full_name: 'A',
        password: 'Password@123',
      });
      expect(fn1.status).toBe(400);
      expect(fn1.body.error.fields.full_name).toBeDefined();

      const fn81 = await request(app).post('/api/auth/register').send({
        username: 'fn_len_81',
        full_name: 'A'.repeat(81),
        password: 'Password@123',
      });
      expect(fn81.status).toBe(400);
      expect(fn81.body.error.fields.full_name).toBeDefined();

      const fn2 = await request(app).post('/api/auth/register').send({
        username: 'fn_len_2',
        full_name: 'AB',
        password: 'Password@123',
      });
      expect(fn2.status).toBe(201);

      const fn80 = await request(app).post('/api/auth/register').send({
        username: 'fn_len_80',
        full_name: 'A'.repeat(80),
        password: 'Password@123',
      });
      expect(fn80.status).toBe(201);

      // password boundaries
      const pw7 = await request(app).post('/api/auth/register').send({
        username: 'pw_len_7',
        full_name: 'Valid Name',
        password: '1234567',
      });
      expect(pw7.status).toBe(400);
      expect(pw7.body.error.fields.password).toBeDefined();

      const pw73 = await request(app).post('/api/auth/register').send({
        username: 'pw_len_73',
        full_name: 'Valid Name',
        password: 'P'.repeat(73),
      });
      expect(pw73.status).toBe(400);
      expect(pw73.body.error.fields.password).toBeDefined();

      const pw8 = await request(app).post('/api/auth/register').send({
        username: 'pw_len_8',
        full_name: 'Valid Name',
        password: '12345678',
      });
      expect(pw8.status).toBe(201);

      const pw72 = await request(app).post('/api/auth/register').send({
        username: 'pw_len_72',
        full_name: 'Valid Name',
        password: 'P'.repeat(72),
      });
      expect(pw72.status).toBe(201);
    });

    it('BL-007: unknown user and Google-only user password login return 401 INVALID_CREDENTIALS with identical message', async () => {
      db.prepare(`
        INSERT INTO users (username, full_name, password_hash, role, auth_provider, google_sub, email, created_at)
        VALUES ('google_only', 'Google Only', NULL, 'reader', 'google', 'sub-google-only', 'g@example.com', '2026-01-01T00:00:00.000Z')
      `).run();

      const wrongPass = await request(app).post('/api/auth/login').send({
        username: 'rahul_sen',
        password: 'WrongPassword@123',
      });
      const unknownUser = await request(app).post('/api/auth/login').send({
        username: 'definitely_missing_user',
        password: 'Password@123',
      });
      const googleOnly = await request(app).post('/api/auth/login').send({
        username: 'google_only',
        password: 'Password@123',
      });

      expect(wrongPass.status).toBe(401);
      expect(unknownUser.status).toBe(401);
      expect(googleOnly.status).toBe(401);
      expect(unknownUser.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(googleOnly.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(unknownUser.body.error.message).toBe(wrongPass.body.error.message);
      expect(googleOnly.body.error.message).toBe(wrongPass.body.error.message);
    });

    it('BL-008: GET /api/auth/me never returns email, password_hash, or google_sub', async () => {
      const googleApp = createApp({ db, googleClientId: 'test-client.apps.googleusercontent.com' });
      vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({
        getPayload: () => ({
          sub: 'sub-me-check',
          email: 'me-secret@example.com',
          email_verified: true,
          name: 'Me Check',
        }),
      });

      const gRes = await request(googleApp).post('/api/auth/google').send({ credential: 'fake-id-token' });
      expect(gRes.status).toBe(200);

      const meRes = await request(googleApp)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${gRes.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toEqual({
        user_id: gRes.body.user.user_id,
        username: gRes.body.user.username,
        full_name: 'Me Check',
        role: 'reader',
        auth_provider: 'google',
      });
      expect(meRes.body.user.email).toBeUndefined();
      expect(meRes.body.user.password_hash).toBeUndefined();
      expect(meRes.body.user.google_sub).toBeUndefined();
    });

    it('BL-009: missing, expired, and tampered JWTs return 401 UNAUTHENTICATED', async () => {
      const missing = await request(app).get('/api/auth/me');
      expect(missing.status).toBe(401);
      expect(missing.body.error.code).toBe('UNAUTHENTICATED');

      const expiredToken = jwt.sign(
        { user_id: 1, role: 'journalist' },
        app.locals.jwtSecret,
        { expiresIn: -10 }
      );
      const expired = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expired.status).toBe(401);
      expect(expired.body.error.code).toBe('UNAUTHENTICATED');

      const tampered = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyX2lkIjoxLCJyb2xlIjoicHVibGlzaGVyIn0.bad_sig');
      expect(tampered.status).toBe(401);
      expect(tampered.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('BL-012/013/014: Google OAuth verified flow, error states, username collision, and no account-linking elevation', async () => {
      const googleApp = createApp({ db, googleClientId: 'test-client.apps.googleusercontent.com' });
      const verifySpy = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken');

      // 1. Verified Google credential twice -> same Reader account, is_new_user true then false
      verifySpy.mockResolvedValue({
        getPayload: () => ({
          sub: 'google-sub-100',
          email: 'priya.sharma@example.com',
          email_verified: true,
          name: 'Priya Sharma',
        }),
      });

      const first = await request(googleApp).post('/api/auth/google').send({ credential: 'valid-cred' });
      expect(first.status).toBe(200);
      expect(first.body.is_new_user).toBe(true);
      expect(first.body.user.role).toBe('reader');
      expect(first.body.user.auth_provider).toBe('google');

      const second = await request(googleApp).post('/api/auth/google').send({ credential: 'valid-cred' });
      expect(second.status).toBe(200);
      expect(second.body.is_new_user).toBe(false);
      expect(second.body.user.user_id).toBe(first.body.user.user_id);

      // 2. email_verified: false -> 401
      verifySpy.mockResolvedValueOnce({
        getPayload: () => ({
          sub: 'google-sub-unverified',
          email: 'unverified@example.com',
          email_verified: false,
          name: 'Unverified',
        }),
      });
      const unverified = await request(googleApp).post('/api/auth/google').send({ credential: 'unverified' });
      expect(unverified.status).toBe(401);
      expect(unverified.body.error.code).toBe('INVALID_GOOGLE_TOKEN');

      // 3. Wrong audience / verifyIdToken rejection -> 401
      verifySpy.mockRejectedValueOnce(new Error('Wrong recipient, payload audience != requiredAudience'));
      const wrongAud = await request(googleApp).post('/api/auth/google').send({ credential: 'wrong-aud' });
      expect(wrongAud.status).toBe(401);
      expect(wrongAud.body.error.code).toBe('INVALID_GOOGLE_TOKEN');

      // 4. Network/key error -> 503 GOOGLE_UNAVAILABLE
      const netErr = new Error('getaddrinfo ENOTFOUND www.googleapis.com');
      netErr.code = 'ENOTFOUND';
      verifySpy.mockRejectedValueOnce(netErr);
      const unavailable = await request(googleApp).post('/api/auth/google').send({ credential: 'net-err' });
      expect(unavailable.status).toBe(503);
      expect(unavailable.body.error.code).toBe('GOOGLE_UNAVAILABLE');

      // 5. Existing local username collision (rahul_sen) -> rahul_sen_<digits>, does NOT link or elevate role
      verifySpy.mockResolvedValueOnce({
        getPayload: () => ({
          sub: 'google-sub-collision',
          email: 'rahul_sen@example.com',
          email_verified: true,
          name: 'Rahul Impersonator',
        }),
      });
      const collision = await request(googleApp).post('/api/auth/google').send({ credential: 'collision' });
      expect(collision.status).toBe(200);
      expect(collision.body.is_new_user).toBe(true);
      expect(collision.body.user.user_id).not.toBe(1);
      expect(collision.body.user.role).toBe('reader');
      expect(collision.body.user.username).toMatch(/^rahul_sen_\d{4}$/);

      // 6. Different google_sub with same email does NOT link or elevate role -> 409 GOOGLE_ACCOUNT_CONFLICT
      db.prepare("UPDATE users SET email = 'rahul_sen@news.local' WHERE user_id = 1").run();
      verifySpy.mockResolvedValueOnce({
        getPayload: () => ({
          sub: 'google-sub-diff',
          email: 'rahul_sen@news.local',
          email_verified: true,
          name: 'Different Sub',
        }),
      });
      const diffSub = await request(googleApp).post('/api/auth/google').send({ credential: 'diff-sub' });
      expect(diffSub.status).toBe(409);
      expect(diffSub.body.error.code).toBe('GOOGLE_ACCOUNT_CONFLICT');
      expect(diffSub.body.user).toBeUndefined();
    });

    it('BL-015: JWT claims include user_id, role, and exp - iat === 8 * 3600', async () => {
      const token = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const decoded = jwt.verify(token, app.locals.jwtSecret);
      expect(decoded.user_id).toBe(1);
      expect(decoded.role).toBe('journalist');
      expect(decoded.exp - decoded.iat).toBe(8 * 3600);
    });

    it('BL-016: RBAC matrix enforces 401/403 on J1-J7 and R1-R6 with zero DB mutation', async () => {
      const readerToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const journalistToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const publisherToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const snapshotBefore = {
        articles: db.prepare('SELECT COUNT(*) AS c FROM articles').get().c,
        statuses: db.prepare('SELECT article_id, status, updated_at FROM articles ORDER BY article_id').all(),
      };

      const jEndpoints = [
        ['post', '/api/journalist/articles', { title: 'Test Title 123', content: makeLongContent(60), category_id: 1 }],
        ['get', '/api/journalist/articles'],
        ['get', '/api/journalist/articles/7'],
        ['put', '/api/journalist/articles/7', { title: 'Test Title 123', content: makeLongContent(60), category_id: 1 }],
        ['post', '/api/journalist/articles/7/submit'],
        ['post', '/api/journalist/articles/8/recall'],
        ['delete', '/api/journalist/articles/7'],
      ];

      const rEndpoints = [
        ['get', '/api/publisher/queue'],
        ['get', '/api/publisher/articles/8'],
        ['post', '/api/publisher/articles/8/accept'],
        ['post', '/api/publisher/articles/8/reject', { reason: 'Needs more evidence' }],
        ['post', '/api/publisher/articles/8/request-changes', { comment: 'Add primary source' }],
        ['delete', '/api/publisher/articles/1'],
      ];

      for (const [method, url, body] of [...jEndpoints, ...rEndpoints]) {
        const guestRes = await request(app)[method](url).send(body);
        expect(guestRes.status).toBe(401);

        const readerRes = await request(app)[method](url).set('Authorization', `Bearer ${readerToken}`).send(body);
        expect(readerRes.status).toBe(403);
      }

      for (const [method, url, body] of rEndpoints) {
        const jRes = await request(app)[method](url).set('Authorization', `Bearer ${journalistToken}`).send(body);
        expect(jRes.status).toBe(403);
      }

      for (const [method, url, body] of jEndpoints) {
        const pRes = await request(app)[method](url).set('Authorization', `Bearer ${publisherToken}`).send(body);
        expect(pRes.status).toBe(403);
      }

      const snapshotAfter = {
        articles: db.prepare('SELECT COUNT(*) AS c FROM articles').get().c,
        statuses: db.prepare('SELECT article_id, status, updated_at FROM articles ORDER BY article_id').all(),
      };
      expect(snapshotAfter).toEqual(snapshotBefore);
    });

    it('BL-017: invalid/expired JWT on P1-P4 succeeds as Guest (200, liked_by_me: false)', async () => {
      const expiredToken = jwt.sign({ user_id: 4, role: 'reader' }, app.locals.jwtSecret, { expiresIn: -5 });
      for (const token of ['invalid.jwt.token', expiredToken]) {
        const p1 = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
        expect(p1.status).toBe(200);

        const p2 = await request(app).get('/api/articles').set('Authorization', `Bearer ${token}`);
        expect(p2.status).toBe(200);

        const p3 = await request(app).get('/api/articles/1').set('Authorization', `Bearer ${token}`);
        expect(p3.status).toBe(200);
        expect(p3.body.liked_by_me).toBe(false);

        const p4 = await request(app).get('/api/articles/1/comments').set('Authorization', `Bearer ${token}`);
        expect(p4.status).toBe(200);
      }
    });
  });

  describe('2. Public News (P1-P4)', () => {
    it('BL-021: empty category returns 200 { items: [], total: 0 }; invalid category_id returns 400', async () => {
      const empty = await request(app).get('/api/articles?category_id=3');
      expect(empty.status).toBe(200);
      expect(empty.body.items).toEqual([]);
      expect(empty.body.total).toBe(0);

      for (const bad of ['abc', '0', '-1']) {
        const res = await request(app).get(`/api/articles?category_id=${bad}`);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('BL-023: unmatched search and SQL-like input return safe 200 { items: [], total: 0 }', async () => {
      const unmatched = await request(app).get('/api/articles?q=zzzznonexistent');
      expect(unmatched.status).toBe(200);
      expect(unmatched.body.items).toEqual([]);
      expect(unmatched.body.total).toBe(0);

      const sqli = await request(app).get(`/api/articles?q=${encodeURIComponent("' OR 1=1 --")}`);
      expect(sqli.status).toBe(200);
      expect(sqli.body.items).toEqual([]);
      expect(sqli.body.total).toBe(0);
    });

    it('BL-024: validates q length (1/2/100/101), sort, page, and limit (0/50/51)', async () => {
      expect((await request(app).get('/api/articles?q=a')).status).toBe(400);
      expect((await request(app).get('/api/articles?q=ab')).status).toBe(200);
      expect((await request(app).get(`/api/articles?q=${'a'.repeat(100)}`)).status).toBe(200);
      expect((await request(app).get(`/api/articles?q=${'a'.repeat(101)}`)).status).toBe(400);

      expect((await request(app).get('/api/articles?sort=popular')).status).toBe(400);
      expect((await request(app).get('/api/articles?page=0')).status).toBe(400);
      expect((await request(app).get('/api/articles?limit=0')).status).toBe(400);
      expect((await request(app).get('/api/articles?limit=51')).status).toBe(400);
      expect((await request(app).get('/api/articles?limit=50')).status).toBe(200);
    });

    it('BL-025: paginates with limit=2 across forced timestamp ties with descending article_id tie-break', async () => {
      db.prepare("UPDATE articles SET published_at = '2026-06-01T12:00:00.000Z' WHERE status = 'published'").run();

      const p1 = await request(app).get('/api/articles?limit=2&page=1');
      const p2 = await request(app).get('/api/articles?limit=2&page=2');
      const p3 = await request(app).get('/api/articles?limit=2&page=3');

      expect(p1.status).toBe(200);
      expect(p2.status).toBe(200);
      expect(p3.status).toBe(200);

      const allIds = [
        ...p1.body.items.map((i) => i.article_id),
        ...p2.body.items.map((i) => i.article_id),
        ...p3.body.items.map((i) => i.article_id),
      ];
      expect(allIds).toEqual([6, 5, 4, 3, 2, 1]);
    });

    it('BL-026: enforces excerpt rule (<=200 untouched, >200 truncated with ellipsis and newlines->spaces) and exact shapes', async () => {
      const shortContent = 'Line one.\nLine two. ' + 'x'.repeat(150);
      expect(shortContent.length).toBeLessThanOrEqual(200);
      const longContent = 'First line\nSecond line ' + 'y'.repeat(220);

      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const cShort = await request(app).post('/api/journalist/articles').set('Authorization', `Bearer ${jToken}`).send({
        title: 'Short Excerpt Article',
        content: shortContent,
        category_id: 3,
      });
      const cLong = await request(app).post('/api/journalist/articles').set('Authorization', `Bearer ${jToken}`).send({
        title: 'Long Excerpt Article',
        content: longContent,
        category_id: 3,
      });

      const shortId = cShort.body.article.article_id;
      const longId = cLong.body.article.article_id;

      await request(app).post(`/api/journalist/articles/${shortId}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app).post(`/api/journalist/articles/${longId}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app).post(`/api/publisher/articles/${shortId}/accept`).set('Authorization', `Bearer ${pToken}`);
      await request(app).post(`/api/publisher/articles/${longId}/accept`).set('Authorization', `Bearer ${pToken}`);

      const feed = await request(app).get('/api/articles?category_id=3');
      expect(feed.status).toBe(200);
      const shortSummary = feed.body.items.find((i) => i.article_id === shortId);
      const longSummary = feed.body.items.find((i) => i.article_id === longId);

      expect(shortSummary.excerpt).toBe(shortContent.replace(/\s+/g, ' ').trim());
      expect(shortSummary.excerpt.endsWith('…')).toBe(false);
      expect(longSummary.excerpt.endsWith('…')).toBe(true);
      expect(longSummary.excerpt).not.toContain('\n');
      expect(longSummary.excerpt.length).toBeLessThanOrEqual(201);

      expect(Object.keys(shortSummary).sort()).toEqual([
        'article_id',
        'author',
        'category',
        'comment_count',
        'excerpt',
        'like_count',
        'media_link',
        'published_at',
        'share_count',
        'tags',
        'title',
      ]);

      const detail = await request(app).get(`/api/articles/${shortId}`);
      expect(detail.status).toBe(200);
      expect(Object.keys(detail.body).sort()).toEqual([
        'article_id',
        'author',
        'category',
        'comment_count',
        'content',
        'excerpt',
        'like_count',
        'liked_by_me',
        'media_link',
        'published_at',
        'share_count',
        'tags',
        'title',
      ]);
    });

    it('BL-028: P3/P4 return 404 for non-published (7-12) and invalid IDs (99999, 0, -1, abc) across all roles', async () => {
      const readerToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const journalistToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const publisherToken = await loginAs(app, 'editor_anita', 'Publisher@123');
      const tokens = [null, readerToken, journalistToken, publisherToken];

      for (const id of [7, 8, 9, 10, 11, 12, 99999, 0, -1, 'abc']) {
        for (const token of tokens) {
          const reqDetail = request(app).get(`/api/articles/${id}`);
          const reqComments = request(app).get(`/api/articles/${id}/comments`);
          if (token) {
            reqDetail.set('Authorization', `Bearer ${token}`);
            reqComments.set('Authorization', `Bearer ${token}`);
          }
          expect((await reqDetail).status).toBe(404);
          expect((await reqComments).status).toBe(404);
        }
      }
    });
  });

  describe('3. Journalist & Publisher (J1-J7, R1-R6)', () => {
    it('BL-032: validates title, content, category_id, tags, and media_link boundaries with no partial DB writes', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const beforeCount = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;

      const invalidPayloads = [
        { title: '1234', content: makeLongContent(50), category_id: 1 },
        { title: 'T'.repeat(201), content: makeLongContent(50), category_id: 1 },
        { title: 'Valid Title', content: makeLongContent(49), category_id: 1 },
        { title: 'Valid Title', content: makeLongContent(20001), category_id: 1 },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 999 },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 1, tags: ['t1', 't2', 't3', 't4', 't5', 't6'] },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 1, tags: ['a'] },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 1, tags: ['a'.repeat(31)] },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 1, media_link: 'ftp://example.com/a.jpg' },
        { title: 'Valid Title', content: makeLongContent(50), category_id: 1, media_link: `https://example.com/${'a'.repeat(490)}` },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post('/api/journalist/articles')
          .set('Authorization', `Bearer ${jToken}`)
          .send(payload);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      expect(db.prepare('SELECT COUNT(*) AS c FROM articles').get().c).toBe(beforeCount);

      // Valid boundaries: title 5 & 200, content 50 & 20000
      const okMin = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({ title: '12345', content: makeLongContent(50), category_id: 1 });
      expect(okMin.status).toBe(201);

      const okMax = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({ title: 'T'.repeat(200), content: makeLongContent(20000), category_id: 1 });
      expect(okMax.status).toBe(201);
    });

    it('BL-033: normalizes, trims, lowercases, and deduplicates tags in the same transaction', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const res = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({
          title: 'Tag Normalization Test',
          content: makeLongContent(60),
          category_id: 1,
          tags: ['  Climate ', 'CLIMATE', 'climate', '  Policy  '],
        });

      expect(res.status).toBe(201);
      expect(res.body.article.tags).toEqual(['climate', 'policy']);
      const rows = db
        .prepare('SELECT tag FROM article_tags WHERE article_id = ?')
        .all(res.body.article.article_id)
        .map((r) => r.tag);
      expect(rows).toEqual(['climate', 'policy']);
    });

    it('BL-035: J2 rejects invalid status, page, or limit with 400', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      for (const query of ['status=deleted', 'status=unknown', 'page=0', 'limit=0', 'limit=51']) {
        const res = await request(app)
          .get(`/api/journalist/articles?${query}`)
          .set('Authorization', `Bearer ${jToken}`);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('BL-042: journalist can soft-delete own article in all 5 non-deleted states', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const createDraft = async (name) => {
        const res = await request(app)
          .post('/api/journalist/articles')
          .set('Authorization', `Bearer ${jToken}`)
          .send({ title: `Delete State ${name}`, content: makeLongContent(60), category_id: 1 });
        expect(res.status).toBe(201);
        return res.body.article.article_id;
      };

      const draftId = await createDraft('draft');
      const pendingId = await createDraft('pending');
      await request(app).post(`/api/journalist/articles/${pendingId}/submit`).set('Authorization', `Bearer ${jToken}`);

      const publishedId = await createDraft('published');
      await request(app).post(`/api/journalist/articles/${publishedId}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app).post(`/api/publisher/articles/${publishedId}/accept`).set('Authorization', `Bearer ${pToken}`);

      const rejectedId = await createDraft('rejected');
      await request(app).post(`/api/journalist/articles/${rejectedId}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app)
        .post(`/api/publisher/articles/${rejectedId}/reject`)
        .set('Authorization', `Bearer ${pToken}`)
        .send({ reason: 'Insufficient sourcing' });

      const modId = await createDraft('modification_required');
      await request(app).post(`/api/journalist/articles/${modId}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app)
        .post(`/api/publisher/articles/${modId}/request-changes`)
        .set('Authorization', `Bearer ${pToken}`)
        .send({ comment: 'Clarify timeline' });

      for (const id of [draftId, pendingId, publishedId, rejectedId, modId]) {
        const delRes = await request(app)
          .delete(`/api/journalist/articles/${id}`)
          .set('Authorization', `Bearer ${jToken}`);
        expect(delRes.status).toBe(200);

        const raw = db.prepare('SELECT status, deleted_at, deleted_by FROM articles WHERE article_id = ?').get(id);
        expect(raw.status).toBe('deleted');
        expect(raw.deleted_at).toBeTruthy();
        expect(raw.deleted_by).toBe(1);

        const getRes = await request(app)
          .get(`/api/journalist/articles/${id}`)
          .set('Authorization', `Bearer ${jToken}`);
        expect(getRes.status).toBe(404);
      }

      const listRes = await request(app)
        .get('/api/journalist/articles?limit=50')
        .set('Authorization', `Bearer ${jToken}`);
      const listedIds = listRes.body.items.map((i) => i.article_id);
      for (const id of [draftId, pendingId, publishedId, rejectedId, modId]) {
        expect(listedIds).not.toContain(id);
      }
    });

    it('BL-044: R1 queue orders by submitted_at ASC with article_id ASC tie-break', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const a1 = (
        await request(app)
          .post('/api/journalist/articles')
          .set('Authorization', `Bearer ${jToken}`)
          .send({ title: 'Queue Tie One', content: makeLongContent(60), category_id: 1 })
      ).body.article.article_id;
      const a2 = (
        await request(app)
          .post('/api/journalist/articles')
          .set('Authorization', `Bearer ${jToken}`)
          .send({ title: 'Queue Tie Two', content: makeLongContent(60), category_id: 1 })
      ).body.article.article_id;

      await request(app).post(`/api/journalist/articles/${a1}/submit`).set('Authorization', `Bearer ${jToken}`);
      await request(app).post(`/api/journalist/articles/${a2}/submit`).set('Authorization', `Bearer ${jToken}`);

      db.prepare("UPDATE articles SET submitted_at = '2026-01-01T00:00:00.000Z' WHERE article_id IN (?, ?)").run(
        a1,
        a2
      );

      const queue = await request(app).get('/api/publisher/queue?limit=50').set('Authorization', `Bearer ${pToken}`);
      expect(queue.status).toBe(200);
      const ids = queue.body.items.map((i) => i.article_id);
      expect(ids.indexOf(a1)).toBeLessThan(ids.indexOf(a2));

      const seeded7 = queue.body.items.find((i) => i.article_id === 7);
      expect(seeded7.author).toEqual({
        user_id: 1,
        full_name: 'Rahul Sen',
        organisation_name: 'Calcutta School of Journalism',
        affiliation_id: 'CSJ-2026-014',
      });
      const seeded8 = queue.body.items.find((i) => i.article_id === 8);
      expect(seeded8.author).toEqual({
        user_id: 2,
        full_name: 'Meera Das',
        organisation_name: 'Eastern Media Institute',
        affiliation_id: 'EMI-2026-029',
      });

      const review7 = await request(app).get('/api/publisher/articles/7').set('Authorization', `Bearer ${pToken}`);
      expect(review7.status).toBe(200);
      expect(review7.body.author).toEqual({
        user_id: 1,
        full_name: 'Rahul Sen',
        organisation_name: 'Calcutta School of Journalism',
        affiliation_id: 'CSJ-2026-014',
      });
    });

    it('BL-049: R4/R5 enforce trimmed reason/comment length boundaries (4/5/1000/1001)', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const createPending = async (idx) => {
        const id = (
          await request(app)
            .post('/api/journalist/articles')
            .set('Authorization', `Bearer ${jToken}`)
            .send({ title: `Note Boundary ${idx}`, content: makeLongContent(60), category_id: 1 })
        ).body.article.article_id;
        await request(app).post(`/api/journalist/articles/${id}/submit`).set('Authorization', `Bearer ${jToken}`);
        return id;
      };

      const id1 = await createPending(1);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id1}/reject`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ reason: '  abcd  ' })
        ).status
      ).toBe(400);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id1}/reject`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ reason: 'a'.repeat(1001) })
        ).status
      ).toBe(400);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id1}/reject`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ reason: '  abcde  ' })
        ).status
      ).toBe(200);

      const id2 = await createPending(2);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id2}/request-changes`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ comment: '  abcd  ' })
        ).status
      ).toBe(400);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id2}/request-changes`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ comment: 'c'.repeat(1001) })
        ).status
      ).toBe(400);
      expect(
        (
          await request(app)
            .post(`/api/publisher/articles/${id2}/request-changes`)
            .set('Authorization', `Bearer ${pToken}`)
            .send({ comment: 'c'.repeat(1000) })
        ).status
      ).toBe(200);
    });

    it('BL-050: R3-R5 on non-pending articles (draft/rejected/modification_required/deleted -> 404, published -> 409) with no mutation', async () => {
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');
      // Seed IDs: 1=published, 9=draft, 10=rejected, 11=modification_required, 12=deleted
      const cases = [
        { id: 9, expectedStatus: 404, expectedCode: 'NOT_FOUND' },
        { id: 10, expectedStatus: 404, expectedCode: 'NOT_FOUND' },
        { id: 11, expectedStatus: 404, expectedCode: 'NOT_FOUND' },
        { id: 12, expectedStatus: 404, expectedCode: 'NOT_FOUND' },
        { id: 1, expectedStatus: 409, expectedCode: 'INVALID_STATE' },
      ];

      for (const { id, expectedStatus, expectedCode } of cases) {
        const before = db.prepare('SELECT status, updated_at FROM articles WHERE article_id = ?').get(id);

        const r3 = await request(app)
          .post(`/api/publisher/articles/${id}/accept`)
          .set('Authorization', `Bearer ${pToken}`);
        expect(r3.status).toBe(expectedStatus);
        expect(r3.body.error.code).toBe(expectedCode);

        const r4 = await request(app)
          .post(`/api/publisher/articles/${id}/reject`)
          .set('Authorization', `Bearer ${pToken}`)
          .send({ reason: 'Valid reason' });
        expect(r4.status).toBe(expectedStatus);
        expect(r4.body.error.code).toBe(expectedCode);

        const r5 = await request(app)
          .post(`/api/publisher/articles/${id}/request-changes`)
          .set('Authorization', `Bearer ${pToken}`)
          .send({ comment: 'Valid comment' });
        expect(r5.status).toBe(expectedStatus);
        expect(r5.body.error.code).toBe(expectedCode);

        const after = db.prepare('SELECT status, updated_at FROM articles WHERE article_id = ?').get(id);
        expect(after).toEqual(before);
      }
    });

    it('BL-051: R6 removes published article (200) and rejects pending article (409 INVALID_STATE) without physical deletion', async () => {
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const pendingDel = await request(app)
        .delete('/api/publisher/articles/8')
        .set('Authorization', `Bearer ${pToken}`);
      expect(pendingDel.status).toBe(409);
      expect(pendingDel.body.error.code).toBe('INVALID_STATE');
      expect(db.prepare('SELECT status FROM articles WHERE article_id = 8').get().status).toBe('pending');

      const pubDel = await request(app)
        .delete('/api/publisher/articles/2')
        .set('Authorization', `Bearer ${pToken}`);
      expect(pubDel.status).toBe(200);
      expect(pubDel.body.message).toBe('Article removed');
      expect(db.prepare('SELECT status FROM articles WHERE article_id = 2').get().status).toBe('deleted');
    });

    it('BL-052: concurrent transitions (accept vs reject, recall vs accept, duplicate submit) allow only one winner', async () => {
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');

      const makePending = async (label) => {
        const id = (
          await request(app)
            .post('/api/journalist/articles')
            .set('Authorization', `Bearer ${jToken}`)
            .send({ title: `Race ${label}`, content: makeLongContent(60), category_id: 1 })
        ).body.article.article_id;
        await request(app).post(`/api/journalist/articles/${id}/submit`).set('Authorization', `Bearer ${jToken}`);
        return id;
      };

      // 1. Accept vs Reject
      const id1 = await makePending('accept-reject');
      const [accRes, rejRes] = await Promise.all([
        request(app).post(`/api/publisher/articles/${id1}/accept`).set('Authorization', `Bearer ${pToken}`),
        request(app)
          .post(`/api/publisher/articles/${id1}/reject`)
          .set('Authorization', `Bearer ${pToken}`)
          .send({ reason: 'Concurrent reject' }),
      ]);
      expect([accRes.status, rejRes.status].sort()).toEqual([200, 409]);

      // 2. Recall vs Accept
      const id2 = await makePending('recall-accept');
      const [recRes, acc2Res] = await Promise.all([
        request(app).post(`/api/journalist/articles/${id2}/recall`).set('Authorization', `Bearer ${jToken}`),
        request(app).post(`/api/publisher/articles/${id2}/accept`).set('Authorization', `Bearer ${pToken}`),
      ]);
      const statuses2 = [recRes.status, acc2Res.status].sort();
      expect(statuses2 === undefined ? false : true).toBe(true);
      expect(statuses2[0]).toBe(200);
      expect([404, 409]).toContain(statuses2[1]);

      // 3. Duplicate submit
      const draftId = (
        await request(app)
          .post('/api/journalist/articles')
          .set('Authorization', `Bearer ${jToken}`)
          .send({ title: 'Race dup submit', content: makeLongContent(60), category_id: 1 })
      ).body.article.article_id;
      const [sub1, sub2] = await Promise.all([
        request(app).post(`/api/journalist/articles/${draftId}/submit`).set('Authorization', `Bearer ${jToken}`),
        request(app).post(`/api/journalist/articles/${draftId}/submit`).set('Authorization', `Bearer ${jToken}`),
      ]);
      expect([sub1.status, sub2.status].sort()).toEqual([200, 409]);
    });
  });

  describe('4. Interactions, Security, Persistence, Concurrency & Scope', () => {
    it('BL-055: concurrent likes by same Reader on article 6 produce zero 500s and valid unique state', async () => {
      const rToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          request(app).post('/api/articles/6/like').set('Authorization', `Bearer ${rToken}`)
        )
      );
      for (const res of responses) {
        expect(res.status).toBe(200);
      }
      const likeRows = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 6 AND user_id = 4 AND type = 'like'")
        .get().c;
      expect([0, 1]).toContain(likeRows);
    });

    it('BL-061: deleting published article 1 preserves interactions in DB, returns 404 publicly, updates trending', async () => {
      const pToken = await loginAs(app, 'editor_anita', 'Publisher@123');
      const likesBefore = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'like'")
        .get().c;
      const commentsBefore = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'comment'")
        .get().c;
      expect(likesBefore).toBeGreaterThan(0);
      expect(commentsBefore).toBeGreaterThan(0);

      const del = await request(app).delete('/api/publisher/articles/1').set('Authorization', `Bearer ${pToken}`);
      expect(del.status).toBe(200);

      expect(
        db.prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'like'").get().c
      ).toBe(likesBefore);
      expect(
        db.prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'comment'").get().c
      ).toBe(commentsBefore);
      expect((await request(app).get('/api/articles/1')).status).toBe(404);

      const trending = await request(app).get('/api/articles?sort=trending');
      expect(trending.body.items.map((i) => i.article_id)).not.toContain(1);
    });

    it('BL-078: SQL injection payloads in username, q, :id, sort, title, and comment_text are safely handled', async () => {
      const rToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');

      expect((await request(app).post('/api/auth/login').send({ username: "' OR '1'='1", password: 'x' })).status).toBe(401);
      expect((await request(app).get(`/api/articles?q=${encodeURIComponent("' UNION SELECT * FROM users --")}`)).status).toBe(200);
      expect((await request(app).get('/api/articles/1%20OR%201=1')).status).toBe(404);
      expect((await request(app).get('/api/articles?sort=latest;DROP%20TABLE%20articles')).status).toBe(400);

      const jRes = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({ title: "Robert'); DROP TABLE articles;--", content: makeLongContent(60), category_id: 1 });
      expect(jRes.status).toBe(201);

      const cRes = await request(app)
        .post('/api/articles/1/comments')
        .set('Authorization', `Bearer ${rToken}`)
        .send({ comment_text: "Nice article'); DELETE FROM comments;--" });
      expect(cRes.status).toBe(201);
      expect(db.prepare('SELECT COUNT(*) AS c FROM articles').get().c).toBeGreaterThanOrEqual(12);
    });

    it('BL-080: forged JWT role fails with 401; author_id/status/reviewed_by injection on J1/J4 is ignored', async () => {
      const forged = jwt.sign({ user_id: 99, role: 'admin' }, 'wrong-secret');
      const forgedRes = await request(app).get('/api/publisher/queue').set('Authorization', `Bearer ${forged}`);
      expect(forgedRes.status).toBe(401);

      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');
      const j1 = await request(app)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({
          title: 'Injection Guard Draft',
          content: makeLongContent(60),
          category_id: 1,
          author_id: 2,
          status: 'published',
          reviewed_by: 3,
        });
      expect(j1.status).toBe(201);
      expect(j1.body.article.status).toBe('draft');
      expect(j1.body.article.reviewed_at).toBeNull();
      const raw1 = db.prepare('SELECT author_id, status, reviewed_by FROM articles WHERE article_id = ?').get(j1.body.article.article_id);
      expect(raw1).toEqual({ author_id: 1, status: 'draft', reviewed_by: null });

      const j4 = await request(app)
        .put(`/api/journalist/articles/${j1.body.article.article_id}`)
        .set('Authorization', `Bearer ${jToken}`)
        .send({
          title: 'Injection Guard Updated',
          content: makeLongContent(60),
          category_id: 1,
          author_id: 2,
          status: 'published',
          reviewed_by: 3,
        });
      expect(j4.status).toBe(200);
      const raw2 = db.prepare('SELECT author_id, status, reviewed_by FROM articles WHERE article_id = ?').get(j1.body.article.article_id);
      expect(raw2).toEqual({ author_id: 1, status: 'draft', reviewed_by: null });
    });

    it('BL-082: persistent temp SQLite DB preserves data across restart, enforces foreign_keys=1, and keeps soft-deleted rows', async () => {
      const tmpPath = path.join(os.tmpdir(), `onp-bl-082-${Date.now()}-${Math.random().toString(36).slice(2)}.sqlite`);
      tempFiles.push(tmpPath);

      const db1 = initDb(tmpPath);
      seedIfEmpty(db1);
      expect(db1.pragma('foreign_keys', { simple: true })).toBe(1);
      const app1 = createApp({ db: db1, seed: false });
      const jToken = await loginAs(app1, 'rahul_sen', 'Journalist@123');
      const created = await request(app1)
        .post('/api/journalist/articles')
        .set('Authorization', `Bearer ${jToken}`)
        .send({ title: 'Persistent Article', content: makeLongContent(60), category_id: 1 });
      expect(created.status).toBe(201);
      const createdId = created.body.article.article_id;
      await request(app1).delete(`/api/journalist/articles/${createdId}`).set('Authorization', `Bearer ${jToken}`);
      db1.close();

      const db2 = initDb(tmpPath);
      expect(db2.pragma('foreign_keys', { simple: true })).toBe(1);
      const row = db2.prepare('SELECT title, status FROM articles WHERE article_id = ?').get(createdId);
      expect(row).toEqual({ title: 'Persistent Article', status: 'deleted' });
      db2.close();
    });

    it('BL-083: failed transaction rolls back without partial rows', async () => {
      const beforeArticles = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
      const beforeTags = db.prepare('SELECT COUNT(*) AS c FROM article_tags').get().c;

      const tx = db.transaction(() => {
        const info = db
          .prepare(
            "INSERT INTO articles (title, content, category_id, author_id, status, created_at, updated_at) VALUES ('Tx Rollback', ?, 1, 1, 'draft', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')"
          )
          .run(makeLongContent(60));
        db.prepare('INSERT INTO article_tags (article_id, tag) VALUES (?, ?)').run(info.lastInsertRowid, 'ok');
        db.prepare('INSERT INTO article_tags (article_id, tag) VALUES (?, ?)').run(info.lastInsertRowid, 'ok'); // PK violation
      });

      expect(() => tx()).toThrow();
      expect(db.prepare('SELECT COUNT(*) AS c FROM articles').get().c).toBe(beforeArticles);
      expect(db.prepare('SELECT COUNT(*) AS c FROM article_tags').get().c).toBe(beforeTags);
    });

    it('BL-084: request logs never contain passwords, JWT tokens, Google credentials, or comment text', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const secretPw = 'SuperSecretPass@999';
      const secretComment = 'VerySecretCommentPayload123';

      const reg = await request(app).post('/api/auth/register').send({
        username: 'log_privacy_user',
        full_name: 'Log Privacy',
        password: secretPw,
      });
      const token = reg.body.token;

      await request(app)
        .post('/api/articles/1/comments')
        .set('Authorization', `Bearer ${token}`)
        .send({ comment_text: secretComment });

      const logged = logSpy.mock.calls.map((args) => args.join(' ')).join('\n');
      expect(logged).not.toContain(secretPw);
      expect(logged).not.toContain(token);
      expect(logged).not.toContain(secretComment);
    });

    it('BL-085: backend/src/db/schema.sql is byte-identical to docs/design/03-schema.sql', () => {
      const backendSchema = fs.readFileSync(path.join(REPO_ROOT, 'backend/src/db/schema.sql'));
      const designSchema = fs.readFileSync(path.join(REPO_ROOT, 'docs/design/03-schema.sql'));
      expect(backendSchema.equals(designSchema)).toBe(true);
    });

    it('BL-088: handles 100 concurrent GET + POST requests with zero 500s', async () => {
      const rToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const start = performance.now();

      const requests = Array.from({ length: 100 }, (_, i) =>
        i % 5 === 0
          ? request(app)
              .post('/api/articles/1/share')
              .set('Authorization', `Bearer ${rToken}`)
          : request(app).get('/api/articles')
      );

      const results = await Promise.all(requests);
      const elapsedMs = performance.now() - start;

      for (const res of results) {
        expect(res.status).toBe(200);
      }
      expect(elapsedMs).toBeLessThan(3000);
    });

    it('BL-090: excluded subscription routes return 404 NOT_FOUND', async () => {
      const rToken = await loginAs(app, 'reader_asha', 'Reader@123');
      const jToken = await loginAs(app, 'rahul_sen', 'Journalist@123');

      const sub1 = await request(app)
        .post('/api/journalists/1/subscribe')
        .set('Authorization', `Bearer ${rToken}`);
      expect(sub1.status).toBe(404);
      expect(sub1.body.error.code).toBe('NOT_FOUND');

      const sub2 = await request(app)
        .get('/api/reader/following')
        .set('Authorization', `Bearer ${rToken}`);
      expect(sub2.status).toBe(404);
      expect(sub2.body.error.code).toBe('NOT_FOUND');

      const sub3 = await request(app)
        .get('/api/journalist/subscribers/count')
        .set('Authorization', `Bearer ${jToken}`);
      expect(sub3.status).toBe(404);
      expect(sub3.body.error.code).toBe('NOT_FOUND');
    });
  });
});
