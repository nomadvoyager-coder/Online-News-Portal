import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { ArticleCard } from '../components/ArticleCard.jsx';
import { ArticleMedia } from '../components/ArticleMedia.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { HeartIcon } from '../components/Icons.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { formatDateTime, isWithin24Hours } from '../utils/format.js';

const PAGE_LIMIT = 10;

export function FrontPage() {
  const { categories = [] } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();

  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const categoryId = searchParams.get('category_id') || '';

  const [feed, setFeed] = useState({ items: [], total: 0, page: 1, limit: PAGE_LIMIT });
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const activeCategory = categories.find((c) => String(c.category_id) === String(categoryId));
  const sectionTitle = activeCategory ? activeCategory.name : 'Top articles';

  const loadData = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const feedParams = new URLSearchParams({
      sort: 'latest',
      limit: String(PAGE_LIMIT),
      page: String(page),
    });
    if (categoryId) {
      feedParams.set('category_id', categoryId);
    }

    Promise.all([
      apiFetch(`/api/articles?${feedParams.toString()}`, { skipAuthRedirect: true }),
      apiFetch('/api/articles?sort=trending&limit=5', { skipAuthRedirect: true }),
    ])
      .then(([feedData, trendingData]) => {
        if (!active) return;
        setFeed({
          items: Array.isArray(feedData?.items) ? feedData.items : [],
          total: Number(feedData?.total) || 0,
          page: Number(feedData?.page) || page,
          limit: Number(feedData?.limit) || PAGE_LIMIT,
        });
        setTrending(Array.isArray(trendingData?.items) ? trendingData.items : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Could not load articles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, categoryId, reloadKey]);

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

  const totalPages = Math.max(1, Math.ceil(feed.total / feed.limit));
  const showHero = page === 1 && feed.items.length > 0;
  const lead = showHero ? feed.items[0] : null;
  const sideItems = showHero ? feed.items.slice(1, 4) : [];
  const gridItems = showHero ? feed.items.slice(4) : feed.items;
  const leadIsRecent = lead ? isWithin24Hours(lead.published_at) : false;

  if (loading) {
    return (
      <div className="front-page">
        <section className="hero-panel" aria-label="Loading top articles">
          <Skeleton variant="title" width="220px" />
          <div className="hero-grid">
            <div className="hero-lead">
              <Skeleton variant="box" />
              <Skeleton variant="title" />
              <Skeleton variant="line" width="90%" />
              <Skeleton variant="line" width="45%" />
            </div>
            <div className="hero-side">
              <Skeleton variant="title" width="85%" />
              <Skeleton variant="line" />
              <Skeleton variant="line" width="60%" />
              <Skeleton variant="title" width="80%" />
              <Skeleton variant="line" />
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="front-page">
        <h1 className="page-heading">{sectionTitle}</h1>
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    );
  }

  if (feed.items.length === 0) {
    return (
      <div className="front-page">
        <h1 className="page-heading">{sectionTitle}</h1>
        <section className="empty-state">
          <h2 className="empty-state-title">
            {categoryId ? 'No articles in this category yet.' : 'No articles yet.'}
          </h2>
          <p className="empty-state-text">
            {categoryId
              ? 'Check back soon or browse the rest of the front page.'
              : 'Published stories will appear here as soon as they go live.'}
          </p>
          {categoryId ? (
            <Link to="/" className="btn btn-secondary">
              View all articles
            </Link>
          ) : null}
        </section>
      </div>
    );
  }

  return (
    <div className="front-page">
      {showHero && lead ? (
        <section className="hero-panel" data-testid="hero" aria-labelledby="hero-heading">
          <h1 id="hero-heading" className="hero-section-title">
            {sectionTitle}
          </h1>

          <div className={`hero-grid${sideItems.length === 0 ? ' hero-grid--single' : ''}`}>
            <article className="hero-lead" data-testid="hero-lead">
              <Link to={`/article/${lead.article_id}`} className="hero-lead-media-link">
                <ArticleMedia
                  mediaLink={lead.media_link}
                  title={lead.title}
                  categoryName={lead.category?.name || ''}
                  aspect="16/9"
                  eager
                />
              </Link>
              <h2 className="hero-lead-title">
                <Link to={`/article/${lead.article_id}`} className="headline-link">
                  {lead.title}
                </Link>
              </h2>
              {lead.excerpt ? <p className="hero-lead-deck">{lead.excerpt}</p> : null}
              <div className="article-byline">
                <span>By {lead.author?.full_name || 'Staff'}</span>
                <span className="meta-sep" aria-hidden="true" />
                <time dateTime={lead.published_at || undefined}>
                  {formatDateTime(lead.published_at)}
                </time>
              </div>
            </article>

            {sideItems.length > 0 ? (
              <div className="hero-side">
                {sideItems.map((item, idx) => (
                  <article
                    key={item.article_id}
                    className="hero-side-item"
                    data-testid="hero-side-item"
                  >
                    {idx === 0 && leadIsRecent ? (
                      <div className="latest-badge">
                        <span className="latest-dot" aria-hidden="true" />
                        <span>Latest</span>
                      </div>
                    ) : null}
                    <h3 className="hero-side-title">
                      <Link to={`/article/${item.article_id}`} className="headline-link">
                        {item.title}
                      </Link>
                    </h3>
                    {item.excerpt ? <p className="hero-side-excerpt">{item.excerpt}</p> : null}
                    <div className="article-byline">
                      <span>{item.author?.full_name || 'Staff'}</span>
                      <span className="meta-sep" aria-hidden="true" />
                      <time dateTime={item.published_at || undefined}>
                        {formatDateTime(item.published_at)}
                      </time>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <h1 className="page-heading">{sectionTitle}</h1>
      )}

      <div className="front-body">
        <div className="front-feed-col">
          {gridItems.length > 0 ? (
            <div className="article-grid">
              {gridItems.map((article) => (
                <ArticleCard key={article.article_id} article={article} />
              ))}
            </div>
          ) : null}

          {totalPages > 1 || page > 1 ? (
            <nav className="pagination" aria-label="Article pages">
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
        </div>

        {trending.length > 0 ? (
          <aside className="trending-col" aria-labelledby="trending-heading">
            <h2 id="trending-heading" className="trending-heading">
              Trending
            </h2>
            <ol className="trending-list">
              {trending.map((item, idx) => (
                <li
                  key={item.article_id}
                  className="trending-item"
                  data-testid="trending-item"
                >
                  <span className="trending-rank" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <div className="trending-item-body">
                    <h3 className="trending-item-title">
                      <Link to={`/article/${item.article_id}`} className="headline-link">
                        {item.title}
                      </Link>
                    </h3>
                    <div className="trending-item-likes">
                      <HeartIcon size={13} />
                      <span>{item.like_count ?? 0}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
