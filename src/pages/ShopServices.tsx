import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RenewPanel } from '@/components/shop/RenewPanel';
import { ServiceDetails } from '@/components/shop/ServiceDetails';
import { ShopLayout, SUPPORT_URL } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { TelegramLogin } from '@/components/shop/TelegramLogin';
import { Button } from '@/components/ui/button';
import { savedOrders, shopApi, ShopApiError, shopSession, type ShopServiceSummary } from '@/services/shopApi';

const ServiceCard = ({ session, service }: { session: string; service: ShopServiceSummary }) => {
  const { t, error } = useShopText();
  const [open, setOpen] = useState(false);
  const detail = useQuery({
    queryKey: ['shop', 'service', service.invoiceId],
    queryFn: () => shopApi.service(session, service.invoiceId),
    enabled: open,
  });

  return (
    <li className="space-y-5 rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold"><bdi>{service.username}</bdi></p>
          <p className="text-sm text-muted-foreground">
            {service.productName} · {service.location}
            {service.ended && ` · ${t('تمام شده', 'Ended')}`}
          </p>
        </div>
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t('بستن', 'Close') : t('جزئیات و تمدید', 'Details and renewal')}
        </Button>
      </div>
      {open && detail.isLoading && <p className="text-sm text-muted-foreground">{t('در حال دریافت…', 'Loading…')}</p>}
      {open && detail.error && <p role="alert" className="text-sm text-destructive">{error(detail.error)}</p>}
      {open && detail.data && (
        <>
          <ServiceDetails service={detail.data} />
          {detail.data.renewalLocationCode ? (
            <div className="space-y-3">
              <h3 className="font-semibold">{t('تمدید', 'Renew')}</h3>
              <RenewPanel
                target={{ session, invoiceId: service.invoiceId }}
                locationCode={detail.data.renewalLocationCode}
                serviceName={service.username}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('این سرویس از سایت قابل تمدید نیست. به پشتیبانی پیام دهید.', 'This service can’t be renewed here. Please contact support.')}
            </p>
          )}
        </>
      )}
    </li>
  );
};

const ShopServices = () => {
  const { t, error, date } = useShopText();
  const [session, setSession] = useState(shopSession.get);
  const [orders] = useState(savedOrders.list);
  const services = useQuery({
    queryKey: ['shop', 'services', session],
    queryFn: () => shopApi.myServices(session!),
    enabled: session !== null,
    retry: (count, failure) => !(failure instanceof ShopApiError && failure.message === 'login_required') && count < 3,
  });
  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const loggedOut = !session || (services.error instanceof ShopApiError && services.error.message === 'login_required');

  return (
    <ShopLayout
      title={t('سرویس‌های من و تمدید', 'My services and renewal')}
      intro={t('مصرف سرویس را ببینید، لینک اتصال را بردارید یا تمدید کنید.', 'See your usage, get your connection link, or renew.')}
    >
      {orders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t('سفارش‌های این مرورگر', 'Orders from this browser')}</h2>
          <ul className="divide-y rounded-lg border bg-card">
            {orders.map((order) => (
              <li key={order.token}>
                <Link to={`/shop/order/${order.token}`} className="flex justify-between gap-3 p-4 hover:bg-muted/50">
                  <span>{order.label}</span>
                  <span className="text-sm text-muted-foreground">{date(order.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {loggedOut && catalog.data?.guestAllowed && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t('بدون تلگرام خرید کرده‌اید؟', 'Bought without Telegram?')}</h2>
          <p className="text-muted-foreground">
            {t(
              'لینک صفحه‌ی سفارش را باز کنید و همان‌جا تمدید کنید. اگر لینک را ندارید، شماره موبایل یا ایمیل خریدتان را به ',
              'Open the link to your order page and renew there. If you lost it, send the mobile number or email you used to ',
            )}
            <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="text-primary underline">
              {t('پشتیبانی', 'support')}
            </a>
            {t(' بدهید.', '.')}
          </p>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('سرویس‌های خریداری‌شده با تلگرام', 'Services on your Telegram account')}</h2>
          {!loggedOut && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                shopSession.clear();
                setSession(null);
              }}
            >
              {t('خروج', 'Log out')}
            </Button>
          )}
        </div>
        {loggedOut && <TelegramLogin onLogin={setSession} />}
        {!loggedOut && services.isLoading && <p className="text-muted-foreground">{t('در حال دریافت…', 'Loading…')}</p>}
        {!loggedOut && services.error && <p role="alert" className="text-destructive">{error(services.error)}</p>}
        {!loggedOut && services.data?.services.length === 0 && (
          <p>
            {t('سرویس فعالی ندارید. ', 'You have no services. ')}
            <Link to="/subscription" className="text-primary underline">{t('خرید سرویس', 'Buy a plan')}</Link>
          </p>
        )}
        {!loggedOut && services.data && (
          <ul className="space-y-3">
            {services.data.services.map((service) => (
              <ServiceCard key={service.invoiceId} session={session!} service={service} />
            ))}
          </ul>
        )}
      </section>
    </ShopLayout>
  );
};

export default ShopServices;
