import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Checkout } from '@/components/shop/Checkout';
import { ProductList, ProductListSkeleton } from '@/components/shop/ProductList';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useIsDesktop } from '@/hooks/use-desktop';
import { savedOrders, shopApi, ShopApiError, shopSession } from '@/services/shopApi';

const Shop = () => {
  const text = useShopText();
  const { t } = text;
  const isDesktop = useIsDesktop();
  // The home page's plan picker links here with a plan.
  const [params] = useSearchParams();
  const [session, setSession] = useState(shopSession.get);
  const [chosenLocation, setLocation] = useState<string | null>(null);
  const [productCode, setProductCode] = useState<string | null>(() => params.get('plan'));
  const [sheetOpen, setSheetOpen] = useState(productCode !== null);
  const [useTelegram, setUseTelegram] = useState(false);
  const [contact, setContact] = useState('');

  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const locations = catalog.data?.locations ?? [];
  const linkedPlan = catalog.data?.products.find((item) => item.code === params.get('plan'));
  const locationCode = chosenLocation ?? linkedPlan?.locations[0] ?? locations[0]?.code ?? null;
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

  const checkout = product && (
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
  );

  return (
    <ShopLayout
      wide
      title={t('خرید سرویس', 'Buy a plan')}
      intro={t('حجم را انتخاب کنید و آنلاین بپردازید. لینک اتصال همان لحظه تحویل داده می‌شود.', 'Pick your data and pay online. You get your connection link right away.')}
    >
      <div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <div className="space-y-6">
          {catalog.isLoading && <ProductListSkeleton />}
          {catalog.error && (
            <div className="space-y-4 rounded-3xl bg-card p-6">
              <p role="alert" className="font-semibold text-destructive">{text.error(catalog.error)}</p>
              <Button variant="outline" onClick={() => catalog.refetch()}>{t('تلاش دوباره', 'Try again')}</Button>
            </div>
          )}
          {catalog.data && locations.length === 0 && (
            <p>{t('الان پلنی برای فروش نیست. به پشتیبانی پیام دهید.', 'No plans are on sale right now. Please contact support.')}</p>
          )}

          {locations.length > 1 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">{t('لوکیشن', 'Location')}</h2>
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
            <ProductList
              products={products}
              selected={productCode}
              onSelect={(code) => {
                setProductCode(code);
                setSheetOpen(true);
              }}
            />
          )}
        </div>

        {isDesktop && products.length > 0 && (
          <aside className="sticky top-28 rounded-3xl bg-card p-7">
            <h2 className="mb-5 text-xl font-bold">{t('سفارش شما', 'Your order')}</h2>
            {checkout ?? <p className="text-muted-foreground">{t('یکی از حجم‌ها را انتخاب کنید.', 'Choose one of the plans.')}</p>}
          </aside>
        )}
      </div>

      {!isDesktop && (
        <Drawer open={sheetOpen && product !== null} onOpenChange={setSheetOpen}>
          <DrawerContent aria-describedby={undefined}>
            <div className="overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
              <div className="mx-auto max-w-lg space-y-5">
                <DrawerTitle className="text-xl font-bold">{t('سفارش شما', 'Your order')}</DrawerTitle>
                {checkout}
              </div>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </ShopLayout>
  );
};

export default Shop;
