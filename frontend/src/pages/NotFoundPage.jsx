import { Link } from 'react-router-dom';
import { ERROR_MESSAGES } from '../labels.js';

export function NotFoundPage() {
  return (
    <section className="empty-state">
      <h1 className="empty-state-title">{ERROR_MESSAGES.notFound}</h1>
      <p className="empty-state-text">
        The address may be incorrect or the article is no longer available.
      </p>
      <Link to="/" className="btn btn-secondary">
        Go to the front page
      </Link>
    </section>
  );
}
