import express from 'express';
import { AppError } from '../utils/errors.js';
import {
  validateGoogleBody,
  validateLoginBody,
  validateRegisterBody,
} from '../utils/validate.js';
import { requireAuth } from '../middleware/auth.js';
import * as userManagement from '../services/userManagement.js';

/**
 * Creates the /api/auth router (A1, A2, A3, A5, A6).
 */
export function createAuthRouter({ db, googleClientId, jwtSecret, jwtExpiresIn, oauthClient }) {
  const router = express.Router();
  const jwtConfig = { jwtSecret, jwtExpiresIn };

  router.post('/register', async (req, res, next) => {
    try {
      const input = validateRegisterBody(req.body);
      const result = await userManagement.registerReader(db, input, jwtConfig);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const input = validateLoginBody(req.body);
      const result = await userManagement.loginUser(db, input, jwtConfig);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req, res, next) => {
    try {
      const result = userManagement.getAuthenticatedUser(db, req.user.user_id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/google', async (req, res, next) => {
    try {
      if (!googleClientId) {
        throw new AppError(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not configured');
      }
      const { credential } = validateGoogleBody(req.body);
      const result = await userManagement.loginWithGoogle(
        db,
        { credential, googleClientId, oauthClient },
        jwtConfig
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/config', (_req, res) => {
    res.status(200).json({
      google_enabled: Boolean(googleClientId),
      google_client_id: googleClientId || null,
    });
  });

  return router;
}
