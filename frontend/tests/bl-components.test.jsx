import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import '@testing-library/jest-dom/vitest';

import App from '../src/App.jsx';
import { TOKEN_KEY } from '../src/api.js';
import { AuthProvider } from '../src/auth/AuthContext.jsx';
import { ArticleMedia } from '../src/components/ArticleMedia.jsx';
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

describe('Baseline frontend component and integration cases', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // BL-063 (S2 Search)
  it('BL-063: search with < 2 characters shows validation message and makes zero /api/articles calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      return jsonResponse({}, 200);
    });

    renderApp('/search?q=a');

    await waitFor(() => {
      expect(screen.getByText('Enter at least 2 characters.')).toBeInTheDocument();
    });

    // Also test submitting a < 2 char query via the search form
    const input = screen.getByPlaceholderText('Search headlines, content, or tags…');
    fireEvent.change(input, { target: { value: 'x' } });
    fireEvent.submit(input.closest('form'));

    await waitFor(() => {
      expect(screen.getByText('Enter at least 2 characters.')).toBeInTheDocument();
    });

    const articleCalls = fetchSpy.mock.calls.filter(([url]) =>
      String(url).startsWith('/api/articles'),
    );
    expect(articleCalls).toHaveLength(0);
  });

  // BL-067 (S3 Media AM-15)
  describe('BL-067: ArticleMedia rendering, fallback, and safe external link', () => {
    it('renders image URL with loading="lazy", referrerPolicy="no-referrer", and alt={title}, then falls back to halftone on error', () => {
      const { container } = render(
        <ArticleMedia
          mediaLink="https://example.com/photo.jpg?w=400"
          title="Harbor Sunrise"
          categoryName="Nation"
        />,
      );

      const img = screen.getByRole('img', { name: 'Harbor Sunrise' });
      expect(img).toHaveAttribute('src', 'https://example.com/photo.jpg?w=400');
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
      expect(img).toHaveAttribute('alt', 'Harbor Sunrise');
      expect(container.querySelector('iframe')).toBeNull();

      fireEvent.error(img);

      expect(screen.queryByRole('img')).toBeNull();
      const halftone = container.querySelector('.article-media--halftone');
      expect(halftone).toBeInTheDocument();
      expect(halftone).toHaveTextContent('Nation');
    });

    it('renders non-image URL as external link with target="_blank" and rel="noopener noreferrer", never an iframe', () => {
      const { container } = render(
        <ArticleMedia
          mediaLink="https://example.com/report"
          title="Annual Report"
          categoryName="Economy"
          showExternalLink
        />,
      );

      const link = screen.getByRole('link', { name: 'https://example.com/report' });
      expect(link).toHaveAttribute('href', 'https://example.com/report');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(container.querySelector('iframe')).toBeNull();
    });
  });

  // BL-068 (S4/S5 Auth)
  describe('BL-068: Register password mismatch and Google sign-in config', () => {
    it('RegisterPage shows client error on mismatched passwords and makes no POST /api/auth/register call', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/categories') return jsonResponse({ items: [] });
        if (path === '/api/auth/config') return jsonResponse({ google_enabled: false });
        return jsonResponse({}, 200);
      });

      renderApp('/register');

      await waitFor(() => {
        expect(screen.getByTestId('register-username')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByTestId('register-username'), { target: { value: 'reader_one' } });
      fireEvent.change(screen.getByTestId('register-fullname'), { target: { value: 'Reader One' } });
      fireEvent.change(screen.getByTestId('register-password'), { target: { value: 'password123' } });
      fireEvent.change(screen.getByTestId('register-confirm'), { target: { value: 'different123' } });
      fireEvent.click(screen.getByTestId('register-submit'));

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
      });

      const registerCalls = fetchSpy.mock.calls.filter(([url]) =>
        String(url).includes('/api/auth/register'),
      );
      expect(registerCalls).toHaveLength(0);
    });

    it('LoginPage hides google-button when google_enabled is false', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/categories') return jsonResponse({ items: [] });
        if (path === '/api/auth/config') return jsonResponse({ google_enabled: false });
        return jsonResponse({}, 200);
      });

      renderApp('/login');

      await waitFor(() => {
        expect(screen.getByTestId('login-username')).toBeInTheDocument();
      });

      expect(screen.queryByTestId('google-button')).toBeNull();
    });

    it('LoginPage renders google-button container when google_enabled is true', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/categories') return jsonResponse({ items: [] });
        if (path === '/api/auth/config') {
          return jsonResponse({
            google_enabled: true,
            google_client_id: 'test-client-id.apps.googleusercontent.com',
          });
        }
        return jsonResponse({}, 200);
      });

      renderApp('/login');

      await waitFor(() => {
        expect(screen.getByTestId('google-button')).toBeInTheDocument();
      });
    });
  });

  // BL-070 (S7/S9 Safe Submit Failure)
  it('BL-070: when J1 create succeeds (id 99) and J5 submit fails, navigates to /journalist/articles/99/edit with error banner and preserves draft', async () => {
    localStorage.setItem(TOKEN_KEY, 'journo-token');
    let createCount = 0;

    const savedArticle = {
      article_id: 99,
      title: 'Draft Headline That Must Survive',
      content: 'This is a sufficiently long article body that exceeds fifty characters for validation.',
      category_id: 1,
      tags: ['local'],
      media_link: null,
      status: 'draft',
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const path = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (path === '/api/auth/me') {
        return jsonResponse({
          user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
        });
      }
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path === '/api/journalist/articles' && method === 'POST') {
        createCount += 1;
        return jsonResponse({ article: savedArticle, message: 'Draft saved' }, 201);
      }
      if (path === '/api/journalist/articles/99/submit' && method === 'POST') {
        return jsonResponse(
          { error: { code: 'INTERNAL_ERROR', message: 'Submission failed on server.' } },
          500,
        );
      }
      if (path === '/api/journalist/articles/99' && method === 'GET') {
        return jsonResponse(savedArticle);
      }
      return jsonResponse({}, 200);
    });

    renderApp('/journalist/new');

    await waitFor(() => {
      expect(screen.getByTestId('field-title')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('field-title'), {
      target: { value: savedArticle.title },
    });
    fireEvent.change(screen.getByTestId('field-content'), {
      target: { value: savedArticle.content },
    });
    fireEvent.click(screen.getByTestId('submit-review'));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/journalist/articles/99/edit');
    });

    await waitFor(() => {
      expect(screen.getByTestId('error-banner')).toHaveTextContent('Submission failed on server.');
    });

    expect(screen.getByTestId('field-title')).toHaveValue(savedArticle.title);
    expect(screen.getByTestId('field-content')).toHaveValue(savedArticle.content);
    expect(createCount).toBe(1);
  });

  // BL-073 (Global Error & Double-Submit)
  describe('BL-073: 401 session expiry, 500 error message, and double-submit prevention', () => {
    it('401 on protected call clears onp_token, redirects to /login, and shows session-ended message', async () => {
      localStorage.setItem(TOKEN_KEY, 'expired-token');

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/auth/me') {
          return jsonResponse({
            user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
          });
        }
        if (path === '/api/categories') {
          return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
        }
        if (path.startsWith('/api/journalist/articles')) {
          return jsonResponse(
            { error: { code: 'UNAUTHORIZED', message: 'Token expired' } },
            401,
          );
        }
        if (path === '/api/auth/config') {
          return jsonResponse({ google_enabled: false });
        }
        return jsonResponse({}, 200);
      });

      renderApp('/journalist');

      await waitFor(() => {
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/login');
      });

      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(
        screen.getByText('Your session ended. Log in again to continue.'),
      ).toBeInTheDocument();
    });

    it('500 error displays standard server error message', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/categories') {
          return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
        }
        if (path.startsWith('/api/articles')) {
          return jsonResponse({}, 500);
        }
        return jsonResponse({}, 200);
      });

      renderApp('/');

      await waitFor(() => {
        expect(screen.getByTestId('error-banner')).toHaveTextContent(
          'Something went wrong on our side. Try again in a moment.',
        );
      });
    });

    it('disables login-submit while POST /api/auth/login is pending to prevent double-submit', async () => {
      let resolveLogin;
      let loginCallCount = 0;

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const path = String(url);
        if (path === '/api/categories') return jsonResponse({ items: [] });
        if (path === '/api/auth/config') return jsonResponse({ google_enabled: false });
        if (path === '/api/auth/login') {
          loginCallCount += 1;
          return new Promise((resolve) => {
            resolveLogin = resolve;
          });
        }
        return jsonResponse({}, 200);
      });

      renderApp('/login');

      await waitFor(() => {
        expect(screen.getByTestId('login-username')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByTestId('login-username'), { target: { value: 'reader1' } });
      fireEvent.change(screen.getByTestId('login-password'), { target: { value: 'password123' } });

      const submitBtn = screen.getByTestId('login-submit');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(submitBtn).toBeDisabled();
      });

      fireEvent.click(submitBtn);
      expect(loginCallCount).toBe(1);

      resolveLogin(
        jsonResponse({
          token: 'jwt-123',
          user: { user_id: 3, username: 'reader1', full_name: 'Reader One', role: 'reader' },
          message: 'Welcome back!',
        }),
      );

      await waitFor(() => {
        expect(screen.getByTestId('location-probe')).toHaveTextContent('/');
      });
    });
  });

  // BL-079 (NFR-4 XSS Text Safety)
  it('BL-079: renders XSS payloads in article title, content, and comment as plain text with no injected <script> or <img>', async () => {
    const xssPayload = "<script>alert('xss')</script><img src=x onerror=alert(1)>";

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path === '/api/articles/55') {
        return jsonResponse({
          article_id: 55,
          title: `Headline ${xssPayload}`,
          content: `Body paragraph ${xssPayload}`,
          category: { category_id: 1, name: 'Nation', slug: 'nation' },
          author: { user_id: 1, full_name: 'Asha Rao' },
          published_at: '2026-12-02T08:00:00Z',
          tags: [],
          media_link: null,
          like_count: 0,
          liked_by_me: false,
          comment_count: 1,
          share_count: 0,
        });
      }
      if (path.startsWith('/api/articles/55/comments')) {
        return jsonResponse({
          items: [
            {
              interaction_id: 101,
              article_id: 55,
              user: { full_name: 'Reader One' },
              comment_text: `Comment ${xssPayload}`,
              created_at: '2026-12-02T09:00:00Z',
            },
          ],
          total: 1,
          page: 1,
          limit: 10,
        });
      }
      return jsonResponse({}, 200);
    });

    const { container } = renderApp('/article/55');

    await waitFor(() => {
      expect(screen.getByTestId('article-title')).toHaveTextContent(`Headline ${xssPayload}`);
    });

    expect(screen.getByText(`Body paragraph ${xssPayload}`)).toBeInTheDocument();
    expect(screen.getByText(`Comment ${xssPayload}`)).toBeInTheDocument();

    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });

  // DEF-001 (S7 Tags Enter key)
  it('DEF-001: pressing Enter in #field-tags adds the tag chip and does NOT submit the form', async () => {
    localStorage.setItem(TOKEN_KEY, 'journo-token');
    let postArticleCalls = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const path = String(url);
      const method = (options.method || 'GET').toUpperCase();
      if (path === '/api/auth/me') {
        return jsonResponse({
          user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
        });
      }
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path === '/api/journalist/articles' && method === 'POST') {
        postArticleCalls += 1;
        return jsonResponse({ article: { article_id: 1 } }, 201);
      }
      return jsonResponse({}, 200);
    });

    renderApp('/journalist/new');

    const tagsInput = await screen.findByTestId('field-tags');
    fireEvent.change(tagsInput, { target: { value: 'economy' } });
    fireEvent.keyDown(tagsInput, { key: 'Enter', code: 'Enter' });

    expect(screen.getByText('economy')).toBeInTheDocument();
    expect(tagsInput).toHaveValue('');
    expect(postArticleCalls).toBe(0);
  });

  // S3 Interactions for Journalist/Publisher & comment role chip
  it('S3: Journalist/Publisher can like/comment/share (no readers-only-note) and comment role chip renders', async () => {
    localStorage.setItem(TOKEN_KEY, 'journo-token');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/auth/me') {
        return jsonResponse({
          user: { user_id: 1, username: 'journo1', full_name: 'Journo One', role: 'journalist' },
        });
      }
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path === '/api/articles/55') {
        return jsonResponse({
          article_id: 55,
          title: 'Public Policy Update',
          content: 'Detailed policy update body text.',
          category: { category_id: 1, name: 'Nation', slug: 'nation' },
          author: { user_id: 1, full_name: 'Asha Rao' },
          published_at: '2026-12-02T08:00:00Z',
          tags: [],
          media_link: null,
          like_count: 2,
          liked_by_me: false,
          comment_count: 2,
          share_count: 1,
        });
      }
      if (path.startsWith('/api/articles/55/comments')) {
        return jsonResponse({
          items: [
            {
              interaction_id: 101,
              user: { user_id: 1, full_name: 'Asha Rao', role: 'journalist' },
              comment_text: 'Thanks for reading.',
              created_at: '2026-12-02T09:00:00Z',
            },
            {
              interaction_id: 102,
              user: { user_id: 2, full_name: 'Editor Chief', role: 'publisher' },
              comment_text: 'Verified update.',
              created_at: '2026-12-02T09:05:00Z',
            },
          ],
          total: 2,
          page: 1,
          limit: 10,
        });
      }
      return jsonResponse({}, 200);
    });

    renderApp('/article/55');

    await waitFor(() => {
      expect(screen.getByTestId('article-title')).toHaveTextContent('Public Policy Update');
    });

    expect(screen.getByTestId('like-button')).toBeEnabled();
    expect(screen.getByTestId('share-button')).toBeEnabled();
    expect(screen.getByTestId('comment-input')).toBeInTheDocument();
    expect(screen.queryByTestId('readers-only-note')).toBeNull();
    expect(screen.queryByTestId('comments-readers-only-note')).toBeNull();

    const commentItems = screen.getAllByTestId('comment-item');
    expect(commentItems[0].querySelector('.role-chip')).toHaveTextContent('Journalist');
    expect(commentItems[1].querySelector('.role-chip')).toHaveTextContent('Publisher');
  });

  // S10 & S11 Publisher author details
  it('S10 & S11: review-author-organisation and review-author-id render for Publisher', async () => {
    localStorage.setItem(TOKEN_KEY, 'pub-token');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const path = String(url);
      if (path === '/api/auth/me') {
        return jsonResponse({
          user: { user_id: 2, username: 'pub1', full_name: 'Pub One', role: 'publisher' },
        });
      }
      if (path === '/api/categories') {
        return jsonResponse({ items: [{ category_id: 1, name: 'Nation', slug: 'nation' }] });
      }
      if (path.startsWith('/api/publisher/queue')) {
        return jsonResponse({
          items: [
            {
              article_id: 77,
              title: 'Pending Report',
              category: { category_id: 1, name: 'Nation' },
              author: {
                user_id: 5,
                full_name: 'Rahul Sen',
                organisation_name: 'Civic Press',
                affiliation_id: 'CP-404',
              },
              submitted_at: '2026-12-02T10:00:00Z',
            },
          ],
          total: 1,
          page: 1,
          limit: 10,
        });
      }
      if (path === '/api/publisher/articles/77') {
        return jsonResponse({
          article_id: 77,
          title: 'Pending Report',
          content: 'Full pending report content for review.',
          status: 'pending',
          category: { category_id: 1, name: 'Nation' },
          author: {
            user_id: 5,
            full_name: 'Rahul Sen',
            organisation_name: 'Civic Press',
            affiliation_id: 'CP-404',
          },
          tags: [],
          media_link: null,
          submitted_at: '2026-12-02T10:00:00Z',
        });
      }
      return jsonResponse({}, 200);
    });

    // S10 Queue
    renderApp('/publisher');
    await waitFor(() => {
      expect(screen.getByTestId('queue-row')).toBeInTheDocument();
    });
    expect(screen.getByTestId('review-author-organisation')).toHaveTextContent('Civic Press');
    expect(screen.getByTestId('review-author-id')).toHaveTextContent('CP-404');

    cleanup();

    // S11 Review page
    renderApp('/publisher/articles/77');
    await waitFor(() => {
      expect(screen.getByTestId('article-title')).toHaveTextContent('Pending Report');
    });
    expect(screen.getByTestId('review-author-organisation')).toHaveTextContent('Civic Press');
    expect(screen.getByTestId('review-author-id')).toHaveTextContent('CP-404');
  });
});
