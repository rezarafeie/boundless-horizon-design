import { Copy, QrCode, Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { renderSVG } from 'uqr';
import { RingGauge } from '@/components/brand/BorderRing';
import type { ShopServiceDetail } from '@/services/shopApi';
import { OpenInApp } from './OpenInApp';
import { useShopText } from './shopText';

const GB = 1024 ** 3;
const DAY = 24 * 60 * 60 * 1000;
const LOW = 0.15;

const STATUS: Record<string, [fa: string, en: string]> = {
  active: ['فعال', 'Active'],
  on_hold: ['در انتظار اولین اتصال', 'Starts on first connection'],
  limited: ['حجم تمام شده', 'Out of data'],
  expired: ['زمان تمام شده', 'Expired'],
  disabled: ['غیرفعال', 'Disabled'],
};

export const CopyField = ({ label, value, qr }: { label: string; value: string; qr?: boolean }) => {
  const { t } = useShopText();
  const [showQr, setShowQr] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t('کپی شد', 'Copied'));
    } catch {
      toast.error(t('کپی نشد. متن را دستی انتخاب کنید.', 'Could not copy. Select the text instead.'));
    }
  };
  const action = 'flex h-12 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-secondary active:bg-secondary [&_svg]:h-5 [&_svg]:w-5';
  return (
    <div className="space-y-2">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center rounded-2xl bg-muted p-1 ps-4 text-foreground">
        <code dir="ltr" className="min-w-0 flex-1 truncate text-left font-sans text-sm">{value}</code>
        {qr && (
          <button type="button" className={action} aria-expanded={showQr} aria-label={t('کد QR', 'QR code')} onClick={() => setShowQr(!showQr)}>
            <QrCode />
          </button>
        )}
        {'share' in navigator && !qr && (
          <button
            type="button"
            className={action}
            aria-label={t('فرستادن', 'Share')}
            // Rejects when the customer closes the share sheet, which is no error.
            onClick={() => navigator.share({ url: value }).catch(() => undefined)}
          >
            <Share2 />
          </button>
        )}
        <button type="button" className={action} aria-label={t('کپی', 'Copy')} onClick={copy}><Copy /></button>
      </div>
      {showQr && (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-white p-5 text-petrol">
          <div className="w-full max-w-60" dangerouslySetInnerHTML={{ __html: renderSVG(value, { border: 1 }) }} />
          <p className="text-center text-sm">{t('با برنامه‌ی اتصال روی دستگاه دیگر اسکن کنید.', 'Scan it with the VPN app on another device.')}</p>
        </div>
      )}
    </div>
  );
};

/** How much of the service is left: the ring, the state and the days. */
export const ServiceUsage = ({ live }: { live: NonNullable<ShopServiceDetail['live']> }) => {
  const { t, number, date, gigabytes } = useShopText();
  const used = live.usedBytes ?? 0;
  const left = live.limitBytes ? Math.max(0, live.limitBytes - used) : null;
  const level = left === null ? null : left / live.limitBytes!;
  const status = live.status && STATUS[live.status];
  const daysLeft = live.expiresAt && Math.max(0, Math.ceil((Date.parse(live.expiresAt) - Date.now()) / DAY));

  return (
    <div className="flex items-center gap-5 sm:gap-8">
      <div className="w-36 shrink-0 sm:w-44">
        <RingGauge value={level} low={level !== null && level < LOW}>
          <span className="gauge-number font-display text-3xl font-extrabold leading-tight sm:text-4xl">{number((left ?? used) / GB, 1)}</span>
          <span className="text-sm text-muted-foreground">
            {left === null ? t(`${gigabytes} مصرف`, `${gigabytes} used`) : t(`${gigabytes} مانده`, `${gigabytes} left`)}
          </span>
        </RingGauge>
      </div>
      <div className="min-w-0 space-y-1">
        {status && <p className="text-lg font-bold sm:text-xl">{t(...status)}</p>}
        <p className="text-muted-foreground">
          {live.expiresAt
            ? t(`${number(Number(daysLeft))} روز مانده، تا ${date(live.expiresAt)}`, `${number(Number(daysLeft))} days left, until ${date(live.expiresAt)}`)
            : t('بدون تاریخ پایان', 'No end date')}
        </p>
        {live.limitBytes !== null && live.limitBytes > 0 && (
          <p className="text-muted-foreground">
            {t(
              `${number(used / GB, 1)} از ${number(live.limitBytes / GB, 1)} ${gigabytes} مصرف شده`,
              `${number(used / GB, 1)} of ${number(live.limitBytes / GB, 1)} ${gigabytes} used`,
            )}
          </p>
        )}
      </div>
    </div>
  );
};

export const ServiceDetails = ({ service }: { service: ShopServiceDetail }) => {
  const { t, number } = useShopText();
  const { live } = service;
  if (!live) {
    return (
      <p className="text-muted-foreground">
        {t('سرور الان جواب نمی‌دهد. کمی بعد صفحه را تازه کنید.', 'The server is not answering. Refresh in a little while.')}
      </p>
    );
  }

  return (
    <div className="space-y-7">
      <ServiceUsage live={live} />
      {live.subscriptionUrl && (
        <>
          <OpenInApp url={live.subscriptionUrl} />
          <CopyField qr label={t('لینک اشتراک', 'Subscription link')} value={live.subscriptionUrl} />
        </>
      )}
      {!live.subscriptionUrl && live.links.map((link, index) => (
        <CopyField key={link} qr label={t(`کانفیگ ${number(index + 1)}`, `Config ${index + 1}`)} value={link} />
      ))}
    </div>
  );
};
