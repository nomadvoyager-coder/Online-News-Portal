import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');
const rootEnvPath = path.join(repoRoot, '.env');

if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

export const PLACEHOLDER_JWT_SECRET =
  'replace-with-a-long-random-string-of-at-least-32-characters';

const nodeEnv = process.env.NODE_ENV || 'development';
const rawJwtSecret = (process.env.JWT_SECRET || '').trim();

let jwtSecret = rawJwtSecret;
if (nodeEnv !== 'production' && !jwtSecret) {
  jwtSecret = crypto.randomBytes(32).toString('hex');
  if (nodeEnv === 'development') {
    console.warn('[env] JWT_SECRET is not set; using an ephemeral random secret for development.');
  }
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 3000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  dbPath: process.env.DB_PATH || './data/onp.sqlite',
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  mildFilterEnabled: process.env.MILD_FILTER_ENABLED === 'true',
  seedJournalistPassword: process.env.SEED_JOURNALIST_PASSWORD || '',
  seedPublisherPassword: process.env.SEED_PUBLISHER_PASSWORD || '',
  seedReaderPassword: process.env.SEED_READER_PASSWORD || '',
  repoRoot,
};

/**
 * Validates required environment variables for production startup.
 * Refuses to start in production if JWT_SECRET is missing, < 32 chars, or the placeholder.
 */
export function assertValidEnv(config = env) {
  if (config.nodeEnv === 'production') {
    const secret = typeof config.jwtSecret === 'string' ? config.jwtSecret.trim() : '';
    if (!secret || secret.length < 32 || secret === PLACEHOLDER_JWT_SECRET) {
      throw new Error(
        'FATAL: In production, JWT_SECRET must be set, at least 32 characters, and not the default placeholder.'
      );
    }
  }
}
