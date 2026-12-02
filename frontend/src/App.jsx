import { Link, Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireRole } from './auth/RouteGuards.jsx';
import { Layout } from './components/Layout.jsx';
import { ERROR_MESSAGES } from './labels.js';

function PlaceholderPage({ title, description }) {
  return (
    <section className="desk-panel">
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="empty-state">
      <h1 className="empty-state-title">{ERROR_MESSAGES.notFound}</h1>
      <p className="empty-state-text">
        The address may be incorrect or the article is no longer available.
      </p>
      <Link to="/" className="btn btn-secondary">
        Go to the front page
      </Link>
    </section>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          path="/"
          element={
            <PlaceholderPage
              title="Top articles"
              description="Front page placeholder — implemented in Milestone F1."
            />
          }
        />
        <Route
          path="/search"
          element={
            <PlaceholderPage
              title="Search results"
              description="Search placeholder — implemented in Milestone F1."
            />
          }
        />
        <Route
          path="/article/:id"
          element={
            <PlaceholderPage
              title="Article"
              description="Article reader placeholder — implemented in Milestone F1."
            />
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <PlaceholderPage
                title="Log in"
                description="Log in placeholder — implemented in Milestone F1."
              />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <PlaceholderPage
                title="Create account"
                description="Create account placeholder — implemented in Milestone F1."
              />
            </GuestOnly>
          }
        />
        <Route
          path="/journalist"
          element={
            <RequireRole roles={['journalist']}>
              <PlaceholderPage
                title="My articles"
                description="Journalist desk placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/new"
          element={
            <RequireRole roles={['journalist']}>
              <PlaceholderPage
                title="New article"
                description="Article composer placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/articles/:id"
          element={
            <RequireRole roles={['journalist']}>
              <PlaceholderPage
                title="My article"
                description="Journalist preview placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/articles/:id/edit"
          element={
            <RequireRole roles={['journalist']}>
              <PlaceholderPage
                title="Edit article"
                description="Edit article placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route
          path="/publisher"
          element={
            <RequireRole roles={['publisher']}>
              <PlaceholderPage
                title="Review queue"
                description="Publisher queue placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route
          path="/publisher/articles/:id"
          element={
            <RequireRole roles={['publisher']}>
              <PlaceholderPage
                title="Review article"
                description="Publisher review placeholder — implemented in Milestone F2."
              />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
