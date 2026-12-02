import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { ERROR_MESSAGES } from '../labels.js';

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

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
}
