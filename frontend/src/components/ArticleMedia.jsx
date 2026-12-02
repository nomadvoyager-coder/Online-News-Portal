import { useEffect, useState } from 'react';
import { isImageMediaUrl, isSafeExternalUrl } from '../utils/format.js';
import { ExternalLinkIcon } from './Icons.jsx';

export function ArticleMedia({
  mediaLink,
  title,
  categoryName,
  aspect = '16/9',
  eager = false,
  showExternalLink = false,
  className = '',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [mediaLink]);

  const isImage = isImageMediaUrl(mediaLink) && !failed;
  const isExternal = !isImageMediaUrl(mediaLink) && isSafeExternalUrl(mediaLink);

  if (isImage) {
    return (
      <div className={`article-media article-media--${aspect === '3/2' ? '3-2' : '16-9'} ${className}`.trim()}>
        <img
          src={mediaLink.trim()}
          alt={title}
          loading={eager ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          className="article-media-img"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  if (showExternalLink && isExternal) {
    return (
      <div className={`article-media-external ${className}`.trim()}>
        <span className="article-media-external-label">External media</span>
        <a
          href={mediaLink.trim()}
          target="_blank"
          rel="noopener noreferrer"
          className="article-media-external-link"
        >
          <ExternalLinkIcon size={16} />
          <span>{mediaLink.trim()}</span>
        </a>
      </div>
    );
  }

  return (
    <div
      className={`article-media article-media--halftone article-media--${aspect === '3/2' ? '3-2' : '16-9'} ${className}`.trim()}
      aria-hidden="true"
    >
      {categoryName ? <span className="article-media-halftone-cat">{categoryName}</span> : null}
    </div>
  );
}
