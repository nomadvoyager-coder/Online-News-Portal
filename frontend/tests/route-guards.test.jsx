import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';

import App from '../src/App.jsx';
import { TOKEN_KEY } from '../src/api.js';
import { AuthProvider } from '../src/auth/AuthContext.jsx';
import { ToastProvider } from '../src/components/Toast.jsx';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname + location.search}</div>;
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetchFor({ user = null, loginUser = null } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const path = String(url);

    if (path === '/api/auth/me') {
      if (user) return jsonResponse({ user });
      return jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }

    if (path === '/api/auth/config') {
      return jsonResponse({ google_enabled: false });
    }

    if (path === '/api/auth/login') {
      return jsonResponse({
        token: 'new-jwt-token',
        user: loginUser,
        message: 'Logged in.',
      });
    }

    if (path === '/api/categories') {
      return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
    }

    if (path.startsWith('/api/articles')) {
      return jsonResponse({ items: [], total: 0, page: 1, limit: 10 });
    }

    if (path.startsWith('/api/journalist/articles')) {
      return jsonResponse({ items: [], total: 0, page: 1, limit: 10 });
    }

    if (path.startsWith('/api/publisher/queue')) {
      return jsonResponse({ items: [], total: 0, page: 1, limit: 10 });
    }

    return jsonResponse({}, 200);
  });
}

