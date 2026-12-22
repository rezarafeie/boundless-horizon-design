import { useQueries } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MobileBar } from '@/components/app/MobileBar';
import { ServiceUsage } from '@/components/shop/ServiceDetails';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { type SavedOrder, shopApi } from '@/services/shopApi';

// Newest first. A few, because the latest may be a payment that was never finished.
const LOOKED_AT = 3;

/** What a returning customer opens the app for: how much is left. Stands in for the hero on phones. */
export const MyService = ({ orders }: { orders: SavedOrder[] }) => {
  const { t } = useShopText();
  const shown = orders.slice(0, LOOKED_AT);
  const results = useQueries({
    queries: shown.map(({ token }) => ({ queryKey: ['shop', 'order', token], queryFn: () => shopApi.order(token), retry: 1 })),
  });
  const loading = results.some((result) => result.isLoading);
  const ready = results.findIndex((result) => result.data?.service?.live);
  const service = results[ready]?.data?.service;
  const page = `/shop/order/${shown[Math.max(ready, 0)].token}`;
  const title = t('سرویس شما', 'Your service');

  return (
    <>
      <MobileBar title={title} />
      <section className="wrap space-y-5">
        <h1 className="title">{title}</h1>
        {loading && !service ? <div className="skeleton h-64" /> : (
          <div className="dark space-y-6 rounded-[2rem] bg-petrol p-5 text-white [--muted:197_50%_24%]">
            {service?.live ? <ServiceUsage live={service.live} /> : (
              <p>{t('وضعیت آخرین سفارشتان را در صفحه‌ی خودش ببینید.', 'See where your last order stands on its own page.')}</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button size="lg" variant="aqua" className="px-3" asChild>
                <Link to={page}>{service ? t('اتصال و تمدید', 'Connect or renew') : t('دیدن سفارش', 'See the order')}</Link>
              </Button>
              <Button size="lg" variant="outline" className="border-white/30 px-3" asChild>
                <Link to="/renewal">{t('همه‌ی سرویس‌ها', 'All services')}</Link>
              </Button>
            </div>
          </div>
        )}
      </section>
    </>
  );
};
