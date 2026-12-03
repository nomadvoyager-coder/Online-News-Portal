import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { AppError } from '../utils/errors.js';
import { nowIso } from '../utils/time.js';
import * as userRepository from '../repositories/userRepository.js';

const BCRYPT_COST = 10;

function signAuthToken(user, { jwtSecret, jwtExpiresIn }) {
  return jwt.sign({ user_id: user.user_id, role: user.role }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  });
}

function deriveGoogleFullName(payload) {
  const emailLocal = typeof payload.email === 'string' ? payload.email.split('@')[0] : '';
  const candidate = (typeof payload.name === 'string' && payload.name.trim()) || emailLocal.trim();
  const clamped = candidate.slice(0, 80).trim();
  return clamped.length >= 2 ? clamped : 'Reader';
}

function deriveGoogleUsernameBase(payload) {
  const emailLocal = typeof payload.email === 'string' ? payload.email.split('@')[0] : '';
  const cleaned = emailLocal.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
  return cleaned.length >= 3 ? cleaned : 'reader';
}

function generateUniqueGoogleUsername(db, base) {
  if (!userRepository.usernameExists(db, base)) {
    return base;
  }
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const digits = String(crypto.randomInt(1000, 10000));
    const candidate = `${base}_${digits}`;
    if (!userRepository.usernameExists(db, candidate)) {
      return candidate;
    }
  }
  throw new AppError(500, 'INTERNAL_ERROR', 'Unable to allocate a unique username');
}

function isGoogleNetworkError(err) {
  const code = err?.code || err?.cause?.code;
  if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'ECONNRESET'].includes(code)) {
    return true;
  }
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('network') || msg.includes('fetch failed') || msg.includes('timeout');
}

/**
 * Registers a new local user account (reader or journalist).
 */
export async function registerUser(
  db,
  { username, full_name, password, role = 'reader', organisation_name = null, affiliation_id = null },
  jwtConfig
) {
  const normalizedUsername = username.toLowerCase();
  if (userRepository.usernameExists(db, normalizedUsername)) {
    throw new AppError(409, 'USERNAME_TAKEN', 'Username is already taken');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  let user;
  try {
    user = userRepository.createLocalUser(db, {
      username: normalizedUsername,
      fullName: full_name,
      passwordHash,
      role,
      organisationName: role === 'journalist' ? organisation_name : null,
      affiliationId: role === 'journalist' ? affiliation_id : null,
      createdAt: nowIso(),
    });
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE constraint failed: users.username')) {
      throw new AppError(409, 'USERNAME_TAKEN', 'Username is already taken');
    }
    throw err;
  }

  const token = signAuthToken(user, jwtConfig);
  return {
    token,
    user,
    message: 'Account created',
  };
}

/**
 * Authenticates a local user with username and password.
 */
export async function loginUser(db, { username, password }, jwtConfig) {
  const normalizedUsername = username.toLowerCase();
  const record = userRepository.findAuthByUsername(db, normalizedUsername);

  if (!record || !record.password_hash) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  const matches = await bcrypt.compare(password, record.password_hash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  const user = {
    user_id: record.user_id,
    username: record.username,
    full_name: record.full_name,
    role: record.role,
    auth_provider: record.auth_provider,
  };
  const token = signAuthToken(user, jwtConfig);

  return {
    token,
    user,
    message: 'Signed in',
  };
}

/**
 * Returns the authenticated user's public profile.
 */
export function getAuthenticatedUser(db, userId) {
  const user = userRepository.findPublicById(db, userId);
  if (!user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Authentication required');
  }
  return { user };
}

/**
 * Verifies a Google ID token and signs in or registers a Google reader account.
 */
export async function loginWithGoogle(
  db,
  { credential, googleClientId, oauthClient },
  jwtConfig
) {
  const client = oauthClient || new OAuth2Client(googleClientId);

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleClientId,
    });
    payload = ticket.getPayload();
  } catch (err) {
    if (isGoogleNetworkError(err)) {
      throw new AppError(503, 'GOOGLE_UNAVAILABLE', 'Google sign-in is temporarily unavailable');
    }
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Invalid Google token');
  }

  if (!payload || !payload.sub || payload.email_verified !== true) {
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Invalid Google token');
  }

  const runGoogleAuth = db.transaction(() => {
    const existing = userRepository.findByGoogleSub(db, payload.sub);
    if (existing) {
      return {
        user: existing,
        is_new_user: false,
        message: 'Signed in',
      };
    }

    const fullName = deriveGoogleFullName(payload);
    const usernameBase = deriveGoogleUsernameBase(payload);
    const username = generateUniqueGoogleUsername(db, usernameBase);

    const user = userRepository.createGoogleReader(db, {
      username,
      fullName,
      googleSub: payload.sub,
      email: payload.email || null,
      createdAt: nowIso(),
    });

    return {
      user,
      is_new_user: true,
      message: `Welcome, ${user.full_name}`,
    };
  });

  let result;
  try {
    result = runGoogleAuth();
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE constraint failed: users.email')) {
      throw new AppError(
        409,
        'GOOGLE_ACCOUNT_CONFLICT',
        'This email is already linked to another Google sign-in.'
      );
    }
    throw err;
  }
  const token = signAuthToken(result.user, jwtConfig);

  return {
    token,
    user: result.user,
    is_new_user: result.is_new_user,
    message: result.message,
  };
}
