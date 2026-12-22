import { useQuery } from '@tanstack/react-query';
import { Gauge, Send } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { List, Row } from '@/components/app/List';
import { Notice } from '@/components/app/Notice';
import { Page } from '@/components/app/Page';
import { Sheet } from '@/components/app/Sheet';
import { useShopText } from '@/components/shop/shopText';
import { TelegramLogin } from '@/components/shop/TelegramLogin';
import { Button } from '@/components/ui/button';
import { SUPPORT_URL } from '@/lib/links';
import { savedOrders, shopApi, ShopApiError, shopSession } from '@/services/shopApi';

const ShopServices = () => {
  const { t, error, date, planName } = useShopText();
  const [session, setSession] = useState(shopSession.get);
  const [orders] = useState(savedOrders.list);
  const [loginOpen, setLoginOpen] = useState(false);
  const services = useQuery({
    queryKey: ['shop', 'services', session],
    queryFn: () => shopApi.myServices(session!),
    enabled: session !== null,
    retry: (count, failure) => !(failure instanceof ShopApiError && failure.message === 'login_required') && count < 3,
  });
  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const loggedOut = !session || (services.error instanceof ShopApiError && services.error.message === 'login_required');
  const login = t('ورود با تلگرام', 'Log in with Telegram');

  return (
    <Page title={t('سرویس‌ها', 'Services')}>
      {loggedOut && orders.length === 0 && (
        <Notice
          icon={Gauge}
          title={t('هنوز سرویسی اینجا نیست', 'No services here yet')}
          actions={(
            <>
              <Button size="lg" asChild><Link to="/">{t('خرید سرویس', 'Buy a plan')}</Link></Button>
              <Button size="lg" variant="ghost" onClick={() => setLoginOpen(true)}>{login}</Button>
            </>
          )}
        >
          {t('اگر از ربات خرید کرده‌اید، با تلگرام وارد شوید.', 'If you bought in the bot, log in with Telegram.')}
        </Notice>
      )}

      {orders.length > 0 && (
        <List title={t('سفارش‌های این مرورگر', 'Orders from this browser')}>
          {orders.map((order) => (
            <Row key={order.token} to={`/shop/order/${order.token}`} label={<bdi>{planName(order.label)}</bdi>} hint={date(order.createdAt)} />
          ))}
        </List>
      )}

      {loggedOut && orders.length > 0 && (
        <List>
          <Row
            icon={Send}
            label={login}
            hint={t('برای دیدن سرویس‌هایی که از ربات خریده‌اید', 'To see the services you bought in the bot')}
            onClick={() => setLoginOpen(true)}
          />
        </List>
      )}

      {!loggedOut && (
        <List
          title={t('حساب تلگرام', 'Telegram account')}
          action={(
            <Button
              variant="ghost"
              size="sm"
              className="-me-3 font-normal text-muted-foreground"
              onClick={() => {
                shopSession.clear();
                setSession(null);
              }}
            >
              {t('خروج', 'Log out')}
            </Button>
          )}
        >
          {services.isLoading && <div role="status" aria-label={t('در حال دریافت…', 'Loading…')} className="skeleton h-28 rounded-none" />}
          {services.error && <Row label={<span role="alert" className="text-destructive">{error(services.error)}</span>} />}
          {services.data?.services.length === 0 && <Row to="/" label={t('سرویسی ندارید. خرید سرویس', 'You have no services. Buy a plan')} />}
          {services.data?.services.map((service) => (
            <Row
              key={service.invoiceId}
              to={`/service/${encodeURIComponent(service.invoiceId)}`}
              label={<bdi>{service.username}</bdi>}
              hint={(
                <>
                  <bdi>{planName(service.productName)}</bdi>
                  {service.ended && <span className="text-warn"> · {t('تمام شده', 'Ended')}</span>}
                </>
              )}
            />
          ))}
        </List>
      )}

      {loggedOut && catalog.data?.guestAllowed && (
        <p className="mx-auto max-w-[46ch] text-center text-sm text-muted-foreground">
          {t(
            'بدون تلگرام خریده‌اید و لینک سفارش را ندارید؟ شماره موبایل یا ایمیل خریدتان را به ',
            'Bought without Telegram and lost the order link? Send the mobile number or email you used to ',
          )}
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">{t('پشتیبانی', 'support')}</a>
          {t(' بدهید.', '.')}
        </p>
      )}

      <Sheet title={login} open={loginOpen} onOpenChange={setLoginOpen}>
        <TelegramLogin
          onLogin={(newSession) => {
            setSession(newSession);
            setLoginOpen(false);
          }}
        />
      </Sheet>
    </Page>
  );
};

export default ShopServices;
