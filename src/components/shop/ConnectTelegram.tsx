import { useMutation } from '@tanstack/react-query';
import { KeyRound, Send } from 'lucide-react';
import { useState } from 'react';
import { List, Row } from '@/components/app/List';
import { Sheet } from '@/components/app/Sheet';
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
  const [open, setOpen] = useState(false);
  const connect = useMutation({
    mutationFn: (login: string) => shopApi.connect({ orderToken, session: login }),
    onSuccess: onConnected,
    onError: (failure) => {
      if (failure instanceof ShopApiError && failure.message === 'login_required') setSession(null);
    },
  });

  return (
    <>
      <List title={t('تلگرام', 'Telegram')}>
        {connectUrl && (
          <Row
            icon={Send}
            label={t('اتصال به تلگرام', 'Connect Telegram')}
            hint={t('قبل از پایان حجم و زمان خبر می‌دهد', 'It tells you before your data or time runs out')}
            href={connectUrl}
          />
        )}
        <Row
          icon={KeyRound}
          label={t('اتصال با کد', 'Connect with a code')}
          hint={t('اگر تلگرام روی دستگاه دیگری است', 'If Telegram is on another device')}
          onClick={() => setOpen(true)}
        />
      </List>
      <Sheet title={t('اتصال به تلگرام', 'Connect Telegram')} open={open} onOpenChange={setOpen}>
        {session ? (
          <Button size="lg" className="w-full" disabled={connect.isPending} onClick={() => connect.mutate(session)}>
            {t('اتصال به حساب وارد شده', 'Connect the logged-in account')}
          </Button>
        ) : (
          <TelegramLogin
            onLogin={(login) => {
              setSession(login);
              connect.mutate(login);
            }}
          />
        )}
        {connect.error && <p role="alert" className="text-sm text-destructive">{error(connect.error)}</p>}
      </Sheet>
    </>
  );
};
