import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { BUTTON_LABELS } from '../labels.js';
import { formatDateTime } from '../utils/format.js';

const PAGE_LIMIT = 10;

export function PublisherQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const pageParam = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiFetch(`/api/publisher/queue?page=${pageParam}&limit=${PAGE_LIMIT}`)
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setTotal(Number(data?.total) || 0);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Could not load the review queue.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pageParam, reloadKey]);

  function goToPage(nextPage) {
    const next = new URLSearchParams();
    if (nextPage > 1) next.set('page', String(nextPage));
    setSearchParams(next);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <section className="desk-page">
      <div className="desk-header">
        <h1 className="page-heading">Review queue</h1>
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
          <h2 className="empty-state-title">Queue clear</h2>
          <p className="empty-state-text">Nothing is waiting for review.</p>
        </div>
      ) : items.length > 0 ? (
        <div className="desk-panel">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Category</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const targetUrl = `/publisher/articles/${item.article_id}`;
                  return (
                    <tr
                      key={item.article_id}
                      className="queue-row-clickable"
                      onClick={(e) => {
                        if (e.target.closest('a, button')) return;
                        navigate(targetUrl);
                      }}
                      data-testid="queue-row"
                    >
                      <td>
                        <Link to={targetUrl} className="headline-link desk-row-title">
                          {item.title}
                        </Link>
                      </td>
                      <td className="desk-row-meta">
                        <div>{item.author?.full_name || '—'}</div>
                        {item.author?.organisation_name ? (
                          <div className="desk-row-note" data-testid="review-author-organisation">
                            {item.author.organisation_name}
                          </div>
                        ) : null}
                        {item.author?.affiliation_id ? (
                          <div className="desk-row-note" data-testid="review-author-id">
                            ID: {item.author.affiliation_id}
                          </div>
                        ) : null}
                      </td>
                      <td className="desk-row-meta">
                        {item.category?.name || '—'}
                      </td>
                      <td className="desk-row-meta">
                        {formatDateTime(item.submitted_at)}
                      </td>
                      <td>
                        <Link to={targetUrl} className="btn btn-secondary btn-sm">
                          {BUTTON_LABELS.view}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <nav className="pagination" aria-label="Queue pagination">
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
    </section>
  );
}
