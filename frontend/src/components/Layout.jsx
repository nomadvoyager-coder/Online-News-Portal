import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { apiFetch } from '../api.js';
import { Drawer } from './Drawer.jsx';
import { Footer } from './Footer.jsx';
import { Header } from './Header.jsx';

export function Layout() {
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/categories', { skipAuthRedirect: true })
      .then((data) => {
        if (active && Array.isArray(data?.items)) {
          setCategories(data.items);
        }
      })
      .catch(() => {
        // Categories nav stays empty if server is unreachable; pages handle their own error banners
      });
    return () => {
      active = false;
    };
  }, []);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);

  const isFrontPage = location.pathname === '/';

  return (
    <div className={`sheet${isFrontPage ? ' is-front-page' : ''}`}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <Header
        categories={categories}
        drawerOpen={drawerOpen}
        onOpenDrawer={openDrawer}
        menuButtonRef={menuButtonRef}
      />

      <Drawer
        open={drawerOpen}
        onClose={closeDrawer}
        categories={categories}
        returnFocusRef={menuButtonRef}
      />

      <main id="main" className="sheet-main">
        <Outlet context={{ categories }} />
      </main>

      <Footer />
    </div>
  );
}
