import { MessageCircle, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { SUPPORT_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import { savedOrders } from '@/services/shopApi';
import { isAt, SECTIONS } from '@/components/app/sections';

const row = 'flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors hover:bg-foreground/5';
const here = 'bg-foreground/[0.07] font-medium';

export const Sidebar = () => {
  const { t, planName } = useShopText();
  // The path changes when an order is made or opened, which also brings this list up to date.
  const { pathname } = useLocation();
  const orders = savedOrders.list();

  return (
    <aside className="sticky top-0 hidden h-[100svh] w-64 shrink-0 flex-col bg-sidebar p-3 lg:flex">
      <Link to="/" className="mb-4 flex h-12 items-center gap-2.5 px-3">
        <LogoMark className="h-7 w-7 text-brand" />
        <span className="font-semibold">{t('شبکه بدون مرز', 'BNETS')}</span>
      </Link>
      <nav aria-label={t('بخش‌های اصلی', 'Main sections')} className="space-y-0.5">
        {[SECTIONS.buy, SECTIONS.services, SECTIONS.help].map((section) => {
          const active = pathname === section.to;
          return (
            <Link key={section.to} to={section.to} aria-current={active ? 'page' : undefined} className={cn(row, active && here)}>
              <section.icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} aria-hidden />
              {t(section.fa, section.en)}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
        {orders.length > 0 && (
          <>
            <h2 className="px-3 pb-1.5 text-xs text-muted-foreground">{t('سفارش‌های شما', 'Your orders')}</h2>
            {orders.map((order) => {
              const page = `/shop/order/${order.token}`;
              return (
                <Link key={order.token} to={page} className={cn(row, pathname === page && here)}>
                  <bdi className="truncate">{planName(order.label)}</bdi>
                </Link>
              );
            })}
          </>
        )}
      </div>
      <div className="space-y-0.5 pt-3">
        <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className={row}>
          <MessageCircle className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} aria-hidden />
          {t('پشتیبانی', 'Support')}
        </a>
        <Link to="/settings" className={cn(row, isAt(pathname, { to: '/settings', under: ['/install'] }) && here)}>
          <Settings className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.8} aria-hidden />
          {t('تنظیمات', 'Settings')}
        </Link>
      </div>
    </aside>
  );
};
