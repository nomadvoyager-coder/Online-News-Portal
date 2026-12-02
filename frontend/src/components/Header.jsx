import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { BUTTON_LABELS, ROLE_LABELS, TAGLINE } from '../labels.js';
import { ChevronDownIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from './Icons.jsx';

function formatHeaderDates(now) {
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(now);
  const full = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const short = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(now);
  return {
    full: `${weekday} ${full}`,
    short,
  };
}

export function Header({ categories, drawerOpen, onOpenDrawer, menuButtonRef }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');

  const userMenuRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchToggleRef = useRef(null);

  const activeCategoryId = location.pathname === '/' ? searchParams.get('category_id') : null;
  const dates = formatHeaderDates(new Date());

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleOutsideClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      searchToggleRef.current?.focus();
    }
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/');
  }

  const dashboardPath =
    user?.role === 'journalist' ? '/journalist' : user?.role === 'publisher' ? '/publisher' : null;

  return (
    <header>
      <div className="masthead-band">
        <div className="masthead-date">
          <span className="utility-date-full">{dates.full}</span>
          <span className="utility-date-short">{dates.short}</span>
          <span className="masthead-edition">Daily Edition</span>
        </div>

        <div className="masthead">
          <Link
            to="/"
            className="masthead-link"
            aria-label="N.E.W.S, North East West South, front page"
          >
            <p className="masthead-wordmark" aria-hidden="true" data-testid="site-masthead">
              N<span className="masthead-dot">.</span>E<span className="masthead-dot">.</span>W
              <span className="masthead-dot">.</span>S
            </p>
          </Link>
          <p className="masthead-tagline" aria-hidden="true">
            {TAGLINE}
          </p>
        </div>

        <div className="utility-actions">
          {!user ? (
            <>
              <Link to="/login" className="utility-login-link" data-testid="login-link">
                <UserIcon size={15} />
                <span>{BUTTON_LABELS.login}</span>
              </Link>
              <Link
                to="/register"
                className="btn btn-accent utility-register-btn"
                data-testid="register-link"
              >
                {BUTTON_LABELS.registerShort}
              </Link>
            </>
          ) : (
            <div className="user-menu" ref={userMenuRef}>
              <button
                type="button"
                className="user-menu-trigger"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                data-testid="user-menu"
              >
                <span>{user.full_name}</span>
                <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
                <ChevronDownIcon />
              </button>

              {menuOpen ? (
                <div className="user-menu-dropdown" role="menu">
                  {dashboardPath ? (
                    <Link
                      to={dashboardPath}
                      className="user-menu-item"
                      role="menuitem"
                      data-testid="dashboard-link"
                    >
                      Dashboard
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    className="user-menu-item"
                    role="menuitem"
                    onClick={handleLogout}
                    data-testid="logout-button"
                  >
                    {BUTTON_LABELS.logout}
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="masthead-double-rule" aria-hidden="true" />

      <nav className="site-nav" aria-label="Categories">
        <div className="site-nav-inner">
          <button
            ref={menuButtonRef}
            type="button"
            className="btn-icon"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={onOpenDrawer}
            data-testid="nav-menu-toggle"
          >
            <MenuIcon />
          </button>

          <button
            ref={searchToggleRef}
            type="button"
            className="btn-icon"
            aria-label={searchOpen ? 'Close search' : 'Search articles'}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((prev) => !prev)}
            data-testid="nav-search-toggle"
          >
            {searchOpen ? <CloseIcon size={18} /> : <SearchIcon />}
          </button>

          {searchOpen ? (
            <form className="nav-search-form" onSubmit={handleSearchSubmit} role="search">
              <label htmlFor="nav-search-field" className="sr-only">
                Search articles
              </label>
              <input
                ref={searchInputRef}
                id="nav-search-field"
                type="search"
                className="input nav-search-input"
                placeholder="Search articles…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                data-testid="search-input"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Search
              </button>
            </form>
          ) : (
            <div className="nav-categories">
              {categories.map((cat) => {
                const isActive = activeCategoryId === String(cat.category_id);
                return (
                  <Link
                    key={cat.category_id}
                    to={`/?category_id=${cat.category_id}`}
                    className={`nav-category-link${isActive ? ' is-active' : ''}`}
                    data-testid={`nav-category-${cat.category_id}`}
                  >
                    {cat.name}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
