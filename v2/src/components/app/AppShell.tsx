import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/app/Sidebar';
import { TabBar } from '@/components/app/TabBar';

/** Frame of every page: a side panel on wide screens, a tab bar on phones. */
export const AppShell = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    // Returns a promise in newer browsers, so it must not become the effect's return value.
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-[100svh]">
      <Sidebar />
      <main key={pathname} className="min-w-0 flex-1 pb-[--tab-bar]">
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
};
