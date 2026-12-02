import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ArticleMedia } from '../components/ArticleMedia.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS, ERROR_MESSAGES, STATUS_LABELS } from '../labels.js';
import { formatDateTime } from '../utils/format.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function JournalistArticlePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [article, setArticle] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [actionBusy, setActionBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setNotFound(false);
    setForbidden(false);

    apiFetch(`/api/journalist/articles/${id}`)
      .then((data) => {
        if (!active) return;
        setArticle(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setNotFound(true);
        } else if (err?.status === 403) {
          setForbidden(true);
        } else {
          setError(err?.message || 'Could not load article.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  async function handleTransition(endpoint) {
    if (actionBusy || !article) return;
    setActionBusy(true);
    try {
      const res = await apiFetch(`/api/journalist/articles/${id}/${endpoint}`, {
        method: 'POST',
      });
      showToast(res?.message || 'Done', 'success');
      if (res?.article) {
        setArticle(res.article);
      } else {
        reload();
      }
    } catch (err) {
      if (err?.status === 409) {
        showToast("This article's status changed. The list was refreshed.", 'error');
        reload();
      } else {
        showToast(err?.message || 'Action failed.', 'error');
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDelete() {
    if (deleteBusy) return;
    setDeleteBusy(true);
    try {
      const res = await apiFetch(`/api/journalist/articles/${id}`, {
        method: 'DELETE',
      });
      showToast(res?.message || 'Article deleted', 'success');
      navigate('/journalist', { replace: true });
    } catch (err) {
      if (err?.status === 409 || err?.status === 404) {
        showToast("This article's status changed. The list was refreshed.", 'error');
        setDeleteOpen(false);
        reload();
      } else {
        showToast(err?.message || 'Could not delete article.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  if (notFound) return <NotFoundPage />;

  if (forbidden) {
    return (
      <section className="empty-state">
        <h1 className="empty-state-title">{ERROR_MESSAGES.forbidden}</h1>
        <p className="empty-state-text">
          You can only view articles that you created.
        </p>
        <Link to="/journalist" className="btn btn-secondary">
          Back to My articles
        </Link>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="article-page" aria-busy="true">
        <Skeleton variant="title" />
        <Skeleton variant="box" />
        <Skeleton variant="line" />
        <Skeleton variant="line" />
      </section>
    );
  }

  if (error || !article) {
    return (
      <section className="article-page">
        <ErrorBanner message={error || ERROR_MESSAGES.server} onRetry={reload} />
      </section>
    );
  }

  const status = article.status;
  const showFeedback =
    (status === 'rejected' || status === 'modification_required') &&
    article.review_note;
  const paragraphs = String(article.content || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="article-page">
      <div className="desk-back-row">
        <Link to="/journalist" className="inline-link">
          Back to My articles
        </Link>
        <span className={`status-chip status-chip--${status}`}>
          {STATUS_LABELS[status] || status}
        </span>
      </div>

      {showFeedback ? (
        <aside className="feedback-box" data-testid="feedback-box">
          <h2 className="feedback-box-title">Publisher feedback</h2>
          <p className="feedback-box-note">{article.review_note}</p>
          {article.reviewed_at ? (
            <p className="feedback-box-date">
              Reviewed {formatDateTime(article.reviewed_at)}
            </p>
          ) : null}
        </aside>
      ) : null}

      <div className="desk-action-strip">
        {status === 'draft' || status === 'modification_required' ? (
          <>
            <Link
              to={`/journalist/articles/${id}/edit`}
              className="btn btn-secondary btn-sm"
              data-testid="action-edit"
            >
              {BUTTON_LABELS.edit}
            </Link>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={actionBusy}
              onClick={() => handleTransition('submit')}
              data-testid="action-submit"
            >
              {actionBusy ? <span className="btn-spinner" aria-hidden="true" /> : null}
              {status === 'modification_required'
                ? BUTTON_LABELS.resubmitReview
                : BUTTON_LABELS.submitReview}
            </button>
          </>
        ) : null}

        {status === 'pending' ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={actionBusy}
            onClick={() => handleTransition('recall')}
            data-testid="action-recall"
          >
            {actionBusy ? <span className="btn-spinner" aria-hidden="true" /> : null}
            {BUTTON_LABELS.recall}
          </button>
        ) : null}

        {status === 'published' ? (
          <Link to={`/article/${id}`} className="btn btn-secondary btn-sm">
            Open public page
          </Link>
        ) : null}

        <button
          type="button"
          className="btn btn-danger btn-sm"
          disabled={actionBusy}
          onClick={() => setDeleteOpen(true)}
          data-testid="action-delete"
        >
          {BUTTON_LABELS.delete}
        </button>
      </div>

      <header className="article-header">
        <div className="article-container">
          {article.category?.name ? (
            <span className="article-category-label">{article.category.name}</span>
          ) : null}
          <h1 className="article-headline" data-testid="article-title">
            {article.title}
          </h1>
          <div className="article-byline article-byline--detail">
            <span>Updated {formatDateTime(article.updated_at)}</span>
            {article.published_at ? (
              <>
                <span className="meta-sep" aria-hidden="true" />
                <span>Published {formatDateTime(article.published_at)}</span>
              </>
            ) : null}
          </div>
          {Array.isArray(article.tags) && article.tags.length > 0 ? (
            <ul className="article-tags" aria-label="Tags">
              {article.tags.map((tag) => (
                <li key={tag}>
                  <span className="tag-chip">{tag}</span>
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
          categoryName={article.category?.name}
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
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete article"
        message={
          status === 'published'
            ? "This removes your live article from the portal. This can't be undone."
            : "Delete this article? This can't be undone."
        }
        confirmLabel={BUTTON_LABELS.delete}
        danger
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </article>
  );
}
