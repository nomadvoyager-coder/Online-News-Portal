import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ArticleCard } from '../components/ArticleCard.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { Skeleton } from '../components/Skeleton.jsx';

const PAGE_LIMIT = 10;

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get('q') || '').trim();
  const categoryId = searchParams.get('category_id') || '';
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [inputValue, setInputValue] = useState(q);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, limit: PAGE_LIMIT });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setInputValue(q);
  }, [q]);

  const queryTooShort = q.length < 2;
  const queryTooLong = q.length > 100;
  const validationMessage = queryTooShort
    ? 'Enter at least 2 characters.'
    : queryTooLong
      ? 'Search query can be up to 100 characters.'
      : '';

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (validationMessage) {
      setLoading(false);
      setError('');
      setResult({ items: [], total: 0, page: 1, limit: PAGE_LIMIT });
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      q,
      page: String(page),
      limit: String(PAGE_LIMIT),
    });
    if (categoryId) {
      params.set('category_id', categoryId);
    }

    apiFetch(`/api/articles?${params.toString()}`, { skipAuthRedirect: true })
      .then((data) => {
        if (!active) return;
        setResult({
          items: Array.isArray(data?.items) ? data.items : [],
          total: Number(data?.total) || 0,
          page: Number(data?.page) || page,
          limit: Number(data?.limit) || PAGE_LIMIT,
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Could not search articles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, categoryId, page, validationMessage, reloadKey]);

  function handleSubmit(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    next.set('q', inputValue.trim());
    if (categoryId) next.set('category_id', categoryId);
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    const next = new URLSearchParams(searchParams);
    if (nextPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(nextPage));
    }
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

  return (
    <div className="search-page">
      <h1 className="page-heading">
        {validationMessage
          ? 'Search articles'
          : `${result.total} ${result.total === 1 ? 'result' : 'results'} for “${q}”`}
      </h1>

      <form className="search-page-form" onSubmit={handleSubmit} role="search">
        <label htmlFor="search-page-input" className="sr-only">
          Search articles
        </label>
        <input
          id="search-page-input"
          type="search"
          className="input search-page-input"
          placeholder="Search headlines, content, or tags…"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      {validationMessage ? (
        <p className="search-validation-note" role="status">
          {validationMessage}
        </p>
      ) : null}

      {!validationMessage && error ? <ErrorBanner message={error} onRetry={retry} /> : null}

      {!validationMessage && loading ? (
        <div className="article-grid">
          <Skeleton variant="box" />
          <Skeleton variant="box" />
          <Skeleton variant="box" />
        </div>
      ) : null}

      {!validationMessage && !loading && !error && result.items.length === 0 ? (
        <section className="empty-state">
          <h2 className="empty-state-title">No articles match “{q}”.</h2>
          <p className="empty-state-text">
            No articles match “{q}”. Try fewer or different words.
          </p>
          <Link to="/" className="btn btn-secondary">
            Go to the front page
          </Link>
        </section>
      ) : null}

      {!validationMessage && !loading && !error && result.items.length > 0 ? (
        <>
          <div className="article-grid">
            {result.items.map((article) => (
              <ArticleCard key={article.article_id} article={article} />
            ))}
          </div>

          {totalPages > 1 || page > 1 ? (
            <nav className="pagination" aria-label="Search result pages">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
                data-testid="page-prev"
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
                data-testid="page-next"
              >
                Next
              </button>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
