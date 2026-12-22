import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ProductList } from '@/components/shop/ProductList';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { TelegramLogin } from '@/components/shop/TelegramLogin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { savedOrders, shopApi, ShopApiError, shopSession } from '@/services/shopApi';

const Shop = () => {
  const text = useShopText();
  const { t } = text;
  const [session, setSession] = useState(shopSession.get);
  const [chosenLocation, setLocation] = useState<string | null>(null);
  const [productCode, setProductCode] = useState<string | null>(null);
  const [useTelegram, setUseTelegram] = useState(false);
  const [contact, setContact] = useState('');

  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const locations = catalog.data?.locations ?? [];
  const locationCode = chosenLocation ?? locations[0]?.code ?? null;
  const products = catalog.data?.products.filter((product) => product.locations.includes(locationCode)) ?? [];
  const product = products.find((item) => item.code === productCode) ?? null;

  const buy = useMutation({
    mutationFn: () =>
      shopApi.buy({
        productCode: product!.code,
        locationCode: locationCode!,
        ...(session ? { session } : { contact: contact.trim() }),
      }),
    onSuccess: ({ payUrl, orderToken }) => {
      savedOrders.add(orderToken, product!.name);
      window.location.assign(payUrl);
    },
    onError: (error) => {
      if (error instanceof ShopApiError && error.message === 'login_required') setSession(null);
    },
  });

  const askLogin = !session && (useTelegram || !catalog.data?.guestAllowed);

  return (
    <ShopLayout
      title={t('خرید سرویس', 'Buy a plan')}
      intro={t('پلن را انتخاب کنید و آنلاین بپردازید. لینک اتصال همان لحظه تحویل داده می‌شود.', 'Pick a plan and pay online. You get your connection link right away.')}
    >
      {catalog.isLoading && <p className="text-muted-foreground">{t('در حال دریافت پلن‌ها…', 'Loading plans…')}</p>}
      {catalog.error && (
        <div className="space-y-3">
          <p role="alert" className="text-destructive">{text.error(catalog.error)}</p>
          <Button variant="outline" onClick={() => catalog.refetch()}>{t('تلاش دوباره', 'Try again')}</Button>
        </div>
      )}
      {catalog.data && locations.length === 0 && (
        <p>{t('الان پلنی برای فروش نیست. به پشتیبانی پیام دهید.', 'No plans are on sale right now. Please contact support.')}</p>
      )}

      {locations.length > 1 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t('لوکیشن', 'Location')}</h2>
          <div className="flex flex-wrap gap-2">
            {locations.map((location) => (
              <Button
                key={location.code}
                variant={location.code === locationCode ? 'default' : 'outline'}
                aria-pressed={location.code === locationCode}
                onClick={() => setLocation(location.code)}
              >
                {location.name}
              </Button>
            ))}
          </div>
        </section>
      )}

      {products.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t('پلن', 'Plan')}</h2>
          <ProductList products={products} selected={productCode} onSelect={setProductCode} />
        </section>
      )}

      {product && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t('مشخصات شما', 'Your details')}</h2>
          {session && (
            <p className="text-sm text-muted-foreground">
              {t('با تلگرام وارد شده‌اید. سرویس در ربات هم دیده می‌شود. ', 'You are logged in with Telegram. The service will also show in the bot. ')}
              <button
                type="button"
                className="text-primary underline"
                onClick={() => {
                  shopSession.clear();
                  setSession(null);
                }}
              >
                {t('خروج', 'Log out')}
              </button>
            </p>
          )}
          {askLogin && <TelegramLogin onLogin={setSession} />}
          {!session && !askLogin && (
            <div className="space-y-2">
              <Label htmlFor="shop-contact">{t('شماره موبایل یا ایمیل', 'Mobile number or email')}</Label>
              <Input id="shop-contact" dir="ltr" value={contact} onChange={(event) => setContact(event.target.value)} />
              <p className="text-sm text-muted-foreground">
                {t(
                  'اگر لینک سرویس را گم کنید، پشتیبانی با همین مشخصات پیدایش می‌کند.',
                  'If you lose your service link, support finds it with this.',
                )}
              </p>
            </div>
          )}
          {!session && catalog.data?.guestAllowed && (
            <button type="button" className="text-sm text-primary underline" onClick={() => setUseTelegram(!useTelegram)}>
              {useTelegram
                ? t('خرید بدون تلگرام', 'Buy without Telegram')
                : t('مشتری ربات هستید؟ با تلگرام وارد شوید', 'Already use the bot? Log in with Telegram')}
            </button>
          )}
          {!askLogin && (
            <div className="space-y-3">
              {buy.error && <p role="alert" className="text-sm text-destructive">{text.error(buy.error)}</p>}
              <Button
                size="lg"
                disabled={buy.isPending || (!session && !contact.trim())}
                onClick={() => buy.mutate()}
              >
                {t(`پرداخت ${text.price(product.priceToman)}`, `Pay ${text.price(product.priceToman)}`)}
              </Button>
            </div>
          )}
        </section>
      )}
    </ShopLayout>
  );
};

export default Shop;
