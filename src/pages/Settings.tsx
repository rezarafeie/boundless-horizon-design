import { Download, Languages, MessageCircle, Send, SunMoon } from 'lucide-react';
import { List, Row } from '@/components/app/List';
import { Page } from '@/components/app/Page';
import { Segmented } from '@/components/app/Segmented';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { type Language, useLanguage } from '@/contexts/LanguageContext';
import { type Theme, useTheme } from '@/contexts/ThemeContext';
import { BOT_URL, SUPPORT_URL } from '@/lib/links';

const Settings = () => {
  const { t } = useShopText();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const languageLabel = t('زبان', 'Language');
  const themeLabel = t('ظاهر', 'Appearance');

  return (
    <Page title={t('تنظیمات', 'Settings')}>
      <List>
        <Row
          icon={Languages}
          label={languageLabel}
          end={(
            <Segmented<Language>
              label={languageLabel}
              value={language}
              onChange={setLanguage}
              options={[{ value: 'fa', label: 'فارسی' }, { value: 'en', label: 'English' }]}
            />
          )}
        />
        <Row
          icon={SunMoon}
          label={themeLabel}
          end={(
            <Segmented<Theme>
              label={themeLabel}
              value={theme}
              onChange={setTheme}
              options={[{ value: 'light', label: t('روشن', 'Light') }, { value: 'dark', label: t('تیره', 'Dark') }]}
            />
          )}
        />
      </List>
      <List>
        <Row icon={Download} label={t('نصب روی گوشی', 'Add to your phone')} to="/install" />
        <Row icon={MessageCircle} label={t('پیام به پشتیبانی', 'Message support')} href={SUPPORT_URL} />
        <Row icon={Send} label={t('ربات تلگرام', 'Telegram bot')} href={BOT_URL} />
      </List>
      <div className="flex flex-col items-center gap-2 pt-2 text-center text-xs text-muted-foreground">
        <LogoMark className="h-9 w-9" />
        {t('شبکه بدون مرز، سرویسی از گروه رفیعی', 'BNETS, a Rafiei Group service')}
      </div>
    </Page>
  );
};

export default Settings;
