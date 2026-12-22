import { useShopText } from '@/components/shop/shopText';

const FACTS: { fa: [string, string]; en: [string, string] }[] = [
  {
    fa: ['آی‌پی ثابت', 'آدرس شما وسط کار عوض نمی‌شود. برای حساب‌ها و سایت‌هایی که به تغییر آی‌پی حساس‌اند.'],
    en: ['A fixed IP', 'Your address doesn’t change mid-session, which matters for accounts and sites that watch for it.'],
  },
  {
    fa: ['بدون لاگ', 'فعالیت شما در اینترنت ثبت و نگهداری نمی‌شود.'],
    en: ['No logs', 'What you do online is not recorded or kept.'],
  },
  {
    fa: ['تمدید روی همان لینک', 'سرویس تمدید می‌شود و لینک اتصال همان می‌ماند. لازم نیست چیزی را دوباره تنظیم کنید.'],
    en: ['Renew on the same link', 'Your connection link stays the same after renewal, so there is nothing to set up again.'],
  },
  {
    fa: ['هشدار در تلگرام', 'سرویس را به ربات وصل کنید تا قبل از تمام شدن حجم یا زمان خبرتان کند.'],
    en: ['Alerts in Telegram', 'Connect the service to our bot and it tells you before your data or time runs out.'],
  },
];

export const Facts = () => {
  const { t } = useShopText();
  return (
    <section className="wrap py-14 lg:py-28">
      <dl>
        {FACTS.map(({ fa, en }) => (
          <div key={en[0]} className="border-line reveal grid gap-1 py-6 first:border-0 lg:grid-cols-2 lg:items-baseline lg:gap-20 lg:py-10">
            <dt className="title">{t(fa[0], en[0])}</dt>
            <dd className="text-muted-foreground lg:text-lg">{t(fa[1], en[1])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
