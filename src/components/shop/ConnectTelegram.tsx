import { useMutation } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { shopApi, ShopApiError, shopSession } from '@/services/shopApi';
import { useShopText } from './shopText';
import { TelegramLogin } from './TelegramLogin';

interface Props {
  orderToken: string;
  /** Opens the Mini App in Telegram. Null when it isn't set up, which leaves the login code. */
  connectUrl: string | null;
  onConnected: () => void;
}

export const ConnectTelegram = ({ orderToken, connectUrl, onConnected }: Props) => {
  const { t, error } = useShopText();
  const [session, setSession] = useState(shopSession.get);
  const [useCode, setUseCode] = useState(false);
  const connect = useMutation({
    mutationFn: (login: string) => shopApi.connect({ orderToken, session: login }),
    onSuccess: onConnected,
    onError: (failure) => {
      if (failure instanceof ShopApiError && failure.message === 'login_required') setSession(null);
    },
  });
  const showCode = useCode || !connectUrl;

  return (
    <section className="space-y-5 rounded-3xl bg-petrol p-6 text-white">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">{t('سرویس را به تلگرام وصل کنید', 'Connect the service to Telegram')}</h2>
        <p className="text-white/80">
          {t(
            'هشدار پایان حجم و زمان را در تلگرام بگیرید و سرویس را از ربات مدیریت کنید.',
            'Get alerts in Telegram before your data or time runs out, and manage the service in the bot.',
          )}
        </p>
      </div>
      {connectUrl && (
        <Button size="lg" variant="aqua" className="w-full sm:w-auto" asChild>
          <a href={connectUrl} target="_blank" rel="noreferrer">
            <Send aria-hidden />
            {t('اتصال به تلگرام', 'Connect Telegram')}
          </a>
        </Button>
      )}
      {!showCode && (
        <button type="button" className="block min-h-11 text-sm font-semibold text-aqua" onClick={() => setUseCode(true)}>
          {t('تلگرام روی دستگاه دیگری است؟ با کد وصل کنید', 'Telegram is on another device? Connect with a code')}
        </button>
      )}
      {showCode && (session ? (
        <Button variant={connectUrl ? 'outline' : 'aqua'} className="h-auto min-h-11 whitespace-normal" disabled={connect.isPending} onClick={() => connect.mutate(session)}>
          {t('اتصال به حساب تلگرامی که با آن وارد شده‌اید', 'Connect the Telegram account you are logged in with')}
        </Button>
      ) : (
        <div className="rounded-2xl bg-card p-5 text-card-foreground">
          <TelegramLogin
            onLogin={(login) => {
              setSession(login);
              connect.mutate(login);
            }}
          />
        </div>
      ))}
      {connect.error && <p role="alert" className="rounded-2xl bg-card p-3 text-sm text-destructive">{error(connect.error)}</p>}
    </section>
  );
};
