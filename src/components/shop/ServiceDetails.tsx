import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { ShopServiceDetail } from '@/services/shopApi';
import { useShopText } from './shopText';

const GB = 1024 ** 3;

const STATUS: Record<string, [fa: string, en: string]> = {
  active: ['فعال', 'Active'],
  on_hold: ['در انتظار اولین اتصال', 'Starts on first connection'],
  limited: ['حجم تمام شده', 'Out of data'],
  expired: ['زمان تمام شده', 'Expired'],
  disabled: ['غیرفعال', 'Disabled'],
};

export const CopyField = ({ label, value }: { label: string; value: string }) => {
  const { t } = useShopText();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t('کپی شد', 'Copied'));
    } catch {
      toast.error(t('کپی نشد. متن را دستی انتخاب کنید.', 'Could not copy. Select the text instead.'));
    }
  };
  return (
    <div className="space-y-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-2">
        <code dir="ltr" className="min-w-0 flex-1 truncate text-left text-sm">{value}</code>
        <Button type="button" size="icon" variant="ghost" onClick={copy} aria-label={t('کپی', 'Copy')}>
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export const ServiceDetails = ({ service }: { service: ShopServiceDetail }) => {
  const { t, number, date } = useShopText();
  const { live } = service;
  if (!live) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('سرور الان جواب نمی‌دهد. کمی بعد صفحه را تازه کنید.', 'The server is not answering. Refresh in a little while.')}
      </p>
    );
  }
  const used = live.usedBytes ?? 0;
  const status = live.status && STATUS[live.status];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {status && <span>{t(...status)}</span>}
        <span>{live.expiresAt ? t(`تا ${date(live.expiresAt)}`, `Until ${date(live.expiresAt)}`) : t('بدون تاریخ پایان', 'No end date')}</span>
      </div>
      <div className="space-y-1">
        {live.limitBytes ? <Progress value={Math.min(100, (used / live.limitBytes) * 100)} /> : null}
        <p className="text-sm text-muted-foreground">
          {live.limitBytes
            ? t(`${number(used / GB, 1)} از ${number(live.limitBytes / GB, 1)} گیگابایت مصرف شده`, `${number(used / GB, 1)} of ${number(live.limitBytes / GB, 1)} GB used`)
            : t(`${number(used / GB, 1)} گیگابایت مصرف شده`, `${number(used / GB, 1)} GB used`)}
        </p>
      </div>
      {live.subscriptionUrl && <CopyField label={t('لینک اشتراک', 'Subscription link')} value={live.subscriptionUrl} />}
      {!live.subscriptionUrl && live.links.map((link, index) => (
        <CopyField key={link} label={t(`کانفیگ ${number(index + 1)}`, `Config ${index + 1}`)} value={link} />
      ))}
    </div>
  );
};
