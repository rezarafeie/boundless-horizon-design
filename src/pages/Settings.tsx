import { ChevronLeft, Download, type LucideIcon, MessageCircle, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { type Language, useLanguage } from '@/contexts/LanguageContext';
import { type Theme, useTheme } from '@/contexts/ThemeContext';
import { BOT_URL, SUPPORT_URL } from '@/lib/links';
import { cn } from '@/lib/utils';

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3">
      <span className="font-semibold">{label}</span>
      <div role="group" aria-label={label} className="grid grid-cols-2 rounded-full bg-muted p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-10 min-w-20 rounded-full px-4 text-sm font-semibold transition-colors',
              option.value === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const Row = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <span className="flex min-h-16 items-center gap-4 px-5 transition-colors hover:bg-secondary/60 active:bg-secondary">
    <Icon className="h-5 w-5 text-brand" aria-hidden />
    <span className="flex-1 font-semibold">{children}</span>
    <ChevronLeft className="h-5 w-5 text-muted-foreground ltr:rotate-180" aria-hidden />
  </span>
);

const Settings = () => {
  const { t } = useShopText();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const group = 'divide-y overflow-hidden rounded-3xl bg-card';

  return (
    <ShopLayout title={t('بیشتر', 'More')}>
      <div className={group}>
        <Choice<Language>
          label={t('زبان', 'Language')}
          value={language}
          onChange={setLanguage}
          options={[{ value: 'fa', label: 'فارسی' }, { value: 'en', label: 'English' }]}
        />
        <Choice<Theme>
          label={t('ظاهر', 'Appearance')}
          value={theme}
          onChange={setTheme}
          options={[{ value: 'light', label: t('روشن', 'Light') }, { value: 'dark', label: t('تیره', 'Dark') }]}
        />
      </div>
      <div className={group}>
        <Link to="/install" className="block"><Row icon={Download}>{t('نصب روی صفحه‌ی گوشی', 'Add to your home screen')}</Row></Link>
        <a href={BOT_URL} target="_blank" rel="noreferrer" className="block"><Row icon={Send}>{t('ربات تلگرام', 'Telegram bot')}</Row></a>
        <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="block"><Row icon={MessageCircle}>{t('پیام به پشتیبانی', 'Message support')}</Row></a>
      </div>
      <p className="text-center text-sm text-muted-foreground">{t('شبکه بدون مرز، سرویسی از گروه رفیعی', 'BNETS, a Rafiei Group service')}</p>
    </ShopLayout>
  );
};

export default Settings;
