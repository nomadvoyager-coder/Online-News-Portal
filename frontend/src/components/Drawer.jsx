import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { BUTTON_LABELS, PRODUCT_NAME, ROLE_LABELS } from '../labels.js';
import { CloseIcon } from './Icons.jsx';

export function Drawer({ open, onClose, categories, returnFocusRef }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const panelRef = useRef(null);
  const closeBtnRef = useRef(null);

  const activeCategoryId = location.pathname === '/' ? searchParams.get('category_id') : null;
  const dashboardPath =
    user?.role === 'journalist' ? '/journalist' : user?.role === 'publisher' ? '/publisher' : null;

  useEffect(() => {
    if (!open) return undefined;

    closeBtnRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])',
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
      returnFocusRef?.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  function handleLogout() {
    onClose();
    logout();
    navigate('/');
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        data-testid="drawer"
      >
        <div className="drawer-header">
          <span className="drawer-brand">{PRODUCT_NAME}</span>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn-icon"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <ul className="drawer-section-list">
          <li>
            <Link
              to="/"
              className={`drawer-link${location.pathname === '/' && !activeCategoryId ? ' is-active' : ''}`}
              onClick={onClose}
            >
              Front page
            </Link>
          </li>
          {categories.map((cat) => {
            const isActive = activeCategoryId === String(cat.category_id);
            return (
              <li key={cat.category_id}>
                <Link
                  to={`/?category_id=${cat.category_id}`}
                  className={`drawer-link${isActive ? ' is-active' : ''}`}
                  onClick={onClose}
                >
                  {cat.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="drawer-account">
          {!user ? (
            <>
              <Link to="/login" className="btn btn-secondary" onClick={onClose}>
                {BUTTON_LABELS.login}
              </Link>
              <Link to="/register" className="btn btn-accent" onClick={onClose}>
                {BUTTON_LABELS.register}
              </Link>
            </>
          ) : (
            <>
              <div>
                <strong>{user.full_name}</strong>{' '}
                <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
              </div>
              {dashboardPath ? (
                <Link to={dashboardPath} className="btn btn-primary" onClick={onClose}>
                  Dashboard
                </Link>
              ) : null}
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                {BUTTON_LABELS.logout}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
