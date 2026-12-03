import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getPostLoginPath } from '../auth/RouteGuards.jsx';
import { ErrorBanner } from '../components/ErrorBanner.jsx';
import { GoogleSignInSection } from '../components/GoogleSignInSection.jsx';
import { useToast } from '../components/Toast.jsx';
import { BUTTON_LABELS, ROLE_LABELS } from '../labels.js';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithSession } = useAuth();
  const { showToast } = useToast();

  const [role, setRole] = useState('reader');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [affiliationId, setAffiliationId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const isJournalist = role === 'journalist';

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
      const payload = {
        username,
        full_name: fullName,
        password,
        role,
      };
      if (isJournalist) {
        payload.organisation_name = organisationName;
        payload.affiliation_id = affiliationId;
      }
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: payload,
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

        <div
          className="auth-role-group"
          role="radiogroup"
          aria-label="Account type"
        >
          <button
            type="button"
            role="radio"
            aria-checked={role === 'reader'}
            className={`auth-role-option${role === 'reader' ? ' is-selected' : ''}`}
            onClick={() => setRole('reader')}
            data-testid="register-role-reader"
          >
            {ROLE_LABELS.reader}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={role === 'journalist'}
            className={`auth-role-option${role === 'journalist' ? ' is-selected' : ''}`}
            onClick={() => setRole('journalist')}
            data-testid="register-role-journalist"
          >
            {ROLE_LABELS.journalist}
          </button>
        </div>

        <p className="auth-role-note">
          {isJournalist
            ? 'Your articles are reviewed by the Publisher before they appear.'
            : 'Accounts created here are Reader accounts.'}
        </p>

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

          {isJournalist ? (
            <>
              <div className="field">
                <label htmlFor="register-organisation" className="field-label">
                  Organisation name
                </label>
                <input
                  id="register-organisation"
                  type="text"
                  className={`input${fieldErrors.organisation_name ? ' input-error' : ''}`}
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  maxLength={150}
                  aria-describedby={
                    fieldErrors.organisation_name
                      ? 'register-organisation-hint register-organisation-error'
                      : 'register-organisation-hint'
                  }
                  aria-invalid={Boolean(fieldErrors.organisation_name)}
                  data-testid="register-organisation"
                />
                <span id="register-organisation-hint" className="field-hint">
                  2 to 150 characters
                </span>
                {fieldErrors.organisation_name ? (
                  <div id="register-organisation-error" className="field-error" role="alert">
                    <span className="field-error-badge" aria-hidden="true">!</span>
                    <span>{fieldErrors.organisation_name}</span>
                  </div>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="register-affiliation" className="field-label">
                  Affiliation ID
                </label>
                <input
                  id="register-affiliation"
                  type="text"
                  className={`input${fieldErrors.affiliation_id ? ' input-error' : ''}`}
                  value={affiliationId}
                  onChange={(e) => setAffiliationId(e.target.value)}
                  maxLength={50}
                  aria-describedby={
                    fieldErrors.affiliation_id
                      ? 'register-affiliation-hint register-affiliation-error'
                      : 'register-affiliation-hint'
                  }
                  aria-invalid={Boolean(fieldErrors.affiliation_id)}
                  data-testid="register-affiliation"
                />
                <span id="register-affiliation-hint" className="field-hint">
                  2 to 50 characters: letters, numbers, spaces, . / _ -
                </span>
                {fieldErrors.affiliation_id ? (
                  <div id="register-affiliation-error" className="field-error" role="alert">
                    <span className="field-error-badge" aria-hidden="true">!</span>
                    <span>{fieldErrors.affiliation_id}</span>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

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

        {!isJournalist ? (
          <GoogleSignInSection
            onSuccess={redirectAfterAuth}
            onError={(msg) => setBannerError(msg)}
          />
        ) : null}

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
