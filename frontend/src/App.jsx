import { Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireRole } from './auth/RouteGuards.jsx';
import { Layout } from './components/Layout.jsx';
import { ArticlePage } from './pages/ArticlePage.jsx';
import { FrontPage } from './pages/FrontPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';

function PlaceholderPage({ title, description }) {
  return (
    <section className="desk-panel">
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<FrontPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/article/:id" element={<ArticlePage />} />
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
