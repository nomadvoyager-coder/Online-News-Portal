import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getPostLoginPath } from '../auth/RouteGuards.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { GoogleSignInSection } from '../components/GoogleSignInSection.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS } from '../labels.js';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithSession } = useAuth();
  const { showToast } = useToast();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const nextParam = searchParams.get('next');
  const loginHref = nextParam
    ? `/login?next=${encodeURIComponent(nextParam)}`
    : '/login';

  function redirectAfterAuth(userObj) {
    navigate(getPostLoginPath(userObj, nextParam), { replace: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;

    setBannerError('');
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirm_password: 'Passwords do not match.' });
      return;
    }

    setBusy(true);
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          username,
          full_name: fullName,
          password,
        },
        skipAuthRedirect: true,
      });
      loginWithSession(data.token, data.user);
      showToast(data.message, 'success');
      redirectAfterAuth(data.user);
    } catch (err) {
      if (err?.code === 'USERNAME_TAKEN') {
        setFieldErrors({
          username: err.message || 'That username is already taken.',
        });
      } else if (err?.fields) {
        setFieldErrors(err.fields);
        if (err.message) setBannerError(err.message);
      } else {
        setBannerError(err?.message || 'Could not create account.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-shell">
      <div className="desk-panel auth-card">
        <h1 className="page-heading">Create account</h1>
        <p className="auth-role-note">Accounts created here are Reader accounts.</p>

        <ErrorBanner message={bannerError} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="register-username" className="field-label">
              Username
            </label>
            <input
              id="register-username"
              type="text"
              className={`input${fieldErrors.username ? ' input-error' : ''}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              aria-describedby={
                fieldErrors.username
                  ? 'register-username-hint register-username-error'
                  : 'register-username-hint'
              }
              aria-invalid={Boolean(fieldErrors.username)}
              data-testid="register-username"
            />
            <span id="register-username-hint" className="field-hint">
              3 to 30 characters: letters, numbers, underscore
            </span>
            {fieldErrors.username ? (
              <div id="register-username-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.username}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="register-fullname" className="field-label">
              Full name
            </label>
            <input
              id="register-fullname"
              type="text"
              className={`input${fieldErrors.full_name ? ' input-error' : ''}`}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              aria-describedby={fieldErrors.full_name ? 'register-fullname-error' : undefined}
              aria-invalid={Boolean(fieldErrors.full_name)}
              data-testid="register-fullname"
            />
            {fieldErrors.full_name ? (
              <div id="register-fullname-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.full_name}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="register-password" className="field-label">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              className={`input${fieldErrors.password ? ' input-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              aria-describedby={
                fieldErrors.password
                  ? 'register-password-hint register-password-error'
                  : 'register-password-hint'
              }
              aria-invalid={Boolean(fieldErrors.password)}
              data-testid="register-password"
            />
            <span id="register-password-hint" className="field-hint">
              8 to 72 characters
            </span>
            {fieldErrors.password ? (
              <div id="register-password-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.password}</span>
              </div>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="register-confirm" className="field-label">
              Confirm password
            </label>
            <input
              id="register-confirm"
              type="password"
              className={`input${fieldErrors.confirm_password ? ' input-error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              aria-describedby={fieldErrors.confirm_password ? 'register-confirm-error' : undefined}
              aria-invalid={Boolean(fieldErrors.confirm_password)}
              data-testid="register-confirm"
            />
            {fieldErrors.confirm_password ? (
              <div id="register-confirm-error" className="field-error" role="alert">
                <span className="field-error-badge" aria-hidden="true">!</span>
                <span>{fieldErrors.confirm_password}</span>
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={busy}
            data-testid="register-submit"
          >
            {busy ? <span className="btn-spinner" aria-hidden="true" /> : null}
            {BUTTON_LABELS.register}
          </button>
        </form>

        <GoogleSignInSection
          onSuccess={redirectAfterAuth}
          onError={(msg) => setBannerError(msg)}
        />

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to={loginHref} className="inline-link">
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}
