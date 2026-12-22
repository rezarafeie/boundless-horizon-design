import { Moon, Sun } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useScrolled } from '@/hooks/use-scrolled';
import { SUPPORT_URL } from '@/lib/links';
import { cn } from '@/lib/utils';

export const TopNav = () => {
  const { t } = useShopText();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const scrolled = useScrolled(24);
  const overHero = pathname === '/' && !scrolled;
  const link = 'rounded-full px-4 py-2 text-sm font-semibold transition-colors hover:bg-current/10';

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 hidden transition-colors duration-300 lg:block',
        overHero ? 'text-white' : 'border-b bg-background/85 text-foreground backdrop-blur-xl',
      )}
    >
      <nav className="wrap flex h-20 items-center gap-8">
        <Link to="/" className="flex items-center gap-3">
          <LogoMark className={overHero ? 'text-aqua' : 'text-brand'} />
          <span className="font-display text-lg font-bold">{t('شبکه بدون مرز', 'BNETS')}</span>
        </Link>
        <div className="flex flex-1 items-center gap-1">
          <NavLink to="/renewal" className={({ isActive }) => cn(link, isActive && 'text-brand')}>
            {t('سرویس‌های من', 'My services')}
          </NavLink>
          <NavLink to="/install" className={({ isActive }) => cn(link, isActive && 'text-brand')}>
            {t('نصب اپ', 'Get the app')}
          </NavLink>
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className={link}>{t('پشتیبانی', 'Support')}</a>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={cn(link, 'min-w-11')}
            lang={language === 'fa' ? 'en' : 'fa'}
            onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')}
          >
            {language === 'fa' ? 'English' : 'فارسی'}
          </button>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full"
            aria-label={theme === 'dark' ? t('حالت روشن', 'Light mode') : t('حالت تیره', 'Dark mode')}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Button asChild variant={overHero ? 'aqua' : 'default'}>
            <Link to="/subscription">{t('خرید سرویس', 'Buy a plan')}</Link>
          </Button>
        </div>
      </nav>
    </header>
  );
};
