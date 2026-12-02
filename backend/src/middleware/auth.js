import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

function extractBearerToken(req) {
  const header = req.headers?.authorization;
  if (typeof header !== 'string') {
    return null;
  }
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

function verifyToken(token, jwtSecret = env.jwtSecret) {
  const payload = jwt.verify(token, jwtSecret);
  if (!payload || typeof payload !== 'object' || !payload.user_id || !payload.role) {
    throw new Error('Invalid token payload');
  }
  return {
    user_id: payload.user_id,
    role: payload.role,
  };
}

/**
 * Requires a valid Bearer JWT; passes 401 UNAUTHENTICATED on missing, invalid, or expired tokens.
 */
export function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }

  try {
    const secret = req.app?.locals?.jwtSecret || env.jwtSecret;
    req.user = verifyToken(token, secret);
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
  }
}

/**
 * Parses a Bearer JWT when present, treating missing or invalid tokens as Guest (req.user = null).
 */
export function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const secret = req.app?.locals?.jwtSecret || env.jwtSecret;
    req.user = verifyToken(token, secret);
  } catch {
    req.user = null;
  }
  return next();
}

/**
 * Restricts access to users whose role is in the allowed list.
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action'));
    }
    return next();
  };
}
