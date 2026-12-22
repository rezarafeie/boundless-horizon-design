import { useMutation, useQueries, useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sheet } from '@/components/app/Sheet';
import { LogoMark } from '@/components/brand/Logo';
import { Checkout } from '@/components/shop/Checkout';
import { middlePlan, PlanChips, PlanDial } from '@/components/shop/PlanPicker';
import { gigabytesLeft } from '@/components/shop/ServiceDetails';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { savedOrders, shopApi, ShopApiError, type ShopLocation, shopSession } from '@/services/shopApi';

// Newest first. A few, because the latest may be a payment that was never finished.
const LOOKED_AT = 3;

/** For returning customers: how much is left, one tap from the service itself. */
const MyService = () => {
  const { t, number } = useShopText();
  const [orders] = useState(() => savedOrders.list().slice(0, LOOKED_AT));
  const results = useQueries({
    queries: orders.map(({ token }) => ({ queryKey: ['shop', 'order', token], queryFn: () => shopApi.order(token), retry: 1 })),
  });
  const ready = results.findIndex((result) => result.data?.service?.live);
  if (ready < 0) return null;
  const left = gigabytesLeft(results[ready].data!.service!.live!);

  return (
    <Link
      to={`/shop/order/${orders[ready].token}`}
      className="page-enter mx-auto flex h-10 items-center gap-2 rounded-full bg-popover px-4 text-sm shadow-float transition-transform active:scale-95"
    >
      <span className="h-2 w-2 rounded-full bg-spark" aria-hidden />
      {left === null
        ? t('سرویس شما', 'Your service')
        : t(`سرویس شما: ${number(left, 1)} گیگابایت مانده`, `Your service: ${number(left, 1)} GB left`)}
      <ChevronLeft className="h-4 w-4 text-muted-foreground ltr:rotate-180" aria-hidden />
    </Link>
  );
};

interface LocationMenuProps {
  locations: ShopLocation[];
  value: string | null;
  onChange: (code: string) => void;
}

const LocationMenu = ({ locations, value, onChange }: LocationMenuProps) => {
  const { t } = useShopText();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('لوکیشن', 'Location')}
        className="flex h-10 items-center gap-1.5 rounded-full px-3 font-medium transition-colors hover:bg-muted data-[state=open]:bg-muted"
      >
        <bdi>{locations.find((location) => location.code === value)?.name}</bdi>
        <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52 rounded-2xl p-1.5">
        {locations.map((location) => (
          <DropdownMenuItem key={location.code} className="min-h-11 justify-between rounded-xl px-3 text-base" onSelect={() => onChange(location.code)}>
            <bdi>{location.name}</bdi>
            {location.code === value && <Check className="h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** The app opens here: one question, a few answers, one button. */
const Home = () => {
  const text = useShopText();
  const { t } = text;
  const [session, setSession] = useState(shopSession.get);
  const [chosenLocation, setLocation] = useState<string | null>(null);
  const [productCode, setProductCode] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [useTelegram, setUseTelegram] = useState(false);
  const [contact, setContact] = useState('');

  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const locations = catalog.data?.locations ?? [];
  const locationCode = chosenLocation ?? locations[0]?.code ?? null;
  const products = catalog.data?.products.filter((product) => product.locations.includes(locationCode)) ?? [];
  const product = products.find((item) => item.code === productCode) ?? middlePlan(products);

  const buy = useMutation({
    mutationFn: () =>
      shopApi.buy({
        productCode: product!.code,
        locationCode: locationCode!,
        ...(session ? { session } : { contact: contact.trim() }),
      }),
    onSuccess: ({ payUrl, orderToken }) => {
      savedOrders.add(orderToken, `${text.volume(product!.volumeGb)} · ${text.days(product!.days)}`);
      window.location.assign(payUrl);
    },
    onError: (error) => {
      if (error instanceof ShopApiError && error.message === 'login_required') setSession(null);
    },
  });

  return (
    <div className="page-enter flex min-h-[calc(100svh-var(--tab-bar)-var(--top-bar))] flex-col pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 shrink-0 items-center gap-2 px-4 lg:h-10 lg:justify-center">
        <LogoMark className="h-8 w-8 lg:hidden" />
        {locations.length > 1
          ? <LocationMenu locations={locations} value={locationCode} onChange={setLocation} />
          : <span className="text-lg font-bold lg:hidden">{t('بدون مرز', 'BNETS')}</span>}
      </div>
      <MyService />

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 lg:my-auto lg:flex-none lg:gap-6 lg:pb-10">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-4 [@media(max-height:700px)]:gap-3 [@media(max-height:700px)]:py-2 lg:flex-none">
          <h1 className="text-center text-2xl font-bold [@media(max-height:700px)]:!text-xl lg:text-4xl lg:leading-snug">{t('چقدر اینترنت می‌خواهید؟', 'How much data do you need?')}</h1>
          {product && <PlanDial products={products} selected={product} onSelect={setProductCode} />}
          {catalog.isLoading && <div role="status" aria-label={t('در حال دریافت پلن‌ها…', 'Loading plans…')} className="skeleton h-64 w-72" />}
          {catalog.error && (
            <div className="space-y-4 text-center">
              <p role="alert" className="text-muted-foreground">{text.error(catalog.error)}</p>
              <Button variant="outline" onClick={() => catalog.refetch()}>{t('تلاش دوباره', 'Try again')}</Button>
            </div>
          )}
          {catalog.data && !product && (
            <p className="text-muted-foreground">{t('الان پلنی برای فروش نیست. به پشتیبانی پیام دهید.', 'No plans are on sale right now. Please contact support.')}</p>
          )}
        </div>

        {(product || catalog.isLoading) && (
          <div className="space-y-3">
            <div className="space-y-3">
              {product ? <PlanChips products={products} selected={product} onSelect={setProductCode} /> : <div className="h-[3.25rem]" />}
              <Button size="lg" className="w-full" disabled={!product} onClick={() => setCheckoutOpen(true)}>{t('ادامه', 'Continue')}</Button>
            </div>
            <p className="text-balance px-4 text-center text-xs text-muted-foreground [@media(max-height:700px)]:hidden">
              {t('لینک اتصال همان لحظه بعد از پرداخت می‌رسد.', 'Your connection link arrives right after you pay.')}
            </p>
          </div>
        )}
      </div>

      {product && (
        <Sheet title={t('سفارش شما', 'Your order')} open={checkoutOpen} onOpenChange={setCheckoutOpen}>
          <Checkout
            product={product}
            loggedIn={session !== null}
            guestAllowed={catalog.data!.guestAllowed}
            useTelegram={useTelegram}
            contact={contact}
            paying={buy.isPending || buy.isSuccess}
            error={buy.error}
            onContact={setContact}
            onUseTelegram={setUseTelegram}
            onLogin={setSession}
            onLogout={() => {
              shopSession.clear();
              setSession(null);
            }}
            onPay={() => buy.mutate()}
          />
        </Sheet>
      )}
    </div>
  );
};

export default Home;
