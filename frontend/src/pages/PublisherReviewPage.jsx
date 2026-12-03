import { useCallback, useEffect, useRef, useState } from 'react';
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

const MIN_REASON = 5;
const MAX_REASON = 1000;

function ReasonDialog({ mode, open, busy, error, onSubmit, onCancel }) {
  const [reason, setReason] = useState('');
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const previousFocusRef = useRef(null);
  const busyRef = useRef(busy);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    busyRef.current = busy;
    onCancelRef.current = onCancel;
  }, [busy, onCancel]);

  useEffect(() => {
    if (!open) {
      setReason('');
      return undefined;
    }
    previousFocusRef.current = document.activeElement;
    inputRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !busyRef.current) {
        e.preventDefault();
        onCancelRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const isReject = mode === 'reject';
  const trimmed = reason.trim();
  const isValid = trimmed.length >= MIN_REASON && trimmed.length <= MAX_REASON;

  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        ref={panelRef}
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reason-dialog-title"
      >
        <h2 id="reason-dialog-title" className="dialog-title">
          {isReject ? 'Reject article' : 'Request changes'}
        </h2>
        <p className="dialog-message">
          {isReject
            ? 'Explain why this article is being rejected. The journalist will see this note.'
            : 'Describe the changes needed before this article can be published.'}
        </p>

        <ErrorBanner message={error} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isValid && !busy) onSubmit(trimmed);
          }}
        >
          <div className="field">
            <label htmlFor="reason-input" className="field-label">
              {isReject ? 'Rejection reason' : 'Requested changes'}
            </label>
            <textarea
              ref={inputRef}
              id="reason-input"
              className="textarea"
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-describedby="reason-hint"
              data-testid="reason-input"
            />
            <div className="editor-field-meta">
              <span id="reason-hint" className="field-hint">
                5 to 1,000 characters
              </span>
              <span
                className={`comment-counter${
                  trimmed.length > MAX_REASON ? ' is-over' : ''
                }`}
              >
                {trimmed.length} / {MAX_REASON}
              </span>
            </div>
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn ${isReject ? 'btn-danger' : 'btn-primary'}`}
              disabled={!isValid || busy}
              data-testid="reason-submit"
            >
              {busy ? <span className="btn-spinner" aria-hidden="true" /> : null}
              {isReject ? BUTTON_LABELS.reject : BUTTON_LABELS.requestChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PublisherReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [article, setArticle] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [acceptOpen, setAcceptOpen] = useState(false);
  const [reasonMode, setReasonMode] = useState(null); // 'reject' | 'changes' | null
  const [actionBusy, setActionBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setNotFound(false);

    apiFetch(`/api/publisher/articles/${id}`)
      .then((data) => {
        if (!active) return;
        setArticle(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setNotFound(true);
        } else {
          setError(err?.message || 'Could not load article for review.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  async function handleAccept() {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await apiFetch(`/api/publisher/articles/${id}/accept`, {
        method: 'POST',
      });
      showToast(res?.message || 'Article published', 'success');
      navigate('/publisher', { replace: true });
    } catch (err) {
      if (err?.status === 409 || err?.status === 404) {
        showToast('This article is no longer pending.', 'error');
        navigate('/publisher', { replace: true });
      } else {
        setAcceptOpen(false);
        showToast(err?.message || 'Could not publish article.', 'error');
      }
    } finally {
      setActionBusy(false);
    }
  }

  async function handleReasonSubmit(text) {
    if (actionBusy || !reasonMode) return;
    setActionBusy(true);
    setDialogError('');

    const isReject = reasonMode === 'reject';
    const endpoint = isReject
      ? `/api/publisher/articles/${id}/reject`
      : `/api/publisher/articles/${id}/request-changes`;
    const body = isReject ? { reason: text } : { comment: text };

    try {
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body,
      });
      showToast(
        res?.message || (isReject ? 'Article rejected' : 'Changes requested'),
        'success',
      );
      navigate('/publisher', { replace: true });
    } catch (err) {
      if (err?.status === 409 || err?.status === 404) {
        showToast('This article is no longer pending.', 'error');
        navigate('/publisher', { replace: true });
      } else {
        setDialogError(err?.message || 'Could not submit decision.');
      }
    } finally {
      setActionBusy(false);
    }
  }

  if (notFound) return <NotFoundPage />;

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

  const isPending = article.status === 'pending';
  const paragraphs = String(article.content || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="article-page review-page">
      <div className="desk-back-row">
        <Link to="/publisher" className="inline-link">
          Back to Review queue
        </Link>
        <span className={`status-chip status-chip--${article.status}`}>
          {STATUS_LABELS[article.status] || article.status}
        </span>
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
            <span>By {article.author?.full_name || 'Unknown author'}</span>
            {article.author?.organisation_name ? (
              <>
                <span className="meta-sep" aria-hidden="true" />
                <span data-testid="review-author-organisation">
                  {article.author.organisation_name}
                </span>
              </>
            ) : null}
            {article.author?.affiliation_id ? (
              <>
                <span className="meta-sep" aria-hidden="true" />
                <span data-testid="review-author-id">
                  ID: {article.author.affiliation_id}
                </span>
              </>
            ) : null}
            <span className="meta-sep" aria-hidden="true" />
            <span>Submitted {formatDateTime(article.submitted_at)}</span>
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

      {isPending ? (
        <div className="review-action-bar" role="region" aria-label="Review actions">
          <div className="review-action-bar-inner">
            <button
              type="button"
              className="btn btn-primary"
              disabled={actionBusy}
              onClick={() => setAcceptOpen(true)}
              data-testid="accept-button"
            >
              {BUTTON_LABELS.accept}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={actionBusy}
              onClick={() => {
                setDialogError('');
                setReasonMode('changes');
              }}
              data-testid="request-changes-button"
            >
              {BUTTON_LABELS.requestChanges}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={actionBusy}
              onClick={() => {
                setDialogError('');
                setReasonMode('reject');
              }}
              data-testid="reject-button"
            >
              {BUTTON_LABELS.reject}
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={acceptOpen}
        title="Publish article"
        message="Publish this article now?"
        confirmLabel={BUTTON_LABELS.accept}
        loading={actionBusy}
        onConfirm={handleAccept}
        onCancel={() => setAcceptOpen(false)}
      />

      <ReasonDialog
        mode={reasonMode}
        open={Boolean(reasonMode)}
        busy={actionBusy}
        error={dialogError}
        onSubmit={handleReasonSubmit}
        onCancel={() => setReasonMode(null)}
      />
    </article>
  );
}
