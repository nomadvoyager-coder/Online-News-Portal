import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { newsSearchService } from '../services/newsSearch.js';

/**
 * Creates the public feed, category, article detail, and comment listing router (P1-P4).
 */
export function createPublicRouter({ db }) {
  const router = Router();

  router.use(optionalAuth);

  router.get('/categories', (_req, res, next) => {
    try {
      const result = newsSearchService.listCategories(db);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles', (req, res, next) => {
    try {
      const result = newsSearchService.listArticles(db, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles/:id', (req, res, next) => {
    try {
      const result = newsSearchService.getArticle(db, req.params.id, req.user);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/articles/:id/comments', (req, res, next) => {
    try {
      const result = newsSearchService.listComments(db, req.params.id, req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
