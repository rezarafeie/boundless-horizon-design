import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router-dom';
import { Page } from '@/components/app/Page';
import { RenewRow } from '@/components/shop/RenewPanel';
import { ServiceDetails } from '@/components/shop/ServiceDetails';
import { useShopText } from '@/components/shop/shopText';
import { shopApi, ShopApiError, shopSession } from '@/services/shopApi';

/** A service of the Telegram account that is logged in. */
const ShopService = () => {
  const { invoiceId = '' } = useParams();
  const { t, error, planName } = useShopText();
  const session = shopSession.get();
  const { data: service, error: failure, isLoading } = useQuery({
    queryKey: ['shop', 'service', invoiceId],
    queryFn: () => shopApi.service(session!, invoiceId),
    enabled: session !== null,
    retry: (count, problem) => !(problem instanceof ShopApiError && problem.message === 'login_required') && count < 3,
  });
  if (!session) return <Navigate to="/renewal" replace />;

  return (
    <Page title={service?.username ?? t('سرویس', 'Service')} back="/renewal">
      {isLoading && <div role="status" aria-label={t('در حال دریافت…', 'Loading…')} className="skeleton h-64" />}
      {failure && <p role="alert" className="text-destructive">{error(failure)}</p>}
      {service && (
        <>
          <ServiceDetails service={service}>
            {service.renewalLocationCode && (
              <RenewRow target={{ session, invoiceId }} locationCode={service.renewalLocationCode} serviceName={service.username} />
            )}
          </ServiceDetails>
          <p className="text-center text-sm text-muted-foreground">
            <bdi>{planName(service.productName)}</bdi> · {service.location}
            {!service.renewalLocationCode && (
              <span className="block">{t('این سرویس از سایت قابل تمدید نیست. به پشتیبانی پیام دهید.', 'This service can’t be renewed here. Please contact support.')}</span>
            )}
          </p>
        </>
      )}
    </Page>
  );
};

export default ShopService;
