import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS, STATUS_LABELS } from '../labels.js';
import { formatDateTime } from '../utils/format.js';

const PAGE_LIMIT = 10;

const STATUS_TABS = [
  { key: 'all', value: '', label: 'All' },
  { key: 'draft', value: 'draft', label: STATUS_LABELS.draft },
  { key: 'pending', value: 'pending', label: STATUS_LABELS.pending },
  { key: 'modification_required', value: 'modification_required', label: STATUS_LABELS.modification_required },
  { key: 'published', value: 'published', label: STATUS_LABELS.published },
  { key: 'rejected', value: 'rejected', label: STATUS_LABELS.rejected },
];

function truncateNote(note, max = 100) {
  if (!note) return '';
  const trimmed = note.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max)}…`;
}

export function JournalistDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const statusParam = searchParams.get('status') || '';
  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [actionBusyId, setActionBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('page', String(pageParam));
    params.set('limit', String(PAGE_LIMIT));
    if (statusParam) {
      params.set('status', statusParam);
    }

    apiFetch(`/api/journalist/articles?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setTotal(Number(data?.total) || 0);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Could not load your articles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusParam, pageParam, reloadKey]);

  function selectTab(statusValue) {
    const next = new URLSearchParams();
    if (statusValue) next.set('status', statusValue);
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    const next = new URLSearchParams();
    if (statusParam) next.set('status', statusParam);
    if (nextPage > 1) next.set('page', String(nextPage));
    setSearchParams(next);
  }

  async function handleRowTransition(articleId, endpoint) {
    if (actionBusyId) return;
    setActionBusyId(articleId);
    try {
      const res = await apiFetch(`/api/journalist/articles/${articleId}/${endpoint}`, {
        method: 'POST',
      });
      showToast(res?.message || 'Done', 'success');
      reload();
    } catch (err) {
      if (err?.status === 409) {
        showToast("This article's status changed. The list was refreshed.", 'error');
        reload();
      } else {
        showToast(err?.message || 'Action failed.', 'error');
      }
    } finally {
      setActionBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    try {
      const res = await apiFetch(`/api/journalist/articles/${deleteTarget.article_id}`, {
        method: 'DELETE',
      });
      showToast(res?.message || 'Article deleted', 'success');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      if (err?.status === 409 || err?.status === 404) {
        showToast("This article's status changed. The list was refreshed.", 'error');
        setDeleteTarget(null);
        reload();
      } else {
        showToast(err?.message || 'Could not delete article.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <section className="desk-page">
      <div className="desk-header">
        <div>
          <h1 className="page-heading">My articles</h1>
        </div>
        <Link
          to="/journalist/new"
          className="btn btn-primary"
          data-testid="new-article-button"
        >
          {BUTTON_LABELS.newArticle}
        </Link>
      </div>

      <div className="status-tabs" role="tablist" aria-label="Filter by status">
        {STATUS_TABS.map((tab) => {
          const isActive = statusParam === tab.value;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab${isActive ? ' is-active' : ''}`}
              onClick={() => selectTab(tab.value)}
              data-testid={`status-tab-${tab.key}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} onRetry={reload} />

      {loading ? (
        <div className="desk-panel" aria-busy="true">
          <Skeleton variant="title" />
          <Skeleton variant="line" />
          <Skeleton variant="line" />
          <Skeleton variant="line" />
        </div>
      ) : !error && items.length === 0 ? (
        <div className="empty-state">
          <h2 className="empty-state-title">
            {statusParam ? 'No articles in this status' : 'No articles yet'}
          </h2>
          <p className="empty-state-text">
            {statusParam
              ? 'Try another status tab or write a new article.'
              : "You haven't written anything yet. Start with New article."}
          </p>
          <Link to="/journalist/new" className="btn btn-primary">
            {BUTTON_LABELS.newArticle}
          </Link>
        </div>
      ) : items.length > 0 ? (
        <div className="desk-panel">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Last updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((article) => {
                  const id = article.article_id;
                  const status = article.status;
                  const isBusy = actionBusyId === id;
                  const showNote =
                    (status === 'rejected' || status === 'modification_required') &&
                    article.review_note;

                  return (
                    <tr key={id} data-testid="article-row">
                      <td>
                        <Link
                          to={`/journalist/articles/${id}`}
                          className="headline-link desk-row-title"
                        >
                          {article.title}
                        </Link>
                        {showNote ? (
                          <p className="desk-row-note">
                            {truncateNote(article.review_note, 100)}
                          </p>
                        ) : null}
                      </td>
                      <td className="desk-row-meta">
                        {article.category?.name || '—'}
                      </td>
                      <td>
                        <span className={`status-chip status-chip--${status}`}>
                          {STATUS_LABELS[status] || status}
                        </span>
                      </td>
                      <td className="desk-row-meta">
                        {formatDateTime(article.updated_at)}
                      </td>
                      <td>
                        <div className="desk-row-actions">
                          <Link
                            to={`/journalist/articles/${id}`}
                            className="btn btn-secondary btn-sm"
                            data-testid="action-view"
                          >
                            {BUTTON_LABELS.view}
                          </Link>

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
                                disabled={isBusy}
                                onClick={() => handleRowTransition(id, 'submit')}
                                data-testid="action-submit"
                              >
                                {isBusy ? <span className="btn-spinner" aria-hidden="true" /> : null}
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
                              disabled={isBusy}
                              onClick={() => handleRowTransition(id, 'recall')}
                              data-testid="action-recall"
                            >
                              {isBusy ? <span className="btn-spinner" aria-hidden="true" /> : null}
                              {BUTTON_LABELS.recall}
                            </button>
                          ) : null}

                          {status === 'published' ? (
                            <Link
                              to={`/article/${id}`}
                              className="btn btn-secondary btn-sm"
                            >
                              Open public page
                            </Link>
                          ) : null}

                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(article)}
                            data-testid="action-delete"
                          >
                            {BUTTON_LABELS.delete}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <nav className="pagination" aria-label="Articles pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pageParam <= 1}
                onClick={() => goToPage(pageParam - 1)}
                data-testid="page-prev"
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {pageParam} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pageParam >= totalPages}
                onClick={() => goToPage(pageParam + 1)}
                data-testid="page-next"
              >
                Next
              </button>
            </nav>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete article"
        message={
          deleteTarget?.status === 'published'
            ? "This removes your live article from the portal. This can't be undone."
            : "Delete this article? This can't be undone."
        }
        confirmLabel={BUTTON_LABELS.delete}
        danger
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
