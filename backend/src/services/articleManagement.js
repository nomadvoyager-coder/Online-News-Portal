import { AppError } from '../utils/errors.js';
import { nowIso } from '../utils/time.js';
import { validateArticleBody, validateJournalistListQuery } from '../utils/validate.js';
import { articleRepository } from '../repositories/articleRepository.js';

function requireOwnedVisibleArticle(db, userId, articleId) {
  const row = articleRepository.findRawById(db, articleId);
  if (!row || row.status === 'deleted') {
    throw new AppError(404, 'NOT_FOUND', 'Article not found');
  }
  if (row.author_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access this article');
  }
  return row;
}

export const articleManagement = {
  createDraft(db, userId, body) {
    const data = validateArticleBody(body, {
      categoryExists: (id) => articleRepository.categoryExists(db, id),
    });

    const now = nowIso();
    const articleId = articleRepository.createDraft(db, {
      ...data,
      author_id: userId,
      now,
    });

    return {
      article: articleRepository.getOwnerArticle(db, articleId),
      message: 'Draft saved',
    };
  },

  listMyArticles(db, userId, query) {
    const { status, page, limit } = validateJournalistListQuery(query);
    const { items, total } = articleRepository.listByAuthor(db, {
      authorId: userId,
      status,
      page,
      limit,
    });
    return { items, page, limit, total };
  },

  getMyArticle(db, userId, articleId) {
    requireOwnedVisibleArticle(db, userId, articleId);
    return articleRepository.getOwnerArticle(db, articleId);
  },

  updateMyArticle(db, userId, articleId, body) {
    const row = requireOwnedVisibleArticle(db, userId, articleId);
    if (row.status !== 'draft' && row.status !== 'modification_required') {
      throw new AppError(409, 'INVALID_STATE', 'Article cannot be edited in its current state');
    }

    const data = validateArticleBody(body, {
      categoryExists: (id) => articleRepository.categoryExists(db, id),
    });

    const updated = articleRepository.updateEditable(db, {
      articleId,
      ...data,
      now: nowIso(),
    });
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Article cannot be edited in its current state');
    }

    return {
      article: articleRepository.getOwnerArticle(db, articleId),
      message: 'Changes saved',
    };
  },

  submitMyArticle(db, userId, articleId) {
    requireOwnedVisibleArticle(db, userId, articleId);
    const updated = articleRepository.submit(db, articleId, nowIso());
    if (!updated) {
      throw new AppError(
        409,
        'INVALID_STATE',
        'Only draft or changes-requested articles can be submitted'
      );
    }

    return {
      article: articleRepository.getOwnerArticle(db, articleId),
      message: 'Article submitted for review',
    };
  },

  recallMyArticle(db, userId, articleId) {
    requireOwnedVisibleArticle(db, userId, articleId);
    const updated = articleRepository.recall(db, articleId, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Only pending articles can be recalled');
    }

    return {
      article: articleRepository.getOwnerArticle(db, articleId),
      message: 'Article recalled to drafts',
    };
  },

  deleteMyArticle(db, userId, articleId) {
    requireOwnedVisibleArticle(db, userId, articleId);
    const updated = articleRepository.softDeleteByJournalist(db, articleId, userId, nowIso());
    if (!updated) {
      throw new AppError(409, 'INVALID_STATE', 'Article cannot be deleted in its current state');
    }

    return { message: 'Article deleted' };
  },
};
