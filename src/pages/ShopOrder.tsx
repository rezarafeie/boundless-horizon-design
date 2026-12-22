import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ConnectTelegram } from '@/components/shop/ConnectTelegram';
import { RenewPanel } from '@/components/shop/RenewPanel';
import { CopyField, ServiceDetails } from '@/components/shop/ServiceDetails';
import { ShopLayout, SUPPORT_URL } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { shopApi, ShopApiError, type ShopOrder as Order } from '@/services/shopApi';

const IN_PROGRESS: Order['status'][] = ['paid', 'fulfilling'];

const ShopOrder = () => {
  const { token = '' } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const text = useShopText();
  const { t } = text;
  const [renewing, setRenewing] = useState(false);

  // Zarinpal adds its own parameters on the way back. The server asks the bank
  // itself, so they are only noise in a link the customer may keep.
  useEffect(() => {
    if (search) navigate(`/shop/order/${token}`, { replace: true });
  }, [search, token, navigate]);
  useEffect(() => setRenewing(false), [token]);

  const { data: order, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['shop', 'order', token],
    queryFn: () => shopApi.order(token),
    retry: (count, failure) => !(failure instanceof ShopApiError && failure.message === 'not_found') && count < 3,
    refetchInterval: (query) => (query.state.data && IN_PROGRESS.includes(query.state.data.status) ? 5000 : false),
  });

  // The customer connects in the Telegram app and then comes back here.
  const canConnect = order?.telegram?.connected === false;
  useEffect(() => {
    if (!canConnect) return;
    const check = () => { if (document.visibilityState === 'visible') refetch(); };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [canConnect, refetch]);

  const title = !order
    ? t('سفارش', 'Order')
    : {
      pending: t('پرداخت انجام نشده است', 'Not paid yet'),
      paid: t('در حال آماده‌سازی سرویس', 'Preparing your service'),
      fulfilling: t('در حال آماده‌سازی سرویس', 'Preparing your service'),
      done: order.kind === 'new' ? t('سرویس شما آماده است', 'Your service is ready') : t('سرویس شما تمدید شد', 'Your service is renewed'),
      needs_review: t('پرداخت شما ثبت شد', 'Your payment is recorded'),
    }[order.status];

  return (
    <ShopLayout title={title}>
      {isLoading && <p className="text-muted-foreground">{t('در حال بررسی پرداخت…', 'Checking your payment…')}</p>}
      {error && !order && (
        <div className="space-y-3">
          <p role="alert" className="text-destructive">{text.error(error)}</p>
          <Button variant="outline" onClick={() => refetch()}>{t('تلاش دوباره', 'Try again')}</Button>
        </div>
      )}

      {order && (
        <>
          {order.status === 'pending' && (
            <div className="space-y-4">
              <p>{t(
                'بانک هنوز این پرداخت را تأیید نکرده است. اگر پول از حسابتان کم شده، چند دقیقه بعد دوباره بررسی کنید.',
                'The bank has not confirmed this payment. If you were charged, check again in a few minutes.',
              )}</p>
              <div className="flex gap-2">
                <Button onClick={() => refetch()} disabled={isFetching}>{t('بررسی دوباره', 'Check again')}</Button>
                <Button variant="outline" asChild>
                  <Link to={order.kind === 'new' ? '/subscription' : '/renewal'}>{t('شروع دوباره', 'Start over')}</Link>
                </Button>
              </div>
            </div>
          )}
          {IN_PROGRESS.includes(order.status) && (
            <p>{t('پرداخت شما رسید. این صفحه خودش به‌روز می‌شود.', 'We have your payment. This page updates by itself.')}</p>
          )}
          {order.status === 'needs_review' && (
            <div className="space-y-4">
              <p>{t(
                'پول شما رسیده، ولی سرویس خودکار آماده نشد. با شماره‌ی سفارش به پشتیبانی پیام دهید تا کامل شود.',
                'We have your payment, but the service was not set up automatically. Send support your order number and they will finish it.',
              )}</p>
              <Button asChild>
                <a href={SUPPORT_URL} target="_blank" rel="noreferrer">{t('پیام به پشتیبانی', 'Message support')}</a>
              </Button>
            </div>
          )}
          {order.status === 'done' && (
            <section className="space-y-5 rounded-lg border bg-card p-5">
              {order.service ? <ServiceDetails service={order.service} /> : (
                <p className="text-sm text-muted-foreground">
                  {t('جزئیات سرویس الان در دسترس نیست. کمی بعد صفحه را تازه کنید.', 'Service details are not available right now. Refresh in a little while.')}
                </p>
              )}
            </section>
          )}
          {canConnect && (
            <ConnectTelegram orderToken={token} connectUrl={order.telegram!.connectUrl} onConnected={() => refetch()} />
          )}
          {order.telegram?.connected && (
            <p className="text-sm text-muted-foreground">
              {t('این سرویس به تلگرام وصل است. هشدارها و مدیریت آن در ', 'This service is connected to Telegram. Its alerts and management are in ')}
              <a href="https://t.me/getbnbot" target="_blank" rel="noreferrer" className="text-primary underline">{t('ربات', 'the bot')}</a>
              {t(' است.', '.')}
            </p>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">{t('شماره سفارش', 'Order number')}</dt>
            <dd><bdi>{order.orderNumber}</bdi></dd>
            <dt className="text-muted-foreground">{t('پلن', 'Plan')}</dt>
            <dd>{order.productName} · {order.location}</dd>
            <dt className="text-muted-foreground">{t('مبلغ', 'Amount')}</dt>
            <dd>{text.price(order.priceToman)}</dd>
            {order.reference && (
              <>
                <dt className="text-muted-foreground">{t('کد پیگیری بانک', 'Bank reference')}</dt>
                <dd><bdi>{order.reference}</bdi></dd>
              </>
            )}
          </dl>

          {order.status === 'done' && (
            <>
              <div className="space-y-2">
                <CopyField label={t('لینک همین صفحه', 'Link to this page')} value={`${window.location.origin}/shop/order/${token}`} />
                <p className="text-sm text-muted-foreground">
                  {t(
                    'این لینک را نگه دارید: با آن مصرف را می‌بینید و تمدید می‌کنید. آن را به کسی ندهید.',
                    'Keep this link: use it to see your usage and to renew. Don’t share it.',
                  )}
                </p>
              </div>
              {order.service?.renewalLocationCode && (renewing ? (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold">{t('تمدید', 'Renew')}</h2>
                  <RenewPanel
                    target={{ orderToken: token }}
                    locationCode={order.service.renewalLocationCode}
                    serviceName={order.service.username}
                  />
                </section>
              ) : (
                <Button variant="outline" onClick={() => setRenewing(true)}>{t('تمدید این سرویس', 'Renew this service')}</Button>
              ))}
            </>
          )}
        </>
      )}
    </ShopLayout>
  );
};

export default ShopOrder;
