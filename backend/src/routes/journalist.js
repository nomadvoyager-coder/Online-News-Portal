import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { parsePositiveIntId } from '../utils/validate.js';
import { articleManagement } from '../services/articleManagement.js';

/**
 * Creates the /api/journalist router (J1-J7).
 */
export function createJournalistRouter({ db }) {
  const router = express.Router();

  router.use(requireAuth, requireRole('journalist'));

  router.post('/articles', (req, res, next) => {
    try {
      const result = articleManagement.createDraft(db, req.user.user_id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles', (req, res, next) => {
    try {
      const result = articleManagement.listMyArticles(db, req.user.user_id, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles/:id', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = articleManagement.getMyArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.put('/articles/:id', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = articleManagement.updateMyArticle(db, req.user.user_id, articleId, req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/articles/:id/submit', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = articleManagement.submitMyArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/articles/:id/recall', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = articleManagement.recallMyArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/articles/:id', (req, res, next) => {
    try {
      const articleId = parsePositiveIntId(req.params.id);
      const result = articleManagement.deleteMyArticle(db, req.user.user_id, articleId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
