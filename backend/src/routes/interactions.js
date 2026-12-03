import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { interactionsService } from '../services/interactions.js';

/**
 * Creates the authenticated user interaction router (I1-I3).
 */
export function createInteractionsRouter({ db, publicBaseUrl, mildFilterEnabled }) {
  const router = Router();

  router.post('/:id/like', requireAuth, (req, res, next) => {
    try {
      const result = interactionsService.toggleLike(db, req.user.user_id, req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/comments', requireAuth, (req, res, next) => {
    try {
      const result = interactionsService.addComment(
        db,
        req.user.user_id,
        req.params.id,
        req.body,
        mildFilterEnabled
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/share', requireAuth, (req, res, next) => {
    try {
      const result = interactionsService.recordShare(
        db,
        req.user.user_id,
        req.params.id,
        publicBaseUrl
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
