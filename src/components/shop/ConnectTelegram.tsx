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
    <section className="space-y-4 rounded-lg border border-primary/40 bg-primary/5 p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t('سرویس را به تلگرام وصل کنید', 'Connect the service to Telegram')}</h2>
        <p className="text-sm text-muted-foreground">
          {t(
            'هشدار پایان حجم و زمان را در تلگرام بگیرید و سرویس را از ربات مدیریت کنید.',
            'Get alerts in Telegram before your data or time runs out, and manage the service in the bot.',
          )}
        </p>
      </div>
      {connectUrl && (
        <Button size="lg" asChild>
          <a href={connectUrl} target="_blank" rel="noreferrer">
            <Send className="me-2 h-4 w-4" />
            {t('اتصال به تلگرام', 'Connect Telegram')}
          </a>
        </Button>
      )}
      {!showCode && (
        <button type="button" className="block text-sm text-primary underline" onClick={() => setUseCode(true)}>
          {t('تلگرام روی دستگاه دیگری است؟ با کد وصل کنید', 'Telegram is on another device? Connect with a code')}
        </button>
      )}
      {showCode && (session ? (
        <Button variant={connectUrl ? 'outline' : 'default'} disabled={connect.isPending} onClick={() => connect.mutate(session)}>
          {t('اتصال به حساب تلگرامی که با آن وارد شده‌اید', 'Connect the Telegram account you are logged in with')}
        </Button>
      ) : (
        <TelegramLogin
          onLogin={(login) => {
            setSession(login);
            connect.mutate(login);
          }}
        />
      ))}
      {connect.error && <p role="alert" className="text-sm text-destructive">{error(connect.error)}</p>}
    </section>
  );
};
