import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NavBar } from './NavBar';

/** Frame of every page: one floating bar, at the top on wide screens and at the bottom on phones. */
export const AppShell = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    // Returns a promise in newer browsers, so it must not become the effect's return value.
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-[100svh] overflow-x-clip">
      <main key={pathname} className="pb-[--tab-bar] pt-[--top-bar]">
        <Outlet />
      </main>
      <NavBar />
    </div>
  );
};
