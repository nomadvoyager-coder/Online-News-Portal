import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useToast } from './Toast.jsx';
import { BUTTON_LABELS } from '../labels.js';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function loadGsiScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('GSI load failed')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('GSI load failed'));
    document.head.appendChild(script);
  });
}

export function GoogleSignInSection({ onSuccess, onError }) {
  const { loginWithSession } = useAuth();
  const { showToast } = useToast();

  const [config, setConfig] = useState(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const buttonContainerRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  useEffect(() => {
    let active = true;
    apiFetch('/api/auth/config', { skipAuthRedirect: true })
      .then((data) => {
        if (!active) return;
        if (data?.google_enabled && data?.google_client_id) {
          setConfig(data);
        }
      })
      .catch(() => {
        // Per spec: if config call fails, show no Google button
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!config?.google_client_id) return undefined;
    let active = true;

    async function handleCredentialResponse(response) {
      if (!response?.credential) {
        onErrorRef.current("Google sign-in didn't work. Try again or use your username and password.");
        return;
      }
      setBusy(true);
      onErrorRef.current('');
      try {
        const data = await apiFetch('/api/auth/google', {
          method: 'POST',
          body: { credential: response.credential },
          skipAuthRedirect: true,
        });
        loginWithSession(data.token, data.user);
        showToast(data.message, 'success');
        onSuccessRef.current(data.user);
      } catch (err) {
        if (err?.code === 'INVALID_GOOGLE_TOKEN' || err?.status === 401) {
          onErrorRef.current("Google sign-in didn't work. Try again or use your username and password.");
        } else if (err?.status === 503) {
          onErrorRef.current("Google sign-in isn't available right now. Use your username and password.");
        } else {
          onErrorRef.current(err?.message || "Google sign-in didn't work. Try again or use your username and password.");
        }
      } finally {
        if (active) setBusy(false);
      }
    }

    loadGsiScript()
      .then(() => {
        if (!active || !window.google?.accounts?.id || !buttonContainerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: config.google_client_id,
          callback: handleCredentialResponse,
        });
        buttonContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          width: 320,
        });
        setGsiReady(true);
      })
      .catch(() => {
        if (active) setGsiReady(false);
      });

    return () => {
      active = false;
    };
  }, [config, loginWithSession, showToast]);

  if (!config?.google_enabled || !config?.google_client_id) {
    return null;
  }

  return (
    <div className="auth-google-section">
      <div className="auth-divider" aria-hidden="true">
        <span>or</span>
      </div>
      <div className="auth-google-wrap" data-testid="google-button">
        <div ref={buttonContainerRef} className="auth-google-gsi" />
        {!gsiReady ? (
          <button
            type="button"
            className="btn btn-secondary auth-google-fallback"
            disabled={busy}
            onClick={() => {
              if (window.google?.accounts?.id) {
                window.google.accounts.id.prompt();
              } else {
                onError("Google sign-in isn't available right now. Use your username and password.");
              }
            }}
          >
            {busy ? <span className="btn-spinner" aria-hidden="true" /> : null}
            {BUTTON_LABELS.google}
          </button>
        ) : null}
      </div>
      <p className="auth-google-note">Google sign-in is for readers.</p>
    </div>
  );
}