function renderApp(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <AuthProvider>
          <App />
          <LocationProbe />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Route guards and post-login redirects', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('FR-1.3: redirects a Guest from a protected journalist route to /login?next=...', async () => {
    mockFetchFor({ user: null });
    renderApp('/journalist/new');

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/login?next=%2Fjournalist%2Fnew',
      );
    });
    expect(screen.getByTestId('login-username')).toBeInTheDocument();
  });

  it('FR-1.3: redirects a Guest from a protected publisher route to /login?next=...', async () => {
    mockFetchFor({ user: null });
    renderApp('/publisher');

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/login?next=%2Fpublisher',
      );
    });
    expect(screen.getByTestId('login-submit')).toBeInTheDocument();
  });

  it('FR-1.3: shows 403 access denied screen when a Reader opens /journalist', async () => {
    localStorage.setItem(TOKEN_KEY, 'reader-token');
    mockFetchFor({
      user: { user_id: 3, username: 'reader1', full_name: 'Reader One', role: 'reader' },
    });

    renderApp('/journalist');

    await waitFor(() => {
      expect(screen.getByText("You don't have access to this page.")).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Go to the front page' })).toHaveAttribute('href', '/');
  });

  it('FR-1.3: shows 403 access denied screen when a Journalist opens /publisher', async () => {
    localStorage.setItem(TOKEN_KEY, 'journalist-token');
    mockFetchFor({
      user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
    });

    renderApp('/publisher');

    await waitFor(() => {
      expect(screen.getByText("You don't have access to this page.")).toBeInTheDocument();
    });
  });

  it('FR-1.3: redirects to next param after login when present', async () => {
    mockFetchFor({
      user: null,
      loginUser: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
    });

    renderApp('/login?next=%2Fjournalist%2Fnew');

    await waitFor(() => {
      expect(screen.getByTestId('login-username')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('login-username'), { target: { value: 'journo1' } });
    fireEvent.change(screen.getByTestId('login-password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/journalist/new');
    });
  });

  it('FR-1.3: redirects Reader to /, Journalist to /journalist, and Publisher to /publisher when next is absent', async () => {
    // Reader -> /
    mockFetchFor({
      user: null,
      loginUser: { user_id: 3, username: 'reader1', full_name: 'Reader One', role: 'reader' },
    });
    renderApp('/login');

    await waitFor(() => expect(screen.getByTestId('login-username')).toBeInTheDocument());
    fireEvent.change(screen.getByTestId('login-username'), { target: { value: 'reader1' } });
    fireEvent.change(screen.getByTestId('login-password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/');
    });

    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();

    // Journalist -> /journalist
    mockFetchFor({
      user: null,
      loginUser: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
    });
    renderApp('/login');

    await waitFor(() => expect(screen.getByTestId('login-username')).toBeInTheDocument());
    fireEvent.change(screen.getByTestId('login-username'), { target: { value: 'journo1' } });
    fireEvent.change(screen.getByTestId('login-password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/journalist');
    });

    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();

    // Publisher -> /publisher
    mockFetchFor({
      user: null,
      loginUser: { user_id: 2, username: 'pub1', full_name: 'Pub One', role: 'publisher' },
    });
    renderApp('/login');

    await waitFor(() => expect(screen.getByTestId('login-username')).toBeInTheDocument());
    fireEvent.change(screen.getByTestId('login-username'), { target: { value: 'pub1' } });
    fireEvent.change(screen.getByTestId('login-password'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/publisher');
    });
  });

  it('FR-1.4: logs out a signed-in user by clearing onp_token and returning to /', async () => {
    mockFetchFor({
      user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
    });
    localStorage.setItem('onp_token', 'fake-jwt-token');
    renderApp('/journalist');

    await waitFor(() => expect(screen.getByTestId('user-menu')).toBeInTheDocument());
    fireEvent.click(screen.getByTestId('user-menu'));
    fireEvent.click(screen.getByTestId('logout-button'));

    await waitFor(() => {
      expect(localStorage.getItem('onp_token')).toBeNull();
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/');
      expect(screen.getByTestId('login-link')).toBeInTheDocument();
    });
  });

  it('FR-1.3: redirects already logged-in users away from /login (GuestOnly)', async () => {
    mockFetchFor({
      user: { user_id: 3, username: 'reader1', full_name: 'Reader One', role: 'reader' },
    });
    localStorage.setItem('onp_token', 'fake-jwt-token');
    renderApp('/login');

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/');
    });
  });

  it('S5: Journalist registration toggle shows org/affiliation fields, hides Google button, submits role journalist, and redirects to /journalist', async () => {
    let registerBody = null;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const path = String(url);
      if (path === '/api/categories') return jsonResponse({ items: [] });
      if (path === '/api/auth/config') {
        return jsonResponse({
          google_enabled: true,
          google_client_id: 'test-client-id.apps.googleusercontent.com',
        });
      }
      if (path === '/api/auth/register' && options.method === 'POST') {
        registerBody = JSON.parse(options.body);
        return jsonResponse(
          {
            token: 'journo-jwt',
            user: {
              user_id: 10,
              username: registerBody.username,
              full_name: registerBody.full_name,
              role: 'journalist',
            },
            message: 'Account created.',
          },
          201,
        );
      }
      if (path.startsWith('/api/journalist/articles')) {
        return jsonResponse({ items: [], total: 0, page: 1, limit: 10 });
      }
      return jsonResponse({}, 200);
    });

    renderApp('/register');

    await waitFor(() => {
      expect(screen.getByTestId('register-role-reader')).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByTestId('google-button')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('register-role-journalist'));

    expect(screen.getByTestId('register-role-journalist')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('register-organisation')).toBeInTheDocument();
    expect(screen.getByTestId('register-affiliation')).toBeInTheDocument();
    expect(screen.queryByTestId('google-button')).toBeNull();
    expect(
      screen.getByText('Your articles are reviewed by the Publisher before they appear.'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('register-username'), { target: { value: 'journo_new' } });
    fireEvent.change(screen.getByTestId('register-fullname'), { target: { value: 'Journo New' } });
    fireEvent.change(screen.getByTestId('register-organisation'), {
      target: { value: 'Daily Chronicle' },
    });
    fireEvent.change(screen.getByTestId('register-affiliation'), {
      target: { value: 'DC-2026' },
    });
    fireEvent.change(screen.getByTestId('register-password'), { target: { value: 'password123' } });
    fireEvent.change(screen.getByTestId('register-confirm'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByTestId('register-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/journalist');
    });

    expect(registerBody).toEqual({
      username: 'journo_new',
      full_name: 'Journo New',
      password: 'password123',
      role: 'journalist',
      organisation_name: 'Daily Chronicle',
      affiliation_id: 'DC-2026',
    });
  });
});
