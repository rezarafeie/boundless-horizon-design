import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ShopProduct } from '@/services/shopApi';
import { useShopText } from './shopText';
import { TelegramLogin } from './TelegramLogin';

interface Props {
  product: ShopProduct;
  loggedIn: boolean;
  guestAllowed: boolean;
  useTelegram: boolean;
  contact: string;
  paying: boolean;
  error: unknown;
  onContact: (contact: string) => void;
  onUseTelegram: (use: boolean) => void;
  onLogin: (session: string) => void;
  onLogout: () => void;
  onPay: () => void;
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-6">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-end font-semibold">{children}</dd>
  </div>
);

/** What is being bought, who buys it, and the pay button. In a sheet on phones, beside the plans on wide screens. */
export const Checkout = ({
  product, loggedIn, guestAllowed, useTelegram, contact, paying, error,
  onContact, onUseTelegram, onLogin, onLogout, onPay,
}: Props) => {
  const text = useShopText();
  const { t } = text;
  const askLogin = !loggedIn && (useTelegram || !guestAllowed);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <dl className="space-y-1.5">
          <Line label={t('حجم', 'Data')}>{text.volume(product.volumeGb)}</Line>
          <Line label={t('زمان', 'Time')}>{text.days(product.days)}</Line>
          <Line label={t('مبلغ', 'Total')}>{text.price(product.priceToman)}</Line>
        </dl>
        {product.note && <p dir="auto" className="text-sm text-muted-foreground">{product.note}</p>}
      </div>
      <div className="border-line" />

      {loggedIn && (
        <p className="text-sm text-muted-foreground">
          {t('با تلگرام وارد شده‌اید. سرویس در ربات هم دیده می‌شود. ', 'You are logged in with Telegram. The service will also show in the bot. ')}
          <button type="button" className="font-semibold text-brand underline underline-offset-4" onClick={onLogout}>
            {t('خروج', 'Log out')}
          </button>
        </p>
      )}
      {askLogin && <TelegramLogin onLogin={onLogin} />}
      {!askLogin && (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            onPay();
          }}
        >
          {!loggedIn && (
            <div className="space-y-2">
              <Label htmlFor="shop-contact">{t('شماره موبایل یا ایمیل', 'Mobile number or email')}</Label>
              <Input
                id="shop-contact"
                dir="ltr"
                autoComplete="email"
                inputMode="email"
                value={contact}
                onChange={(event) => onContact(event.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                {t(
                  'اگر لینک سرویس را گم کنید، پشتیبانی با همین مشخصات پیدایش می‌کند.',
                  'If you lose your service link, support finds it with this.',
                )}
              </p>
            </div>
          )}
          {Boolean(error) && <p role="alert" className="text-sm font-semibold text-destructive">{text.error(error)}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={paying || (!loggedIn && !contact.trim())}>
            {paying
              ? t('در حال رفتن به درگاه بانک…', 'Opening the payment page…')
              : t(`پرداخت ${text.price(product.priceToman)}`, `Pay ${text.price(product.priceToman)}`)}
          </Button>
        </form>
      )}
      {!loggedIn && guestAllowed && (
        <button
          type="button"
          className="min-h-11 w-full text-center text-sm font-semibold text-brand"
          onClick={() => onUseTelegram(!useTelegram)}
        >
          {useTelegram
            ? t('خرید بدون تلگرام', 'Buy without Telegram')
            : t('مشتری ربات هستید؟ با تلگرام وارد شوید', 'Already use the bot? Log in with Telegram')}
        </button>
      )}
    </div>
  );
};
