import { articleRepository } from '../repositories/articleRepository.js';
import { interactionRepository } from '../repositories/interactionRepository.js';
import { AppError } from '../utils/errors.js';
import {
  parsePositiveIntId,
  validatePaginationQuery,
  validatePublicArticlesQuery,
} from '../utils/validate.js';

export const newsSearchService = {
  listCategories(db) {
    const items = articleRepository.listCategories(db);
    return { items };
  },

  listArticles(db, query) {
    const { categoryId, q, sort, page, limit } = validatePublicArticlesQuery(query);
    const { items, total } = articleRepository.listPublished(db, {
      categoryId,
      q,
      sort,
      page,
      limit,
    });
    return { items, page, limit, total };
  },

  getArticle(db, rawId, user) {
    const articleId = parsePositiveIntId(rawId);
    const readerUserId = user?.role === 'reader' ? user.user_id : null;
    const article = articleRepository.getPublishedDetail(db, articleId, readerUserId);
    if (!article) {
      throw new AppError(404, 'NOT_FOUND', 'Article not found');
    }
    return article;
  },

  listComments(db, rawId, query) {
    const articleId = parsePositiveIntId(rawId);
    if (!articleRepository.isPublished(db, articleId)) {
      throw new AppError(404, 'NOT_FOUND', 'Article not found');
    }
    const { page, limit } = validatePaginationQuery(query);
    const { items, total } = interactionRepository.listComments(db, {
      articleId,
      page,
      limit,
    });
    return { items, page, limit, total };
  },
};
