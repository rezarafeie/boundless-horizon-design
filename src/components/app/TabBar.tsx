import { Home, Menu, Radio, ShoppingBag } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/', icon: Home, fa: 'خانه', en: 'Home', also: [] },
  { to: '/subscription', icon: ShoppingBag, fa: 'خرید', en: 'Buy', also: [] },
  { to: '/renewal', icon: Radio, fa: 'سرویس‌ها', en: 'Services', also: ['/shop/order'] },
  { to: '/settings', icon: Menu, fa: 'بیشتر', en: 'More', also: ['/install'] },
];

export const TabBar = () => {
  const { t } = useShopText();
  const { pathname } = useLocation();
  const active = TABS.findIndex(({ to, also }) => pathname === to || also.some((path) => pathname.startsWith(path)));

  return (
    <nav
      aria-label={t('بخش‌های اصلی', 'Main sections')}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <div className="relative mx-auto grid h-[4.75rem] max-w-lg grid-cols-4 px-2">
        {active >= 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-2.5 flex h-8 justify-center transition-[inset-inline-start] duration-500"
            style={{ transitionTimingFunction: 'var(--ease-open)', width: 'calc((100% - 1rem) / 4)', insetInlineStart: `calc(0.5rem + (100% - 1rem) / 4 * ${active})` }}
          >
            <span className="w-16 rounded-full bg-aqua/30 dark:bg-aqua/20" />
          </span>
        )}
        {TABS.map(({ to, icon: Icon, fa, en }, index) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            aria-current={index === active ? 'page' : undefined}
            onClick={() => index === active && pathname === to && window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={cn(
              'relative flex flex-col items-center gap-1 pt-2.5 text-xs font-semibold transition-colors active:opacity-60',
              index === active ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            <span className="flex h-8 items-center">
              <Icon className="h-[1.4rem] w-[1.4rem]" strokeWidth={index === active ? 2.4 : 1.9} />
            </span>
            {t(fa, en)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
