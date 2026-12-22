import { Link, useLocation } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { cn } from '@/lib/utils';
import { isAt, SECTIONS } from '@/components/app/sections';

const TABS = [SECTIONS.buy, SECTIONS.services, SECTIONS.more];

export const TabBar = () => {
  const { t } = useShopText();
  const { pathname } = useLocation();

  return (
    <nav
      aria-label={t('بخش‌های اصلی', 'Main sections')}
      className="fixed inset-x-0 bottom-0 z-40 bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-3">
        {TABS.map((tab) => {
          const active = isAt(pathname, tab);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-xs transition-[color,transform] duration-150 active:scale-95',
                active ? 'font-semibold text-foreground' : 'text-muted-foreground',
              )}
            >
              <tab.icon className="h-6 w-6" strokeWidth={active ? 2.1 : 1.6} aria-hidden />
              {t(tab.fa, tab.en)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
