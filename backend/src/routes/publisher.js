import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { parsePositiveIntId } from '../utils/validate.js';
import { publication } from '../services/publication.js';

/**
 * Creates the /api/publisher router (R1-R6).
 */
export function createPublisherRouter({ db }) {
  const router = express.Router();

  router.use(requireAuth, requireRole('publisher'));

  router.get('/queue', (req, res, next) => {
    try {
      const result = publication.listQueue(db, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles/:id', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = publication.getReviewArticle(db, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/articles/:id/accept', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = publication.acceptArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/articles/:id/reject', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = publication.rejectArticle(db, req.user.user_id, articleId, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/articles/:id/request-changes', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = publication.requestChanges(db, req.user.user_id, articleId, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/articles/:id', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = publication.removePublishedArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
