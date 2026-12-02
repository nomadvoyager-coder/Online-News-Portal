import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';

import App from '../src/App.jsx';
import { AuthProvider } from '../src/auth/AuthContext.jsx';
import { ToastProvider } from '../src/components/Toast.jsx';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderApp(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Error display: 400 field errors and network retry banner', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('UI-ERR (05-page-map.md §1): displays 400 field errors under the matching form inputs on RegisterPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/categories') {
        return jsonResponse({ items: [] });
      }
      if (path === '/api/auth/config') {
        return jsonResponse({ google_enabled: false });
      }
      if (path === '/api/auth/register') {
        return jsonResponse(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Please fix the highlighted fields.',
              fields: {
                username: 'Username must be 3 to 30 characters.',
                password: 'Password must be at least 8 characters.',
              },
            },
          },
          400,
        );
      }
      return jsonResponse({}, 200);
    });

    renderApp('/register');

    await waitFor(() => {
      expect(screen.getByTestId('register-username')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('register-username'), { target: { value: 'ab' } });
    fireEvent.change(screen.getByTestId('register-fullname'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByTestId('register-password'), { target: { value: 'short' } });
    fireEvent.change(screen.getByTestId('register-confirm'), { target: { value: 'short' } });
    fireEvent.click(screen.getByTestId('register-submit'));

    await waitFor(() => {
      expect(screen.getByText('Username must be 3 to 30 characters.')).toBeInTheDocument();
      expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();
    });

    const usernameInput = screen.getByTestId('register-username');
    const passwordInput = screen.getByTestId('register-password');
    expect(usernameInput).toHaveAttribute('aria-invalid', 'true');
    expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('error-banner')).toHaveTextContent(
      'Please fix the highlighted fields.',
    );
  });

  it('UI-ERR (05-page-map.md §5): displays network error banner with Try again button and retries on click', async () => {
    let failArticles = true;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path.startsWith('/api/articles')) {
        if (failArticles) {
          throw new TypeError('Failed to fetch');
        }
        if (path.includes('sort=trending')) {
          return jsonResponse({ items: [], total: 0, page: 1, limit: 5 });
        }
        return jsonResponse({
          items: [
            {
              article_id: 1,
              title: 'Recovered headline after retry',
              content: 'Full article content after network recovery.',
              category_id: 1,
              category_name: 'Nation',
              author_name: 'Asha Rao',
              published_at: '2026-12-02T08:00:00Z',
              like_count: 3,
              comment_count: 0,
              media_link: '/seed-images/seed-1.svg',
            },
          ],
          total: 1,
          page: 1,
          limit: 10,
        });
      }
      return jsonResponse({}, 200);
    });

    renderApp('/');

    await waitFor(() => {
      expect(screen.getByTestId('error-banner')).toHaveTextContent(
        "Can't reach the server. Check your connection and try again.",
      );
    });

    const retryBtn = screen.getByTestId('retry-button');
    expect(retryBtn).toHaveTextContent('Try again');

    failArticles = false;
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('Recovered headline after retry')).toBeInTheDocument();
    });
  });
});
