import { useQuery } from '@tanstack/react-query';
import { Clock, CloudOff, LifeBuoy, Send } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { List, Row } from '@/components/app/List';
import { Notice } from '@/components/app/Notice';
import { Page } from '@/components/app/Page';
import { ConnectTelegram } from '@/components/shop/ConnectTelegram';
import { RenewRow } from '@/components/shop/RenewPanel';
import { CopyRow, ServiceDetails } from '@/components/shop/ServiceDetails';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { BOT_URL, SUPPORT_URL } from '@/lib/links';
import { shopApi, ShopApiError, type ShopOrder as Order } from '@/services/shopApi';

const IN_PROGRESS: Order['status'][] = ['paid', 'fulfilling'];

const ShopOrder = () => {
  const { token = '' } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const text = useShopText();
  const { t } = text;

  // Zarinpal adds its own parameters on the way back. The server asks the bank
  // itself, so they are only noise in a link the customer may keep.
  useEffect(() => {
    if (search) navigate(`/shop/order/${token}`, { replace: true });
  }, [search, token, navigate]);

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

  const title = order && {
    pending: t('پرداخت انجام نشده است', 'Not paid yet'),
    paid: t('در حال آماده‌سازی سرویس', 'Preparing your service'),
    fulfilling: t('در حال آماده‌سازی سرویس', 'Preparing your service'),
    done: order.kind === 'new' ? t('سرویس شما آماده است', 'Your service is ready') : t('سرویس شما تمدید شد', 'Your service is renewed'),
    needs_review: t('پرداخت شما ثبت شد', 'Your payment is recorded'),
  }[order.status];

  const done = order?.status === 'done';

  return (
    <Page title={done ? title! : t('سفارش', 'Order')} back="/renewal">
      {isLoading && <Notice title={t('در حال بررسی پرداخت…', 'Checking your payment…')} />}
      {error && !order && (
        <Notice
          icon={CloudOff}
          title={text.error(error)}
          actions={<Button size="lg" variant="outline" onClick={() => refetch()}>{t('تلاش دوباره', 'Try again')}</Button>}
        />
      )}

      {order?.status === 'pending' && (
        <Notice
          icon={Clock}
          title={title!}
          actions={(
            <>
              <Button size="lg" onClick={() => refetch()} disabled={isFetching}>{t('بررسی دوباره', 'Check again')}</Button>
              <Button size="lg" variant="ghost" asChild>
                <Link to={order.kind === 'new' ? '/' : '/renewal'}>{t('شروع دوباره', 'Start over')}</Link>
              </Button>
            </>
          )}
        >
          {t(
            'بانک هنوز این پرداخت را تأیید نکرده است. اگر پول از حسابتان کم شده، چند دقیقه بعد دوباره بررسی کنید.',
            'The bank has not confirmed this payment. If you were charged, check again in a few minutes.',
          )}
        </Notice>
      )}
      {order && IN_PROGRESS.includes(order.status) && (
        <Notice title={title!}>{t('پرداخت شما رسید. این صفحه خودش به‌روز می‌شود.', 'We have your payment. This page updates by itself.')}</Notice>
      )}
      {order?.status === 'needs_review' && (
        <Notice
          icon={LifeBuoy}
          title={title!}
          actions={(
            <Button size="lg" asChild>
              <a href={SUPPORT_URL} target="_blank" rel="noreferrer">{t('پیام به پشتیبانی', 'Message support')}</a>
            </Button>
          )}
        >
          {t(
            'پول شما رسیده، ولی سرویس خودکار آماده نشد. با شماره‌ی سفارش به پشتیبانی پیام دهید تا کامل شود.',
            'We have your payment, but the service was not set up automatically. Send support your order number and they will finish it.',
          )}
        </Notice>
      )}

      {order && done && (
        <>
          {order.service ? (
            <ServiceDetails service={order.service}>
              {order.service.renewalLocationCode && (
                <RenewRow
                  target={{ orderToken: token }}
                  locationCode={order.service.renewalLocationCode}
                  serviceName={order.service.username}
                />
              )}
            </ServiceDetails>
          ) : (
            <p className="py-6 text-center text-muted-foreground">
              {t('جزئیات سرویس الان در دسترس نیست. کمی بعد صفحه را تازه کنید.', 'Service details are not available right now. Refresh in a little while.')}
            </p>
          )}
          <List>
            <CopyRow
              label={t('کپی لینک همین صفحه', 'Copy the link to this page')}
              hint={t(
                'نگهش دارید: با آن مصرف را می‌بینید و تمدید می‌کنید. آن را به کسی ندهید.',
                'Keep it to see your usage and to renew. Don’t share it.',
              )}
              value={`${window.location.origin}/shop/order/${token}`}
            />
          </List>
          {canConnect && (
            <ConnectTelegram orderToken={token} connectUrl={order.telegram!.connectUrl} onConnected={() => refetch()} />
          )}
          {order.telegram?.connected && (
            <List title={t('تلگرام', 'Telegram')}>
              <Row
                icon={Send}
                label={t('به تلگرام وصل است', 'Connected to Telegram')}
                hint={t('هشدارها و مدیریت سرویس در ربات', 'Alerts and management are in the bot')}
                href={BOT_URL}
              />
            </List>
          )}
        </>
      )}

      {order && (
        <List title={t('جزئیات سفارش', 'Order details')}>
          <Row label={t('شماره سفارش', 'Order number')} end={<bdi className="text-muted-foreground">{order.orderNumber}</bdi>} />
          <Row label={t('پلن', 'Plan')} end={<span className="text-muted-foreground">{text.volume(order.volumeGb)} · {text.days(order.days)}</span>} />
          <Row label={t('لوکیشن', 'Location')} end={<bdi className="text-muted-foreground">{order.location}</bdi>} />
          <Row label={t('مبلغ', 'Amount')} end={<span className="text-muted-foreground">{text.price(order.priceToman)}</span>} />
          {order.reference && (
            <Row label={t('کد پیگیری بانک', 'Bank reference')} end={<bdi className="text-muted-foreground">{order.reference}</bdi>} />
          )}
        </List>
      )}
    </Page>
  );
};

export default ShopOrder;
