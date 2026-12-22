import { useMutation } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { BorderMark } from '@/components/brand/BorderRing';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { BOT_URL } from '@/lib/links';
import { shopApi, ShopApiError } from '@/services/shopApi';

interface WebApp {
  initData: string;
  initDataUnsafe: { user?: { allows_write_to_pm?: boolean } };
  isVersionAtLeast(version: string): boolean;
  ready(): void;
  expand(): void;
  close(): void;
  requestWriteAccess(callback: (allowed: boolean) => void): void;
  openTelegramLink(url: string): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp: WebApp };
  }
}

/** Telegram's own script, served from here because telegram.org is blocked in Iran. */
function loadWebApp(): Promise<WebApp> {
  return new Promise((resolve, reject) => {
    if (window.Telegram) return resolve(window.Telegram.WebApp);
    const script = document.createElement('script');
    script.src = '/telegram-web-app.js';
    script.onload = () => resolve(window.Telegram!.WebApp);
    script.onerror = () => reject(new Error('script not loaded'));
    document.head.append(script);
  });
}

async function connect() {
  const app = await loadWebApp();
  app.ready();
  app.expand();
  if (!app.initData) throw new ShopApiError('not_in_telegram');
  // The bot can write to people who never started it only with their permission.
  if (!app.initDataUnsafe.user?.allows_write_to_pm && app.isVersionAtLeast('6.9')) {
    await new Promise((resolve) => app.requestWriteAccess(resolve));
  }
  return await shopApi.connect({ initData: app.initData });
}

/** The bot's Mini App. The order page opens it with the order in the link. */
const TelegramConnect = () => {
  const { t, error } = useShopText();
  const { mutate, ...result } = useMutation({ mutationFn: connect });
  useEffect(() => mutate(), [mutate]);

  const openBot = () => {
    const app = window.Telegram!.WebApp;
    app.openTelegramLink(`${BOT_URL}?start=start`);
    if (result.isSuccess) app.close();
  };
  const failure = result.error instanceof ShopApiError ? result.error.message : null;

  return (
    <main className="dark min-h-[100svh] bg-petrol text-white">
      <div className="mx-auto flex min-h-[100svh] max-w-md flex-col items-center justify-center gap-5 p-6 text-center">
        {!result.isSuccess && !result.error && (
          <div role="status" className="flex flex-col items-center gap-6">
            <BorderMark state="working" />
            <p className="text-lg text-white/80">{t('در حال اتصال سرویس به تلگرام…', 'Connecting your service to Telegram…')}</p>
          </div>
        )}
        {result.isSuccess && (
          <>
            <BorderMark state="open"><Check className="text-aqua" strokeWidth={3} /></BorderMark>
            <h1 className="font-display text-3xl font-extrabold leading-snug">{t('سرویس به تلگرام وصل شد', 'Your service is connected')}</h1>
            <p className="text-white/80">
              {t('هشدارها و مدیریت سرویس از این به بعد در ربات است.', 'Alerts and service management are now in the bot.')}
            </p>
            <p className="rounded-full bg-white/10 px-5 py-2 font-semibold"><bdi>{result.data.serviceName}</bdi></p>
            <Button size="lg" variant="aqua" className="w-full" onClick={openBot}>{t('رفتن به ربات', 'Go to the bot')}</Button>
          </>
        )}
        {result.error && (
          <>
            <BorderMark state="attention"><X className="text-warn" strokeWidth={3} /></BorderMark>
            <p role="alert" className="text-lg">{error(result.error)}</p>
            {failure === 'bot_start_required' && (
              <Button size="lg" variant="aqua" className="w-full" onClick={openBot}>{t('باز کردن ربات', 'Open the bot')}</Button>
            )}
            {failure !== 'not_in_telegram' && (
              <Button size="lg" variant="outline" className="w-full border-white/30 hover:bg-white/10 hover:text-white" onClick={() => mutate()}>{t('تلاش دوباره', 'Try again')}</Button>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default TelegramConnect;
