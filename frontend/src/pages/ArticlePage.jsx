import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { ArticleMedia } from '../components/ArticleMedia.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { CommentIcon, HeartIcon, ShareIcon } from '../components/Icons.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS } from '../labels.js';
import { formatDateTime } from '../utils/format.js';
import { NotFoundPage } from './NotFoundPage.jsx';

const COMMENTS_LIMIT = 10;

export function ArticlePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [article, setArticle] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [comments, setComments] = useState([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentsLoadingMore, setCommentsLoadingMore] = useState(false);

  const [likeBusy, setLikeBusy] = useState(false);
  const [likePopping, setLikePopping] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [fallbackShareUrl, setFallbackShareUrl] = useState('');
  const [guestPrompt, setGuestPrompt] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const commentsSectionRef = useRef(null);
  const popTimerRef = useRef(null);

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    return () => {
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setNotFound(false);
    setArticle(null);
    setComments([]);
    setCommentsTotal(0);
    setCommentsPage(1);
    setGuestPrompt(false);
    setFallbackShareUrl('');
    setCommentError('');

    Promise.all([
      apiFetch(`/api/articles/${id}`, { skipAuthRedirect: true }),
      apiFetch(`/api/articles/${id}/comments?page=1&limit=${COMMENTS_LIMIT}`, {
        skipAuthRedirect: true,
      }),
    ])
      .then(([articleData, commentsData]) => {
        if (!active) return;
        setArticle(articleData);
        setComments(Array.isArray(commentsData?.items) ? commentsData.items : []);
        setCommentsTotal(Number(commentsData?.total) || 0);
        setCommentsPage(1);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setNotFound(true);
        } else {
          setError(err?.message || 'Could not load this article.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const role = user?.role || null;
  const isGuest = !user;
  const isReader = role === 'reader';
  const isStaff = role === 'journalist' || role === 'publisher';
  const isPublisher = role === 'publisher';
  const loginUrl = `/login?next=${encodeURIComponent(`/article/${id}`)}`;

  async function handleLike() {
    if (isGuest) {
      setGuestPrompt(true);
      return;
    }
    if (!isReader || likeBusy || !article) return;

    setLikeBusy(true);
    try {
      const data = await apiFetch(`/api/articles/${id}/like`, { method: 'POST' });
      setArticle((prev) =>
        prev
          ? {
              ...prev,
              liked_by_me: Boolean(data.liked),
              like_count: Number(data.like_count ?? prev.like_count),
            }
          : prev,
      );
      if (data.liked) {
        setLikePopping(true);
        if (popTimerRef.current) clearTimeout(popTimerRef.current);
        popTimerRef.current = setTimeout(() => setLikePopping(false), 200);
      }
      if (data.message) showToast(data.message, 'success');
    } catch (err) {
      showToast(err?.message || 'Could not update like.', 'error');
    } finally {
      setLikeBusy(false);
    }
  }

  async function handleShare() {
    if (isGuest) {
      setGuestPrompt(true);
      return;
    }
    if (!isReader || shareBusy || !article) return;

    setShareBusy(true);
    setFallbackShareUrl('');
    try {
      const data = await apiFetch(`/api/articles/${id}/share`, { method: 'POST' });
      setArticle((prev) =>
        prev
          ? {
              ...prev,
              share_count: Number(data.share_count ?? prev.share_count),
            }
          : prev,
      );

      const urlToCopy = data.share_url || window.location.href;
      let copied = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(urlToCopy);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (copied) {
        showToast('Link copied', 'success');
      } else {
        setFallbackShareUrl(urlToCopy);
        if (data.message) showToast(data.message, 'success');
      }
    } catch (err) {
      showToast(err?.message || 'Could not share article.', 'error');
    } finally {
      setShareBusy(false);
    }
  }

  function handleScrollToComments() {
    commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!isReader || commentBusy) return;
    const trimmed = commentText.trim();
    if (trimmed.length === 0 || trimmed.length > 500) return;

    setCommentBusy(true);
    setCommentError('');
    try {
      const data = await apiFetch(`/api/articles/${id}/comments`, {
        method: 'POST',
        body: { comment_text: trimmed },
      });
      if (data?.comment) {
        setComments((prev) => [data.comment, ...prev]);
      }
      setCommentsTotal((prev) => prev + 1);
      setArticle((prev) =>
        prev
          ? {
              ...prev,
              comment_count: Number(data?.comment_count ?? prev.comment_count + 1),
            }
          : prev,
      );
      setCommentText('');
      if (data?.message) showToast(data.message, 'success');
    } catch (err) {
      if (err?.code === 'COMMENT_REJECTED' || err?.status === 400) {
        setCommentError(err.fields?.comment_text || err.message);
      } else {
        showToast(err?.message || 'Could not post comment.', 'error');
      }
    } finally {
      setCommentBusy(false);
    }
  }

  async function handleLoadMoreComments() {
    if (commentsLoadingMore) return;
    const nextPage = commentsPage + 1;
    setCommentsLoadingMore(true);
    try {
      const data = await apiFetch(
        `/api/articles/${id}/comments?page=${nextPage}&limit=${COMMENTS_LIMIT}`,
        { skipAuthRedirect: true },
      );
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.interaction_id));
        const merged = [...prev];
        for (const item of nextItems) {
          if (!seen.has(item.interaction_id)) merged.push(item);
        }
        return merged;
      });
      setCommentsTotal(Number(data?.total) || commentsTotal);
      setCommentsPage(nextPage);
    } catch (err) {
      showToast(err?.message || 'Could not load more comments.', 'error');
    } finally {
      setCommentsLoadingMore(false);
    }
  }

  async function handlePublisherDelete() {
    if (!isPublisher || deleteBusy) return;
    setDeleteBusy(true);
    try {
      const data = await apiFetch(`/api/publisher/articles/${id}`, { method: 'DELETE' });
      setDeleteOpen(false);
      showToast(data?.message || 'Article removed', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteOpen(false);
      showToast(err?.message || 'Could not remove article.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading) {
    return (
      <article className="article-page">
        <div className="article-container">
          <Skeleton variant="line" width="100px" />
          <Skeleton variant="title" width="90%" />
          <Skeleton variant="line" width="240px" />
          <Skeleton variant="box" />
          <Skeleton variant="line" />
          <Skeleton variant="line" />
          <Skeleton variant="line" width="80%" />
        </div>
      </article>
    );
  }

  if (notFound) {
    return <NotFoundPage />;
  }

  if (error) {
    return (
      <div className="article-page">
        <div className="article-container">
          <ErrorBanner message={error} onRetry={retry} />
        </div>
      </div>
    );
  }

  if (!article) return null;

  const paragraphs = String(article.content || '')
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const trimmedCommentLen = commentText.trim().length;
  const commentValid = trimmedCommentLen >= 1 && trimmedCommentLen <= 500;

  return (
    <article className="article-page">
      <header className="article-header">
        <div className="article-container">
          {article.category?.name ? (
            <Link
              to={`/?category_id=${article.category.category_id}`}
              className="article-category-label"
            >
              {article.category.name}
            </Link>
          ) : null}

          <h1 className="article-headline" data-testid="article-title">
            {article.title}
          </h1>

          <div className="article-byline article-byline--detail">
            <span>By {article.author?.full_name || 'Staff'}</span>
            <span className="meta-sep" aria-hidden="true" />
            <time dateTime={article.published_at || undefined}>
              {formatDateTime(article.published_at)}
            </time>
          </div>

          {Array.isArray(article.tags) && article.tags.length > 0 ? (
            <ul className="article-tags" aria-label="Tags">
              {article.tags.map((tag) => (
                <li key={tag}>
                  <Link to={`/search?q=${encodeURIComponent(tag)}`} className="tag-chip">
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      <div className="article-media-wrap">
        <ArticleMedia
          mediaLink={article.media_link}
          title={article.title}
          categoryName={article.category?.name || ''}
          aspect="16/9"
          eager
          showExternalLink
        />
      </div>

      <div className="article-container">
        <div className="article-body">
          {paragraphs.map((para, idx) => (
            <p key={idx} className={idx === 0 ? 'article-first-paragraph' : undefined}>
              {para}
            </p>
          ))}
        </div>

        <div className="interaction-bar-wrap">
          <div className="interaction-bar" role="region" aria-label="Article interactions">
            <button
              type="button"
              className={`btn btn-secondary interaction-btn${article.liked_by_me ? ' is-liked' : ''}${likePopping ? ' is-popping' : ''}`}
              disabled={isStaff || likeBusy}
              aria-pressed={isReader ? Boolean(article.liked_by_me) : undefined}
              onClick={handleLike}
              data-testid="like-button"
            >
              <HeartIcon size={17} filled={Boolean(article.liked_by_me)} />
              <span>{BUTTON_LABELS.like}</span>
              <span className="interaction-count" data-testid="like-count">
                {article.like_count ?? 0}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-secondary interaction-btn"
              onClick={handleScrollToComments}
            >
              <CommentIcon size={17} />
              <span>Comment</span>
              <span className="interaction-count" data-testid="comment-count">
                {article.comment_count ?? commentsTotal}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-secondary interaction-btn"
              disabled={isStaff || shareBusy}
              onClick={handleShare}
              data-testid="share-button"
            >
              <ShareIcon size={17} />
              <span>{BUTTON_LABELS.share}</span>
              <span className="interaction-count" data-testid="share-count">
                {article.share_count ?? 0}
              </span>
            </button>

            {isPublisher ? (
              <button
                type="button"
                className="btn btn-danger interaction-btn interaction-btn--delete"
                onClick={() => setDeleteOpen(true)}
                data-testid="delete-article-button"
              >
                {BUTTON_LABELS.delete}
              </button>
            ) : null}
          </div>

          {guestPrompt ? (
            <p className="interaction-note" data-testid="interaction-login-prompt">
              Log in to like this article.{' '}
              <Link to={loginUrl} className="inline-link">
                {BUTTON_LABELS.login}
              </Link>
            </p>
          ) : null}

          {isStaff ? (
            <p className="interaction-note" data-testid="readers-only-note">
              Only readers can like, comment or share.
            </p>
          ) : null}

          {fallbackShareUrl ? (
            <div className="share-fallback">
              <label htmlFor="share-fallback-input" className="field-label">
                Copy link
              </label>
              <input
                id="share-fallback-input"
                type="text"
                readOnly
                value={fallbackShareUrl}
                className="input"
                onFocus={(e) => e.target.select()}
              />
            </div>
          ) : null}
        </div>

        <section
          id="comments"
          ref={commentsSectionRef}
          className="comments-section"
          aria-labelledby="discussion-heading"
        >
          <h2 id="discussion-heading" className="comments-heading">
            Discussion
          </h2>

          {isGuest ? (
            <p className="comments-role-note" data-testid="login-prompt">
              Log in to join the discussion.{' '}
              <Link to={loginUrl} className="inline-link">
                {BUTTON_LABELS.login}
              </Link>
            </p>
          ) : null}

          {isStaff ? (
            <p className="comments-role-note" data-testid="comments-readers-only-note">
              Only readers can like, comment or share.
            </p>
          ) : null}

          {isReader ? (
            <form className="comment-form" onSubmit={handleCommentSubmit}>
              <div className="field">
                <label htmlFor="comment-composer" className="field-label">
                  Add a comment
                </label>
                <textarea
                  id="comment-composer"
                  className={`textarea${commentError ? ' input-error' : ''}`}
                  rows={3}
                  value={commentText}
                  onChange={(e) => {
                    setCommentText(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  placeholder="Share your thoughts on this article…"
                  aria-describedby={commentError ? 'comment-error-msg' : 'comment-counter'}
                  data-testid="comment-input"
                />
                <div className="comment-form-footer">
                  <span
                    id="comment-counter"
                    className={`comment-counter${trimmedCommentLen > 500 ? ' is-over' : ''}`}
                  >
                    {trimmedCommentLen} / 500
                  </span>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!commentValid || commentBusy}
                    data-testid="comment-submit"
                  >
                    {commentBusy ? <span className="btn-spinner" aria-hidden="true" /> : null}
                    {BUTTON_LABELS.postComment}
                  </button>
                </div>
                {commentError ? (
                  <p id="comment-error-msg" className="field-error" role="alert">
                    <span className="field-error-badge" aria-hidden="true">
                      !
                    </span>
                    <span>{commentError}</span>
                  </p>
                ) : null}
              </div>
            </form>
          ) : null}

          {comments.length === 0 ? (
            <p className="comments-empty">No comments yet.</p>
          ) : (
            <ul className="comments-list">
              {comments.map((comment) => (
                <li
                  key={comment.interaction_id}
                  className="comment-item"
                  data-testid="comment-item"
                >
                  <div className="comment-item-header">
                    <span className="comment-author">{comment.user?.full_name || 'Reader'}</span>
                    <time
                      className="comment-time"
                      dateTime={comment.created_at || undefined}
                    >
                      {formatDateTime(comment.created_at)}
                    </time>
                  </div>
                  <p className="comment-text">{comment.comment_text}</p>
                </li>
              ))}
            </ul>
          )}

          {comments.length < commentsTotal ? (
            <div className="comments-more">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={commentsLoadingMore}
                onClick={handleLoadMoreComments}
                data-testid="comments-load-more"
              >
                {commentsLoadingMore ? (
                  <span className="btn-spinner" aria-hidden="true" />
                ) : null}
                {BUTTON_LABELS.loadMore}
              </button>
            </div>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Remove article"
        message="Remove this article from the portal? This can't be undone."
        confirmLabel={BUTTON_LABELS.delete}
        danger
        loading={deleteBusy}
        onConfirm={handlePublisherDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </article>
  );
}
