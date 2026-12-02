import { Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireRole } from './auth/RouteGuards.jsx';
import { Layout } from './components/Layout.jsx';
import { ArticleEditorPage } from './pages/ArticleEditorPage.jsx';
import { ArticlePage } from './pages/ArticlePage.jsx';
import { FrontPage } from './pages/FrontPage.jsx';
import { JournalistArticlePage } from './pages/JournalistArticlePage.jsx';
import { JournalistDashboard } from './pages/JournalistDashboard.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PublisherQueuePage } from './pages/PublisherQueuePage.jsx';
import { PublisherReviewPage } from './pages/PublisherReviewPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SearchPage } from './pages/SearchPage.jsx';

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
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        <Route
          path="/journalist"
          element={
            <RequireRole roles={['journalist']}>
              <JournalistDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/new"
          element={
            <RequireRole roles={['journalist']}>
              <ArticleEditorPage mode="new" />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/articles/:id"
          element={
            <RequireRole roles={['journalist']}>
              <JournalistArticlePage />
            </RequireRole>
          }
        />
        <Route
          path="/journalist/articles/:id/edit"
          element={
            <RequireRole roles={['journalist']}>
              <ArticleEditorPage mode="edit" />
            </RequireRole>
          }
        />
        <Route
          path="/publisher"
          element={
            <RequireRole roles={['publisher']}>
              <PublisherQueuePage />
            </RequireRole>
          }
        />
        <Route
          path="/publisher/articles/:id"
          element={
            <RequireRole roles={['publisher']}>
              <PublisherReviewPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
