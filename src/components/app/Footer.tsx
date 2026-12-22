import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { BOT_URL, SUPPORT_URL } from '@/lib/links';

/** Wide screens only: on phones the tab bar and the "More" tab do this job. */
export const Footer = () => {
  const { t } = useShopText();
  const link = 'text-muted-foreground transition-colors hover:text-foreground';
  return (
    <footer className="mt-24 hidden lg:block">
      <div className="wrap">
        <div className="border-line flex items-center gap-8 py-10 text-sm">
          <LogoMark className="text-brand" />
          <span className="flex-1 font-semibold">{t('شبکه بدون مرز، سرویسی از گروه رفیعی', 'BNETS, a Rafiei Group service')}</span>
          <Link to="/subscription" className={link}>{t('خرید سرویس', 'Buy a plan')}</Link>
          <Link to="/renewal" className={link}>{t('سرویس‌های من', 'My services')}</Link>
          <a href={BOT_URL} target="_blank" rel="noreferrer" className={link}>{t('ربات تلگرام', 'Telegram bot')}</a>
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className={link}>{t('پشتیبانی', 'Support')}</a>
        </div>
      </div>
    </footer>
  );
};
