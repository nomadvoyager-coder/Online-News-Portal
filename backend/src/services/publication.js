import { AppError } from '../utils/errors.js';
import { nowIso } from '../utils/time.js';
import { validatePaginationQuery, validateReviewNoteBody } from '../utils/validate.js';
import { articleRepository } from '../repositories/articleRepository.js';

function requirePublisherVisibleArticle(db, articleId) {
  const row = articleRepository.findRawById(db, articleId);
  if (!row || (row.status !== 'pending' && row.status !== 'published')) {
    throw new AppError(404, 'NOT_FOUND', 'Article not found');
  }
  return row;
}

export const publication = {
  listQueue(db, query) {
    const { page, limit } = validatePaginationQuery(query);
    const { items, total } = articleRepository.listPendingQueue(db, { page, limit });
    return { items, page, limit, total };
  },

  getReviewArticle(db, articleId) {
    requirePublisherVisibleArticle(db, articleId);
    return articleRepository.getReviewArticle(db, articleId);
  },

  acceptArticle(db, publisherId, articleId) {
    requirePublisherVisibleArticle(db, articleId);
    const updated = articleRepository.accept(db, articleId, publisherId, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be accepted');
    }

    return {
      article: articleRepository.getReviewArticle(db, articleId, true),
      message: 'Article published',
    };
  },

  rejectArticle(db, publisherId, articleId, body) {
    const row = requirePublisherVisibleArticle(db, articleId);
    if (row.status !== 'pending') {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be rejected');
    }

    const reason = validateReviewNoteBody(body, 'reason');
    const updated = articleRepository.reject(db, articleId, publisherId, reason, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be rejected');
    }

    return {
      article: articleRepository.getReviewArticle(db, articleId, true),
      message: 'Article rejected',
    };
  },

  requestChanges(db, publisherId, articleId, body) {
    const row = requirePublisherVisibleArticle(db, articleId);
    if (row.status !== 'pending') {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be sent back for changes');
    }

    const comment = validateReviewNoteBody(body, 'comment');
    const updated = articleRepository.requestChanges(db, articleId, publisherId, comment, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be sent back for changes');
    }

    return {
      article: articleRepository.getReviewArticle(db, articleId, true),
      message: 'Changes requested',
    };
  },

  removePublishedArticle(db, publisherId, articleId) {
    requirePublisherVisibleArticle(db, articleId);
    const updated = articleRepository.softDeleteByPublisher(db, articleId, publisherId, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Only published articles can be removed');
    }

    return { message: 'Article removed' };
  },
};
