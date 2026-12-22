import { Check, Copy, Download, QrCode, Smartphone } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { renderSVG } from 'uqr';
import { List, Row } from '@/components/app/List';
import { Sheet } from '@/components/app/Sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ShopServiceDetail } from '@/services/shopApi';
import { useShopText } from '@/components/shop/shopText';
import { vpnApps } from '@/components/shop/vpnApps';

const GB = 1024 ** 3;
const DAY = 24 * 60 * 60 * 1000;
const LOW = 0.15;

type Live = NonNullable<ShopServiceDetail['live']>;

const STATUS: Record<string, [fa: string, en: string]> = {
  active: ['فعال', 'Active'],
  on_hold: ['در انتظار اولین اتصال', 'Starts on first connection'],
  limited: ['حجم تمام شده', 'Out of data'],
  expired: ['زمان تمام شده', 'Expired'],
  disabled: ['غیرفعال', 'Disabled'],
};

/** Gigabytes left; null when the service has no limit. */
export const gigabytesLeft = (live: Live) =>
  live.limitBytes ? Math.max(0, live.limitBytes - (live.usedBytes ?? 0)) / GB : null;

/** A row that copies a link. With `qr` it can also show the link to another device's camera. */
export const CopyRow = ({ label, hint, value, qr }: { label: string; hint?: string; value: string; qr?: boolean }) => {
  const { t } = useShopText();
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success(t('کپی شد', 'Copied'));
    } catch {
      // Without clipboard access the QR sheet and this message still show the link itself.
      toast.error(t('کپی نشد. متن را دستی انتخاب کنید.', 'Could not copy. Select the text instead.'), { description: value, duration: 20_000 });
    }
  };

  return (
    <div className="flex items-stretch">
      <div className="min-w-0 flex-1"><Row icon={copied ? Check : Copy} label={label} hint={hint} onClick={copy} /></div>
      {qr && (
        <>
          <button
            type="button"
            aria-label={t('کد QR', 'QR code')}
            className="flex w-14 shrink-0 items-center justify-center transition-colors hover:bg-foreground/[0.03] active:bg-foreground/[0.07]"
            onClick={() => setShowQr(true)}
          >
            <QrCode className="h-5 w-5" strokeWidth={1.7} />
          </button>
          <Sheet title={t('کد QR', 'QR code')} open={showQr} onOpenChange={setShowQr}>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-full max-w-64 rounded-3xl bg-white p-3" dangerouslySetInnerHTML={{ __html: renderSVG(value, { border: 1 }) }} />
              <p className="text-sm text-muted-foreground">{t('با برنامه‌ی اتصال روی دستگاه دیگر اسکن کنید.', 'Scan it with the VPN app on another device.')}</p>
            </div>
          </Sheet>
        </>
      )}
    </div>
  );
};

/** How much of the service is left: the number, the level and the days. */
const ServiceUsage = ({ live }: { live: Live }) => {
  const { t, number, date, gigabytes } = useShopText();
  const used = (live.usedBytes ?? 0) / GB;
  const left = gigabytesLeft(live);
  const level = left === null ? null : (left * GB) / live.limitBytes!;
  const status = live.status && STATUS[live.status];
  const daysLeft = live.expiresAt && Math.max(0, Math.ceil((Date.parse(live.expiresAt) - Date.now()) / DAY));

  return (
    <div className="space-y-6 pb-2 pt-6">
      <div className="text-center">
        <p className="flex items-baseline justify-center gap-2.5">
          <span className="big-number">{number(left ?? used, 1)}</span>
          <span className="text-xl text-muted-foreground">
            {left === null ? t(`${gigabytes} مصرف`, `${gigabytes} used`) : t(`${gigabytes} مانده`, `${gigabytes} left`)}
          </span>
        </p>
        <p className="mt-3 text-muted-foreground">
          {status && <span className="text-foreground">{t(...status)} · </span>}
          {live.expiresAt
            ? t(`${number(Number(daysLeft))} روز مانده، تا ${date(live.expiresAt)}`, `${number(Number(daysLeft))} days left, until ${date(live.expiresAt)}`)
            : t('بدون تاریخ پایان', 'No end date')}
        </p>
      </div>
      {level !== null && (
        <div className="mx-auto max-w-sm space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-foreground/[0.08]">
            <div className={cn('level h-full rounded-full', level < LOW ? 'bg-warn' : 'bg-brand')} style={{ width: `${level * 100}%` }} />
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {t(
              `${number(used, 1)} از ${number(live.limitBytes! / GB, 1)} ${gigabytes} مصرف شده`,
              `${number(used, 1)} of ${number(live.limitBytes! / GB, 1)} ${gigabytes} used`,
            )}
          </p>
        </div>
      )}
    </div>
  );
};

/** What a service offers its owner. `children` are more rows for the same list. */
export const ServiceDetails = ({ service, children }: { service: ShopServiceDetail; children?: ReactNode }) => {
  const { t, number } = useShopText();
  const [recommended, ...others] = vpnApps();
  const { live } = service;
  const url = live?.subscriptionUrl;

  return (
    <div className="space-y-6">
      {live ? <ServiceUsage live={live} /> : (
        <p className="py-6 text-center text-muted-foreground">
          {t('سرور الان جواب نمی‌دهد. کمی بعد صفحه را تازه کنید.', 'The server is not answering. Refresh in a little while.')}
        </p>
      )}
      {url && (
        <Button size="lg" className="mx-auto flex w-full max-w-sm" asChild>
          <a href={recommended.open(url)}>{t(`افزودن به ${recommended.name}`, `Add to ${recommended.name}`)}</a>
        </Button>
      )}
      <List>
        {url && others.map((app) => (
          <Row key={app.name} icon={Smartphone} label={t(`افزودن به ${app.name}`, `Add to ${app.name}`)} href={app.open(url)} />
        ))}
        {url && <CopyRow qr label={t('کپی لینک اتصال', 'Copy connection link')} value={url} />}
        {!url && live?.links.map((link, index) => (
          <CopyRow key={link} qr label={t(`کپی کانفیگ ${number(index + 1)}`, `Copy config ${index + 1}`)} value={link} />
        ))}
        {children}
        {live && (
          <Row
            icon={Download}
            label={t(`نصب ${recommended.name}`, `Install ${recommended.name}`)}
            hint={t('اگر برنامه را هنوز ندارید', 'If you don’t have the app yet')}
            href={recommended.install}
          />
        )}
      </List>
    </div>
  );
};
