import { AppError } from './errors.js';

const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

/**
 * Parses a positive integer route parameter; throws 404 NOT_FOUND for non-numeric or invalid IDs.
 */
export function parsePositiveIntId(raw) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new AppError(404, 'NOT_FOUND', 'Resource not found');
  }
  return value;
}

/**
 * Validates registration payload and returns normalized { username, full_name, password }.
 */
export function validateRegisterBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const fields = {};

  const rawUsername = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
  if (!USERNAME_RE.test(rawUsername)) {
    fields.username = 'Username must be 3 to 30 characters (letters, digits, underscore)';
  }

  const rawFullName = typeof data.full_name === 'string' ? data.full_name.trim() : '';
  if (rawFullName.length < 2 || rawFullName.length > 80) {
    fields.full_name = 'Full name must be 2 to 80 characters';
  }

  const rawPassword = typeof data.password === 'string' ? data.password : '';
  if (rawPassword.length < 8 || rawPassword.length > 72) {
    fields.password = 'Password must be 8 to 72 characters';
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return {
    username: rawUsername,
    full_name: rawFullName,
    password: rawPassword,
  };
}

/**
 * Validates login payload and returns normalized { username, password }.
 */
export function validateLoginBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const fields = {};

  const rawUsername = typeof data.username === 'string' ? data.username.trim().toLowerCase() : '';
  if (!rawUsername) {
    fields.username = 'Username is required';
  }

  const rawPassword = typeof data.password === 'string' ? data.password : '';
  if (!rawPassword) {
    fields.password = 'Password is required';
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  return {
    username: rawUsername,
    password: rawPassword,
  };
}

/**
 * Validates Google sign-in payload and returns { credential }.
 */
export function validateGoogleBody(body) {
  const data = body && typeof body === 'object' ? body : {};
  const credential = typeof data.credential === 'string' ? data.credential.trim() : '';
  if (!credential) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', {
      credential: 'Google credential is required',
    });
  }
  return { credential };
}
