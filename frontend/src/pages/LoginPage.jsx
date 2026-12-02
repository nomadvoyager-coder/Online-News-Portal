import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getPostLoginPath } from '../auth/RouteGuards.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { GoogleSignInSection } from '../components/GoogleSignInSection.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS } from '../labels.js';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithSession } = useAuth();
  const { showToast } = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const nextParam = searchParams.get('next');
  const registerHref = nextParam
    ? `/register?next=${encodeURIComponent(nextParam)}`
    : '/register';

  function redirectAfterAuth(userObj) {
    navigate(getPostLoginPath(userObj, nextParam), { replace: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;

    setBannerError('');
    setFieldErrors({});
    setBusy(true);

    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { username, password },
        skipAuthRedirect: true,
      });
      loginWithSession(data.token, data.user);
      showToast(data.message, 'success');
      redirectAfterAuth(data.user);
    } catch (err) {
      if (err?.code === 'INVALID_CREDENTIALS' || err?.status === 401) {
        setBannerError('Wrong username or password.');
      } else if (err?.fields) {
        setFieldErrors(err.fields);
        if (err.message) setBannerError(err.message);
      } else {
        setBannerError(err?.message || 'Could not log in.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-shell">
      <div className="desk-panel auth-card">
        <h1 className="page-heading">Log in</h1>

        <ErrorBanner message={bannerError} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="login-username" className="field-label">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              className={`input${fieldErrors.username ? ' input-error' : ''}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              aria-describedby={fieldErrors.username ? 'login-username-error' : undefined}
              aria-invalid={Boolean(fieldErrors.username)}
              data-testid="login-username"
            />
            {fieldErrors.username ? (
              <div id="login-username-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.username}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className={`input${fieldErrors.password ? ' input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              aria-invalid={Boolean(fieldErrors.password)}
              data-testid="login-password"
            />
            {fieldErrors.password ? (
              <div id="login-password-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.password}</span>
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={busy}
            data-testid="login-submit"
          >
            {busy ? <span className="btn-spinner" aria-hidden="true" /> : null}
            {BUTTON_LABELS.login}
          </button>
        </form>

        <GoogleSignInSection
          onSuccess={redirectAfterAuth}
          onError={(msg) => setBannerError(msg)}
        />

        <p className="auth-switch">
          New here?{' '}
          <Link to={registerHref} className="inline-link">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
