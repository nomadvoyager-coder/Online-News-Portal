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
    it('FR-1.1: creates a reader account when role is omitted, ignores org/affiliation fields, and returns 201 with token and user', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'New_Reader_1',
        full_name: '  Priya Nair  ',
        password: 'Password@123',
        organisation_name: 'Ignored Org',
        affiliation_id: 'IGN-001',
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
      expect(res.body.user.organisation_name).toBeUndefined();
      expect(res.body.user.affiliation_id).toBeUndefined();

      const profile = db
        .prepare('SELECT * FROM journalist_profiles WHERE user_id = ?')
        .get(res.body.user.user_id);
      expect(profile).toBeUndefined();
    });

    it('FR-1.1: rejects disallowed roles (e.g., publisher, admin, empty) with 400 VALIDATION_ERROR and fields.role', async () => {
      for (const badRole of ['publisher', 'admin', '', null, 123]) {
        const res = await request(app).post('/api/auth/register').send({
          username: 'bad_role_user',
          full_name: 'Bad Role',
          password: 'Password@123',
          role: badRole,
        });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.fields.role).toBeDefined();
      }
    });

    it('FR-1.1: registers a journalist with journalist_profiles in one transaction and never returns org/affiliation on A1/A2/A3', async () => {
      const res = await request(app).post('/api/auth/register').send({
        username: 'new_journo_1',
        full_name: '  Arjun Mehta  ',
        password: 'Password@123',
        role: 'journalist',
        organisation_name: '  Bengal Press Guild  ',
        affiliation_id: '  BPG-2026/09  ',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        user_id: expect.any(Number),
        username: 'new_journo_1',
        full_name: 'Arjun Mehta',
        role: 'journalist',
        auth_provider: 'local',
      });
      expect(res.body.user.organisation_name).toBeUndefined();
      expect(res.body.user.affiliation_id).toBeUndefined();

      const profile = db
        .prepare('SELECT organisation_name, affiliation_id FROM journalist_profiles WHERE user_id = ?')
        .get(res.body.user.user_id);
      expect(profile).toEqual({
        organisation_name: 'Bengal Press Guild',
        affiliation_id: 'BPG-2026/09',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        username: 'new_journo_1',
        password: 'Password@123',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.organisation_name).toBeUndefined();
      expect(loginRes.body.user.affiliation_id).toBeUndefined();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${res.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.organisation_name).toBeUndefined();
      expect(meRes.body.user.affiliation_id).toBeUndefined();
    });

    it('FR-1.1: requires valid organisation_name and affiliation_id when role is journalist', async () => {
      const missingRes = await request(app).post('/api/auth/register').send({
        username: 'missing_org_journo',
        full_name: 'Missing Org',
        password: 'Password@123',
        role: 'journalist',
      });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(missingRes.body.error.fields.organisation_name).toBeDefined();
      expect(missingRes.body.error.fields.affiliation_id).toBeDefined();

      const badAffRes = await request(app).post('/api/auth/register').send({
        username: 'bad_aff_journo',
        full_name: 'Bad Aff',
        password: 'Password@123',
        role: 'journalist',
        organisation_name: 'Valid Org Name',
        affiliation_id: 'INVALID@ID!',
      });
      expect(badAffRes.status).toBe(400);
      expect(badAffRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(badAffRes.body.error.fields.affiliation_id).toBeDefined();

      const row = db
        .prepare("SELECT * FROM users WHERE username IN ('missing_org_journo', 'bad_aff_journo')")
        .get();
      expect(row).toBeUndefined();
    });

    it('FR-1.1: rolls back users insert if journalist_profiles insert fails in transaction', async () => {
      db.exec(`
        CREATE TRIGGER fail_journalist_profile_insert
        BEFORE INSERT ON journalist_profiles
        BEGIN
          SELECT RAISE(ABORT, 'simulated profile insert failure');
        END;
      `);

      const res = await request(app).post('/api/auth/register').send({
        username: 'tx_rollback_journo',
        full_name: 'Rollback Test',
        password: 'Password@123',
        role: 'journalist',
        organisation_name: 'Rollback Media',
        affiliation_id: 'RM-001',
      });

      expect(res.status).toBe(500);
      const userRow = db
        .prepare("SELECT * FROM users WHERE username = 'tx_rollback_journo'")
        .get();
      expect(userRow).toBeUndefined();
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
      const disabledApp = createApp({ db, googleClientId: null });
      const res = await request(disabledApp).get('/api/auth/config');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        google_enabled: false,
        google_client_id: null,
      });
    });

    it('FR-1.5: POST /api/auth/google returns 503 GOOGLE_NOT_CONFIGURED when GOOGLE_CLIENT_ID is unset', async () => {
      const disabledApp = createApp({ db, googleClientId: null });
      const res = await request(disabledApp).post('/api/auth/google').send({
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

    it('FR-1.5: POST /api/auth/google returns 409 GOOGLE_ACCOUNT_CONFLICT when email is already linked to another sub', async () => {
      let subToReturn = 'google-sub-first';
      const mockOauthClient = {
        verifyIdToken: async () => ({
          getPayload: () => ({
            sub: subToReturn,
            email: 'shared@example.com',
            email_verified: true,
            name: 'Shared Email User',
          }),
        }),
      };
      const configuredApp = createApp({
        db,
        googleClientId: 'test-google-client-id.apps.googleusercontent.com',
        oauthClient: mockOauthClient,
      });

      const first = await request(configuredApp).post('/api/auth/google').send({
        credential: 'token-1',
      });
      expect(first.status).toBe(200);

      subToReturn = 'google-sub-second';
      const conflict = await request(configuredApp).post('/api/auth/google').send({
        credential: 'token-2',
      });
      expect(conflict.status).toBe(409);
      expect(conflict.body.error.code).toBe('GOOGLE_ACCOUNT_CONFLICT');
      expect(conflict.body.error.message).toBe(
        'This email is already linked to another Google sign-in.'
      );
    });
  });

  describe('Seed data integrity (06-seed-data.md)', () => {
    it('seeds 5 users, 2 journalist_profiles, 8 categories, 12 articles, and expected interaction counts', () => {
      const users = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
      const profiles = db
        .prepare('SELECT user_id, organisation_name, affiliation_id FROM journalist_profiles ORDER BY user_id ASC')
        .all();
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
      expect(profiles).toEqual([
        {
          user_id: 1,
          organisation_name: 'Calcutta School of Journalism',
          affiliation_id: 'CSJ-2026-014',
        },
        {
          user_id: 2,
          organisation_name: 'Eastern Media Institute',
          affiliation_id: 'EMI-2026-029',
        },
      ]);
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
