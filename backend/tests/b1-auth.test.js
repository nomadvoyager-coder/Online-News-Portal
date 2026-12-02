import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDb } from '../src/db/connection.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

describe('B1: database seed, auth & config', () => {
  let db;
  let app;

  beforeEach(() => {
    db = initDb(':memory:');
    seedIfEmpty(db);
    app = createApp({ db });
  });

  afterEach(() => {
    db.close();
  });

  describe('FR-1.1: POST /api/auth/register', () => {
    it('FR-1.1: creates a reader account, ignores requested role, and returns 201 with token and user', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'New_Reader_1',
        full_name: '  Priya Nair  ',
        password: 'Password@123',
        role: 'publisher',
      });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('Account created');
      expect(typeof res.body.token).toBe('string');
      expect(res.body.token.length).toBeGreaterThan(20);
      expect(res.body.user).toEqual({
        user_id: expect.any(Number),
        username: 'new_reader_1',
        full_name: 'Priya Nair',
        role: 'reader',
        auth_provider: 'local',
      });
      expect(res.body.user.password_hash).toBeUndefined();
      expect(res.body.user.email).toBeUndefined();
    });

    it('FR-1.1: duplicate username returns 409 USERNAME_TAKEN', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'RAHUL_SEN',
        full_name: 'Someone Else',
        password: 'Password@123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('USERNAME_TAKEN');
    });

    it('FR-1.1: invalid fields return 400 VALIDATION_ERROR with fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'ab',
        full_name: 'A',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.fields).toBeDefined();
      expect(res.body.error.fields.username).toBeDefined();
      expect(res.body.error.fields.full_name).toBeDefined();
      expect(res.body.error.fields.password).toBeDefined();
    });
  });

  describe('FR-1.2: POST /api/auth/login', () => {
    const seededAccounts = [
      { username: 'rahul_sen', password: 'Journalist@123', role: 'journalist', full_name: 'Rahul Sen' },
      { username: 'meera_das', password: 'Journalist@123', role: 'journalist', full_name: 'Meera Das' },
      { username: 'editor_anita', password: 'Publisher@123', role: 'publisher', full_name: 'Anita Ghosh' },
      { username: 'reader_asha', password: 'Reader@123', role: 'reader', full_name: 'Asha Roy' },
      { username: 'reader_imran', password: 'Reader@123', role: 'reader', full_name: 'Imran Sheikh' },
    ];

    it.each(seededAccounts)(
      'FR-1.2: logs in seeded user $username ($role) and never leaks password_hash or email',
      async ({ username, password, role, full_name }) => {
        const res = await request(app).post('/api/auth/login').send({ username, password });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('Signed in');
        expect(typeof res.body.token).toBe('string');
        expect(res.body.user).toEqual({
          user_id: expect.any(Number),
          username,
          full_name,
          role,
          auth_provider: 'local',
        });
        expect(res.body.user.password_hash).toBeUndefined();
        expect(res.body.user.email).toBeUndefined();
      }
    );

    it('FR-1.2: wrong password returns 401 INVALID_CREDENTIALS', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: 'rahul_sen',
        password: 'WrongPassword@123',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('FR-1.2: unknown username returns 401 INVALID_CREDENTIALS with same message', async () => {
      const badPass = await request(app).post('/api/auth/login').send({
        username: 'rahul_sen',
        password: 'WrongPassword@123',
      });
      const badUser = await request(app).post('/api/auth/login').send({
        username: 'no_such_user',
        password: 'WrongPassword@123',
      });

      expect(badUser.status).toBe(401);
      expect(badUser.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(badUser.body.error.message).toBe(badPass.body.error.message);
    });
  });

  describe('FR-1.3: GET /api/auth/me', () => {
    it('FR-1.3: returns 200 { user } when given a valid Bearer token', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        username: 'editor_anita',
        password: 'Publisher@123',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body).toEqual({
        user: {
          user_id: 3,
          username: 'editor_anita',
          full_name: 'Anita Ghosh',
          role: 'publisher',
          auth_provider: 'local',
        },
      });
      expect(meRes.body.user.password_hash).toBeUndefined();
      expect(meRes.body.user.email).toBeUndefined();
    });

    it('FR-1.3: missing or invalid token returns 401 UNAUTHENTICATED', async () => {
      const missingRes = await request(app).get('/api/auth/me');
      expect(missingRes.status).toBe(401);
      expect(missingRes.body.error.code).toBe('UNAUTHENTICATED');

      const badRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-valid-jwt');
      expect(badRes.status).toBe(401);
      expect(badRes.body.error.code).toBe('UNAUTHENTICATED');
    });
  });

  describe('FR-1.5: Google auth config and disabled fallback', () => {
    it('FR-1.5: GET /api/auth/config returns disabled state when GOOGLE_CLIENT_ID is unset', async () => {
      const res = await request(app).get('/api/auth/config');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        google_enabled: false,
        google_client_id: null,
      });
    });

    it('FR-1.5: POST /api/auth/google returns 503 GOOGLE_NOT_CONFIGURED when GOOGLE_CLIENT_ID is unset', async () => {
      const res = await request(app).post('/api/auth/google').send({
        credential: 'some-token',
      });

      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe('GOOGLE_NOT_CONFIGURED');
    });

    it('FR-1.5: GET /api/auth/config returns enabled state when googleClientId is configured', async () => {
      const configuredApp = createApp({ db, googleClientId: 'test-google-client-id.apps.googleusercontent.com' });
      const res = await request(configuredApp).get('/api/auth/config');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        google_enabled: true,
        google_client_id: 'test-google-client-id.apps.googleusercontent.com',
      });
    });

    it('FR-1.5: POST /api/auth/google creates a new reader on first sign-in and signs in on repeat', async () => {
      const mockOauthClient = {
        verifyIdToken: async () => ({
          getPayload: () => ({
            sub: 'google-sub-12345',
            email: 'Sana.Khan@example.com',
            email_verified: true,
            name: 'Sana Khan',
          }),
        }),
      };
      const configuredApp = createApp({
        db,
        googleClientId: 'test-google-client-id.apps.googleusercontent.com',
        oauthClient: mockOauthClient,
      });

      const first = await request(configuredApp).post('/api/auth/google').send({
        credential: 'valid-id-token',
      });
      expect(first.status).toBe(200);
      expect(first.body.is_new_user).toBe(true);
      expect(first.body.message).toBe('Welcome, Sana Khan');
      expect(first.body.user).toEqual({
        user_id: expect.any(Number),
        username: 'sanakhan',
        full_name: 'Sana Khan',
        role: 'reader',
        auth_provider: 'google',
      });
      expect(first.body.user.email).toBeUndefined();
      expect(first.body.user.password_hash).toBeUndefined();

      const second = await request(configuredApp).post('/api/auth/google').send({
        credential: 'valid-id-token',
      });
      expect(second.status).toBe(200);
      expect(second.body.is_new_user).toBe(false);
      expect(second.body.message).toBe('Signed in');
      expect(second.body.user.user_id).toBe(first.body.user.user_id);

      const pwLogin = await request(configuredApp).post('/api/auth/login').send({
        username: 'sanakhan',
        password: 'AnyPassword@123',
      });
      expect(pwLogin.status).toBe(401);
      expect(pwLogin.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('Seed data integrity (06-seed-data.md)', () => {
    it('seeds 5 users, 8 categories, 12 articles, and expected interaction counts', () => {
      const users = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
      const categories = db.prepare('SELECT name FROM categories ORDER BY category_id ASC').all();
      const articles = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
      const a1Likes = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'like'")
        .get().c;
      const a1Comments = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'comment'")
        .get().c;
      const a1Shares = db
        .prepare("SELECT COUNT(*) AS c FROM interactions WHERE article_id = 1 AND type = 'share'")
        .get().c;

      expect(users).toBe(5);
      expect(categories.map((r) => r.name)).toEqual([
        'India',
        'World',
        'Politics',
        'Business',
        'Technology',
        'Sports',
        'Entertainment',
        'Health',
      ]);
      expect(articles).toBe(12);
      expect(a1Likes).toBe(2);
      expect(a1Comments).toBe(12);
      expect(a1Shares).toBe(3);
    });
  });
});
