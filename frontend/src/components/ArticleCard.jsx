import { Link } from 'react-router-dom';
import { formatDateTime } from '../utils/format.js';
import { ArticleMedia } from './ArticleMedia.jsx';
import { HeartIcon } from './Icons.jsx';

export function ArticleCard({ article }) {
  const articleUrl = `/article/${article.article_id}`;
  const categoryName = article.category?.name || '';

  return (
    <article className="article-card" data-testid="article-card">
      <Link to={articleUrl} className="article-card-media-link" tabIndex={-1} aria-hidden="true">
        <ArticleMedia
          mediaLink={article.media_link}
          title={article.title}
          categoryName={categoryName}
          aspect="3/2"
        />
      </Link>

      {categoryName ? <div className="article-card-category">{categoryName}</div> : null}

      <h3 className="article-card-title">
        <Link to={articleUrl} className="article-card-title-link">
          {article.title}
        </Link>
      </h3>

      {article.excerpt ? <p className="article-card-excerpt">{article.excerpt}</p> : null}

      <div className="article-card-meta">
        <span>{article.author?.full_name || 'Staff'}</span>
        <span className="meta-sep" aria-hidden="true" />
        <time dateTime={article.published_at || undefined}>
          {formatDateTime(article.published_at)}
        </time>
        <span className="article-card-likes" aria-label={`${article.like_count ?? 0} likes`}>
          <HeartIcon size={14} />
          <span>{article.like_count ?? 0}</span>
        </span>
      </div>
    </article>
  );
}
