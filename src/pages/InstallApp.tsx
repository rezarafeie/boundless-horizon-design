import { useState } from 'react';
import { Page } from '@/components/app/Page';
import { Segmented } from '@/components/app/Segmented';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { install, useInstallPrompt } from '@/lib/install-prompt';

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
    <Page title={t('نصب روی گوشی', 'Add to your phone')} back="/settings">
      <div className="flex flex-col items-center gap-3 pt-4 text-center">
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="h-20 w-20 rounded-[1.3rem]" />
        <p className="max-w-[40ch] text-muted-foreground">
          {installed
            ? t('اپ نصب است. از صفحه‌ی گوشی بازش کنید.', 'The app is installed. Open it from your home screen.')
            : t('به صفحه‌ی گوشی اضافه می‌شود و تمام‌صفحه باز می‌شود. به اپ استور نیازی نیست.', 'It goes on your home screen and opens full screen. No app store needed.')}
        </p>
        {!installed && prompt && (
          <Button size="lg" className="mt-2 w-full max-w-xs" onClick={async () => setInstalled(await install(prompt))}>
            {t('نصب اپ', 'Install the app')}
          </Button>
        )}
      </div>

      {!installed && (
        <div className="space-y-4">
          <Segmented<Phone>
            label={t('نوع گوشی', 'Phone')}
            value={phone}
            onChange={setPhone}
            options={[{ value: 'android', label: t('اندروید', 'Android') }, { value: 'ios', label: t('آیفون', 'iPhone') }]}
          />
          <ol className="divide-y rounded-3xl bg-card">
            {STEPS[phone].map((step, index) => (
              <li key={step[1]} className="flex items-baseline gap-4 px-4 py-4">
                <span className="w-4 text-center text-muted-foreground">{number(index + 1)}</span>
                <span>{t(...step)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Page>
  );
};

export default InstallApp;
