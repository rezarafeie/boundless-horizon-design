import { Link, useLocation } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { cn } from '@/lib/utils';
import { currentSection, SECTIONS } from './sections';

/** One floating bar for every screen size. The logo's dot marks where you are and travels between the places. */
export const NavBar = () => {
  const { t } = useShopText();
  const { pathname } = useLocation();
  const active = currentSection(pathname);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center bg-gradient-to-t from-background via-background/80 to-transparent px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-6 lg:bottom-auto lg:top-0 lg:bg-gradient-to-b lg:pb-6 lg:pt-5">
      <div className="pointer-events-auto flex w-full max-w-md items-center rounded-full bg-popover/90 p-1.5 shadow-float backdrop-blur-xl lg:w-auto lg:max-w-none">
        <Link to="/" className="hidden items-center gap-2 pe-5 ps-4 font-bold lg:flex">
          <LogoMark className="h-7 w-7" />
          {t('بدون مرز', 'BNETS')}
        </Link>
        <nav aria-label={t('بخش‌های اصلی', 'Main sections')} className="relative grid flex-1 grid-cols-4 lg:w-[25rem] lg:flex-none">
          {active >= 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 flex w-1/4 justify-center rounded-full bg-brand/[0.08] transition-[inset-inline-start] duration-500 ease-spring"
              style={{ insetInlineStart: `${active * 25}%` }}
            >
              <span className="absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-spark lg:bottom-1" />
            </span>
          )}
          {SECTIONS.map((section, index) => (
            <Link
              key={section.to}
              to={section.to}
              aria-current={index === active ? 'page' : undefined}
              className={cn(
                'relative flex h-[3.75rem] flex-col items-center gap-0.5 pt-1.5 text-xs transition-[color,transform] duration-200 active:scale-95 lg:h-11 lg:justify-center lg:pt-0 lg:text-[0.95rem]',
                index === active ? 'font-semibold text-brand' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <section.icon className="h-[1.4rem] w-[1.4rem] lg:hidden" strokeWidth={index === active ? 2.2 : 1.7} aria-hidden />
              {t(section.fa, section.en)}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
};
