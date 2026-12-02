import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { ERROR_MESSAGES } from '../labels.js';

export function getPostLoginPath(user, nextParam) {
  if (typeof nextParam === 'string' && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
    return nextParam;
  }
  if (user?.role === 'journalist') return '/journalist';
  if (user?.role === 'publisher') return '/publisher';
  return '/';
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section className="empty-state">
        <h1 className="empty-state-title">{ERROR_MESSAGES.forbidden}</h1>
        <p className="empty-state-text">
          Your account does not have permission to open this section.
        </p>
        <Link to="/" className="btn btn-secondary">
          Go to the front page
        </Link>
      </section>
    );
  }

  return children;
}

export function GuestOnly({ children }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  if (user) {
    return <Navigate to={getPostLoginPath(user, searchParams.get('next'))} replace />;
  }

  return children;
}
