import { CircleHelp, Download, Languages, MessageCircle, Send, SunMoon } from 'lucide-react';
import { List, Row } from '@/components/app/List';
import { Page } from '@/components/app/Page';
import { Segmented } from '@/components/app/Segmented';
import { useShopText } from '@/components/shop/shopText';
import { type Language, useLanguage } from '@/contexts/LanguageContext';
import { type Theme, useTheme } from '@/contexts/ThemeContext';
import { useIsDesktop } from '@/hooks/use-desktop';
import { BOT_URL, SUPPORT_URL } from '@/lib/links';

const Settings = () => {
  const { t } = useShopText();
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const isDesktop = useIsDesktop();
  const languageLabel = t('زبان', 'Language');
  const themeLabel = t('ظاهر', 'Appearance');

  return (
    <Page title={isDesktop ? t('تنظیمات', 'Settings') : t('بیشتر', 'More')}>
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
        <Row icon={CircleHelp} label={t('راهنما', 'Help')} to="/help" />
        <Row icon={MessageCircle} label={t('پیام به پشتیبانی', 'Message support')} href={SUPPORT_URL} />
        <Row icon={Send} label={t('ربات تلگرام', 'Telegram bot')} href={BOT_URL} />
      </List>
      <p className="text-center text-xs text-muted-foreground">{t('شبکه بدون مرز، سرویسی از گروه رفیعی', 'BNETS, a Rafiei Group service')}</p>
    </Page>
  );
};

export default Settings;
