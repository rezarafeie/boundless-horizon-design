import { useState } from 'react';
import { ServiceUsage } from '@/components/shop/ServiceDetails';
import { useShopText } from '@/components/shop/shopText';

const GB = 1024 ** 3;

const STEPS: { fa: [string, string]; en: [string, string] }[] = [
  {
    fa: ['حجم را انتخاب کنید', 'یک شماره موبایل یا ایمیل کافی است. حساب ساختن لازم نیست.'],
    en: ['Pick your data', 'A mobile number or email is enough. There is no account to create.'],
  },
  {
    fa: ['آنلاین بپردازید', 'سرویس همان لحظه ساخته می‌شود و صفحه‌ی اختصاصی خودتان را می‌گیرید.'],
    en: ['Pay online', 'Your service is created on the spot, with a private page of its own.'],
  },
  {
    fa: ['لینک را به برنامه بدهید', 'با یک دکمه به Hiddify یا v2rayNG اضافه می‌شود. وصل شوید.'],
    en: ['Add the link to your app', 'One button hands it to Hiddify or v2rayNG. Connect and go.'],
  },
];

/** The three steps, next to the page a customer gets at the end of them. */
export const AfterPurchase = () => {
  const { t, number } = useShopText();
  const [sample] = useState(() => ({
    status: 'active',
    limitBytes: 50 * GB,
    usedBytes: 13.6 * GB,
    expiresAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
    subscriptionUrl: null,
    links: [],
  }));

  return (
    <section className="bg-petrol py-16 text-white lg:py-28">
      <div className="wrap grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20">
        <div className="space-y-9">
          <h2 className="title">{t('از انتخاب تا اتصال، سه قدم', 'Three steps to connected')}</h2>
          <ol className="space-y-7">
            {STEPS.map(({ fa, en }, index) => (
              <li key={en[0]} className="reveal flex gap-5">
                <span className="w-9 shrink-0 font-display text-4xl font-black leading-none text-aqua">{number(index + 1)}</span>
                <div>
                  <h3 className="text-xl font-bold leading-snug">{t(fa[0], en[0])}</h3>
                  <p className="mt-1 text-white/75">{t(fa[1], en[1])}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <figure className="reveal space-y-4">
          <div className="rounded-[2rem] bg-card p-5 text-card-foreground sm:p-8">
            <ServiceUsage live={sample} />
          </div>
          <figcaption className="text-center text-sm text-white/75">
            {t('نمونه‌ی صفحه‌ی سرویس: مصرف زنده، روزهای مانده و تمدید', 'A sample service page: live usage, days left and renewal')}
          </figcaption>
        </figure>
      </div>
    </section>
  );
};
