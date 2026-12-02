import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { assertValidEnv, PLACEHOLDER_JWT_SECRET } from '../src/config/env.js';
import { initDb } from '../src/db/connection.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');

describe('B4: production secret guard and frontend static serving', () => {
  describe('NFR-3: production JWT_SECRET validation', () => {
    it('throws in production when JWT_SECRET is missing, empty, or whitespace-only', () => {
      expect(() => assertValidEnv({ nodeEnv: 'production', jwtSecret: '' })).toThrow(/JWT_SECRET/);
      expect(() => assertValidEnv({ nodeEnv: 'production', jwtSecret: undefined })).toThrow(
        /JWT_SECRET/
      );
      expect(() =>
        assertValidEnv({ nodeEnv: 'production', jwtSecret: ' '.repeat(40) })
      ).toThrow(/JWT_SECRET/);
    });

    it('throws in production when JWT_SECRET is shorter than 32 characters', () => {
      expect(() =>
        assertValidEnv({ nodeEnv: 'production', jwtSecret: 'a'.repeat(31) })
      ).toThrow(/JWT_SECRET/);
    });

    it('throws in production when JWT_SECRET is the .env.example placeholder', () => {
      expect(() =>
        assertValidEnv({ nodeEnv: 'production', jwtSecret: PLACEHOLDER_JWT_SECRET })
      ).toThrow(/JWT_SECRET/);
    });

    it('allows startup in production when JWT_SECRET is at least 32 non-placeholder characters', () => {
      expect(() =>
        assertValidEnv({
          nodeEnv: 'production',
          jwtSecret: 'prod-super-secret-value-with-36-chars',
        })
      ).not.toThrow();
    });

    it('server entrypoint exits non-zero in production with missing or placeholder JWT_SECRET', () => {
      for (const secret of ['', 'short-secret', PLACEHOLDER_JWT_SECRET]) {
        const result = spawnSync(process.execPath, ['src/server.js'], {
          cwd: backendRoot,
          env: {
            ...process.env,
            NODE_ENV: 'production',
            JWT_SECRET: secret,
            DB_PATH: ':memory:',
          },
          encoding: 'utf8',
        });
        expect(result.status).not.toBe(0);
        expect(`${result.stdout}${result.stderr}`).toMatch(/JWT_SECRET/);
      }
    });
  });

  describe('Production frontend serving & SPA fallback', () => {
    let db;
    let tempDistDir;

    beforeEach(() => {
      db = initDb(':memory:');
      seedIfEmpty(db);
      tempDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onp-dist-'));
      fs.mkdirSync(path.join(tempDistDir, 'assets'), { recursive: true });
      fs.writeFileSync(
        path.join(tempDistDir, 'index.html'),
        '<!doctype html><html><body><div id="root">ONP SPA</div></body></html>',
        'utf8'
      );
      fs.writeFileSync(
        path.join(tempDistDir, 'assets', 'app.js'),
        'console.log("onp-bundle");',
        'utf8'
      );
    });

    afterEach(() => {
      db.close();
      fs.rmSync(tempDistDir, { recursive: true, force: true });
    });

    it('serves index.html at / and falls back to index.html for non-/api GET routes', async () => {
      const app = createApp({ db, frontendDistDir: tempDistDir });

      const rootRes = await request(app).get('/');
      expect(rootRes.status).toBe(200);
      expect(rootRes.headers['content-type']).toMatch(/text\/html/);
      expect(rootRes.text).toContain('ONP SPA');

      for (const route of ['/login', '/articles/1', '/journalist', '/publisher/queue']) {
        const res = await request(app).get(route);
        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toMatch(/text\/html/);
        expect(res.text).toContain('ONP SPA');
      }
    });

    it('serves built static files before SPA fallback', async () => {
      const app = createApp({ db, frontendDistDir: tempDistDir });

      const assetRes = await request(app).get('/assets/app.js');
      expect(assetRes.status).toBe(200);
      expect(assetRes.text).toContain('console.log("onp-bundle")');
    });

    it('never intercepts /api/* routes and still returns JSON 404 for unknown /api/*', async () => {
      const app = createApp({ db, frontendDistDir: tempDistDir });

      const healthRes = await request(app).get('/api/health');
      expect(healthRes.status).toBe(200);
      expect(healthRes.body).toEqual({ status: 'ok' });

      const feedRes = await request(app).get('/api/articles');
      expect(feedRes.status).toBe(200);
      expect(Array.isArray(feedRes.body.items)).toBe(true);

      const unknownApiRes = await request(app).get('/api/nonexistent-endpoint');
      expect(unknownApiRes.status).toBe(404);
      expect(unknownApiRes.headers['content-type']).toMatch(/application\/json/);
      expect(unknownApiRes.body.error.code).toBe('NOT_FOUND');
    });

    it('does not serve index.html for non-GET requests to unknown non-/api routes', async () => {
      const app = createApp({ db, frontendDistDir: tempDistDir });

      const res = await request(app).post('/articles/1');
      expect(res.status).toBe(404);
    });

    it('boots cleanly without error when frontendDistDir does not exist', async () => {
      const missingDir = path.join(tempDistDir, 'does-not-exist');
      const app = createApp({ db, frontendDistDir: missingDir });

      const healthRes = await request(app).get('/api/health');
      expect(healthRes.status).toBe(200);
      expect(healthRes.body).toEqual({ status: 'ok' });

      const rootRes = await request(app).get('/');
      expect(rootRes.status).toBe(404);
    });
  });
});
