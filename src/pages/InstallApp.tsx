import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { install, useInstallPrompt } from '@/lib/install-prompt';
import { cn } from '@/lib/utils';

type Phone = 'android' | 'ios';

const STEPS: Record<Phone, [fa: string, en: string][]> = {
  ios: [
    ['سایت را در Safari باز کنید و دکمه‌ی Share را بزنید.', 'Open the site in Safari and tap the Share button.'],
    ['گزینه‌ی Add to Home Screen را انتخاب کنید.', 'Choose Add to Home Screen.'],
    ['بالای صفحه Add را بزنید.', 'Tap Add at the top.'],
  ],
  android: [
    ['در Chrome منوی سه‌نقطه را باز کنید.', 'In Chrome, open the three-dot menu.'],
    ['گزینه‌ی Install app یا Add to Home screen را بزنید.', 'Tap Install app or Add to Home screen.'],
    ['نصب را تأیید کنید.', 'Confirm the installation.'],
  ],
};

const InstallApp = () => {
  const { t, number } = useShopText();
  const prompt = useInstallPrompt();
  const [phone, setPhone] = useState<Phone>(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android');
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches);

  return (
    <ShopLayout
      back="/settings"
      title={t('نصب اپ', 'Get the app')}
      intro={t(
        'سایت را به صفحه‌ی گوشی اضافه کنید تا مثل یک اپ، تمام‌صفحه باز شود. به اپ استور نیازی نیست.',
        'Add the site to your home screen and it opens full screen, like any app. No app store needed.',
      )}
    >
      <div className="flex items-center gap-5">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.4rem] bg-petrol text-aqua"><LogoMark className="h-14 w-14" /></span>
        <div>
          <p className="text-xl font-bold">{t('شبکه بدون مرز', 'BNETS')}</p>
          <p className="text-muted-foreground"><bdi>bnets.co</bdi></p>
        </div>
      </div>

      {installed ? (
        <div className="space-y-4">
          <p>{t('اپ نصب است. از صفحه‌ی گوشی بازش کنید.', 'The app is installed. Open it from your home screen.')}</p>
          <Button size="lg" asChild><Link to="/">{t('رفتن به خانه', 'Go home')}</Link></Button>
        </div>
      ) : (
        <>
          {prompt && (
            <Button size="lg" className="w-full sm:w-auto" onClick={async () => setInstalled(await install(prompt))}>
              {t('نصب اپ', 'Install the app')}
            </Button>
          )}
          <div className="space-y-6 rounded-3xl bg-card p-5 sm:p-7">
            <div className="grid grid-cols-2 rounded-full bg-muted p-1">
              {(['android', 'ios'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={phone === option}
                  onClick={() => setPhone(option)}
                  className={cn('h-11 rounded-full font-semibold transition-colors', phone === option ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
                >
                  {option === 'ios' ? t('آیفون', 'iPhone') : t('اندروید', 'Android')}
                </button>
              ))}
            </div>
            <ol className="space-y-5">
              {STEPS[phone].map((step, index) => (
                <li key={step[1]} className="flex items-baseline gap-4">
                  <span className="font-display text-2xl font-bold text-brand">{number(index + 1)}</span>
                  <span>{t(...step)}</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </ShopLayout>
  );
};

export default InstallApp;
