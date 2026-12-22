import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { shopApi, ShopApiError, shopSession } from '@/services/shopApi';

const BOT_URL = 'https://t.me/getbnbot?start=start';

interface WebApp {
  initData: string;
  initDataUnsafe: { user?: { allows_write_to_pm?: boolean } };
  isVersionAtLeast(version: string): boolean;
  ready(): void;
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
  if (!app.initData) throw new ShopApiError('not_in_telegram');
  // The bot can write to people who never started it only with their permission.
  if (!app.initDataUnsafe.user?.allows_write_to_pm && app.isVersionAtLeast('6.9')) {
    await new Promise((resolve) => app.requestWriteAccess(resolve));
  }
  const result = await shopApi.connect({ initData: app.initData });
  if (result.session) shopSession.set(result.session);
  return result;
}

/** The bot's Mini App. With an order in the link it connects that service; without one it opens the person's services. */
const TelegramConnect = () => {
  const { t, error } = useShopText();
  const { mutate, ...result } = useMutation({ mutationFn: connect });
  useEffect(() => mutate(), [mutate]);

  const openBot = () => {
    const app = window.Telegram!.WebApp;
    app.openTelegramLink(BOT_URL);
    if (result.isSuccess) app.close();
  };
  const failure = result.error instanceof ShopApiError ? result.error.message : null;

  if (result.isSuccess && !result.data.serviceName) return <Navigate to="/renewal" replace />;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 bg-background p-6 text-center">
      {!result.isSuccess && !result.error && (
        <p className="text-muted-foreground">{t('در حال اتصال به تلگرام…', 'Connecting to Telegram…')}</p>
      )}
      {result.isSuccess && (
        <>
          <CheckCircle2 className="h-14 w-14 text-green-600" aria-hidden />
          <h1 className="text-2xl font-bold">{t('سرویس به تلگرام وصل شد', 'Your service is connected')}</h1>
          <p className="text-muted-foreground">
            {t('هشدارها و مدیریت سرویس از این به بعد در ربات است.', 'Alerts and service management are now in the bot.')}
          </p>
          <p><bdi>{result.data.serviceName}</bdi></p>
          <Button size="lg" onClick={openBot}>{t('رفتن به ربات', 'Go to the bot')}</Button>
        </>
      )}
      {result.error && (
        <>
          <p role="alert">{error(result.error)}</p>
          {failure === 'bot_start_required' && (
            <Button size="lg" onClick={openBot}>{t('باز کردن ربات', 'Open the bot')}</Button>
          )}
          {failure !== 'not_in_telegram' && (
            <Button variant="outline" onClick={() => mutate()}>{t('تلاش دوباره', 'Try again')}</Button>
          )}
        </>
      )}
    </main>
  );
};

export default TelegramConnect;
