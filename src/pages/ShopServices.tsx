import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RenewPanel } from '@/components/shop/RenewPanel';
import { ServiceDetails } from '@/components/shop/ServiceDetails';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { TelegramLogin } from '@/components/shop/TelegramLogin';
import { Button } from '@/components/ui/button';
import { SUPPORT_URL } from '@/lib/links';
import { savedOrders, shopApi, ShopApiError, shopSession, type ShopServiceSummary } from '@/services/shopApi';
import { cn } from '@/lib/utils';

const ServiceCard = ({ session, service }: { session: string; service: ShopServiceSummary }) => {
  const { t, error } = useShopText();
  const [open, setOpen] = useState(false);
  const detail = useQuery({
    queryKey: ['shop', 'service', service.invoiceId],
    queryFn: () => shopApi.service(session, service.invoiceId),
    enabled: open,
  });

  return (
    <li className="rounded-3xl bg-card">
      <button
        type="button"
        className="flex w-full items-center gap-4 rounded-3xl p-5 text-start sm:px-7"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-bold"><bdi>{service.username}</bdi></span>
          <span className="block text-sm text-muted-foreground">
            {service.productName} · {service.location}
          </span>
          {service.ended && <span className="block text-sm font-semibold text-warn">{t('تمام شده', 'Ended')}</span>}
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div className="space-y-7 px-5 pb-6 sm:px-7">
          {detail.isLoading && <div role="status" aria-label={t('در حال دریافت…', 'Loading…')} className="skeleton h-40" />}
          {detail.error && <p role="alert" className="font-semibold text-destructive">{error(detail.error)}</p>}
          {detail.data && (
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
        </div>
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
      title={t('سرویس‌های من', 'My services')}
      intro={t('مصرف سرویس را ببینید، لینک اتصال را بردارید یا تمدید کنید.', 'See your usage, get your connection link, or renew.')}
    >
      {orders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t('سفارش‌های این مرورگر', 'Orders from this browser')}</h2>
          <ul className="divide-y overflow-hidden rounded-3xl bg-card">
            {orders.map((order) => (
              <li key={order.token}>
                <Link to={`/shop/order/${order.token}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-secondary/60 active:bg-secondary sm:px-6">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold"><bdi>{order.label}</bdi></span>
                    <span className="block text-sm text-muted-foreground">{date(order.createdAt)}</span>
                  </span>
                  <ChevronLeft className="h-5 w-5 shrink-0 text-muted-foreground ltr:rotate-180" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {loggedOut && catalog.data?.guestAllowed && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t('بدون تلگرام خرید کرده‌اید؟', 'Bought without Telegram?')}</h2>
          <p className="text-muted-foreground">
            {t(
              'لینک صفحه‌ی سفارش را باز کنید و همان‌جا تمدید کنید. اگر لینک را ندارید، شماره موبایل یا ایمیل خریدتان را به ',
              'Open the link to your order page and renew there. If you lost it, send the mobile number or email you used to ',
            )}
            <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand underline underline-offset-4">
              {t('پشتیبانی', 'support')}
            </a>
            {t(' بدهید.', '.')}
          </p>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('سرویس‌های خریداری‌شده با تلگرام', 'Services on your Telegram account')}</h2>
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
        {loggedOut && (
          <div className="rounded-3xl bg-card p-5 sm:p-7"><TelegramLogin onLogin={setSession} /></div>
        )}
        {!loggedOut && services.isLoading && <div role="status" aria-label={t('در حال دریافت…', 'Loading…')} className="skeleton h-24" />}
        {!loggedOut && services.error && <p role="alert" className="text-destructive">{error(services.error)}</p>}
        {!loggedOut && services.data?.services.length === 0 && (
          <p>
            {t('سرویس فعالی ندارید. ', 'You have no services. ')}
            <Link to="/subscription" className="font-semibold text-brand underline underline-offset-4">{t('خرید سرویس', 'Buy a plan')}</Link>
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
