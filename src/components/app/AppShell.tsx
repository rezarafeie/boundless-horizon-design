import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from './Footer';
import { TabBar } from './TabBar';
import { TopNav } from './TopNav';

/** Frame of every page: a top bar on wide screens, an app's tab bar on phones. */
export const AppShell = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <div className="flex min-h-[100svh] flex-col pb-[--tab-bar]">
      <TopNav />
      <main key={pathname} className="page-enter flex-1">
        <Outlet />
      </main>
      <Footer />
      <TabBar />
    </div>
  );
};
