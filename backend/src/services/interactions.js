import { articleRepository } from '../repositories/articleRepository.js';
import { interactionRepository } from '../repositories/interactionRepository.js';
import { checkComment } from './commentFilter.js';
import { AppError } from '../utils/errors.js';
import { nowIso } from '../utils/time.js';
import { parsePositiveIntId } from '../utils/validate.js';

function assertPublishedArticle(db, rawId) {
  const articleId = parsePositiveIntId(rawId);
  if (!articleRepository.isPublished(db, articleId)) {
    throw new AppError(404, 'NOT_FOUND', 'Article not found');
  }
  return articleId;
}

export const interactionsService = {
  toggleLike(db, userId, rawId) {
    const articleId = assertPublishedArticle(db, rawId);
    const { liked, likeCount } = interactionRepository.toggleLike(db, {
      articleId,
      userId,
      now: nowIso(),
    });
    return {
      liked,
      like_count: likeCount,
      message: liked ? 'Liked' : 'Like removed',
    };
  },

  addComment(db, userId, rawId, body, mildFilterEnabled) {
    const articleId = assertPublishedArticle(db, rawId);
    const rawText = body && typeof body === 'object' ? body.comment_text : undefined;
    const verdict = checkComment(rawText, mildFilterEnabled);
    if (!verdict.ok) {
      throw new AppError(
        400,
        'COMMENT_REJECTED',
        verdict.message,
        { comment_text: verdict.message },
        verdict.reason
      );
    }

    const { comment, commentCount } = interactionRepository.createComment(db, {
      articleId,
      userId,
      commentText: rawText.trim(),
      now: nowIso(),
    });

    return {
      comment,
      comment_count: commentCount,
      message: 'Comment posted',
    };
  },

  recordShare(db, userId, rawId, publicBaseUrl) {
    const articleId = assertPublishedArticle(db, rawId);
    const shareCount = interactionRepository.createShare(db, {
      articleId,
      userId,
      now: nowIso(),
    });
    const baseUrl = (publicBaseUrl || '').replace(/\/+$/, '');
    return {
      share_count: shareCount,
      share_url: `${baseUrl}/article/${articleId}`,
      message: 'Share counted',
    };
  },
};
