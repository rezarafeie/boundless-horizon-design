import { ArrowLeft, Globe, MapPin, Phone, Server } from 'lucide-react';
import { Bowl } from '@/components/brand/Bowl';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

const PHONE = 'tel:+982128427131';

/** The company's front page at `/`. It stands outside the shop, whose pages live under `/v3`. */
const Landing = () => {
  const { t } = useShopText();
  const { language, setLanguage } = useLanguage();
  const phone = t('۰۲۱ ۲۸۴۲ ۷۱۳۱', '+98 21 2842 7131');
  const address = t('تهران، محمودیه، خیابان سالار، پلاک ۵۷، واحد ۳', 'Unit 3, No. 57, Salar St., Mahmoudieh, Tehran');
  const icon = 'flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/[0.08] text-brand [&_svg]:h-6 [&_svg]:w-6';

  return (
    <div className="page-enter min-h-[100svh] overflow-x-clip px-4 pb-10">
      <header className="mx-auto flex h-20 max-w-5xl items-center justify-between">
        <span className="flex items-center gap-2 text-lg font-bold">
          <LogoMark />
          {t('شبکه بدون مرز', 'BNETS')}
        </span>
        <button
          type="button"
          lang={language === 'fa' ? 'en' : 'fa'}
          className="h-11 rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
          onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')}
        >
          {language === 'fa' ? 'English' : 'فارسی'}
        </button>
      </header>

      <main className="mx-auto max-w-5xl">
        <section className="flex flex-col items-center gap-10 py-8 text-center lg:flex-row-reverse lg:justify-between lg:py-20 lg:text-start">
          <div className="w-full lg:w-[26rem]" aria-hidden>
            <Bowl value={0.97}>
              <span className="text-[19cqw] font-semibold leading-none tracking-tight">www</span>
              <span className="mt-3 text-muted-foreground">{t('سایت شما', 'your site')}</span>
            </Bowl>
          </div>
          <div className="max-w-md space-y-5">
            <h1 className="text-4xl font-bold !leading-[1.35] lg:text-6xl">{t('میزبانی وب، بدون مرز', 'Web hosting without borders')}</h1>
            <p className="text-lg text-muted-foreground">
              {t(
                'شبکه بدون مرز خدمات هاستینگ و میزبانی وب ارائه می‌دهد. برای مشاوره و سفارش تماس بگیرید.',
                'BNETS provides hosting services for websites. Call us for advice and orders.',
              )}
            </p>
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <a href={PHONE}><Phone aria-hidden /><bdi dir="ltr">{phone}</bdi></a>
            </Button>
          </div>
        </section>

        <section aria-label={t('خدمات', 'Services')} className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-3 rounded-3xl bg-card p-6 lg:p-8">
            <span className={icon}><Server aria-hidden /></span>
            <h2 className="text-xl font-bold">{t('هاستینگ و میزبانی وب', 'Web hosting')}</h2>
            <p className="flex-1 text-muted-foreground">
              {t('جایی برای سایت شما روی اینترنت. نیازتان را بگویید تا راهنمایی‌تان کنیم.', 'A home for your site on the internet. Tell us what you need and we will advise you.')}
            </p>
            <Button variant="secondary" className="mt-2" asChild><a href={PHONE}>{t('تماس و سفارش', 'Call to order')}</a></Button>
          </div>
          <div className="flex flex-col items-start gap-3 rounded-3xl bg-card p-6 lg:p-8">
            <span className={icon}><Globe aria-hidden /></span>
            <h2 className="text-xl font-bold">{t('اینترنت بدون مرز', 'Boundless internet')}</h2>
            <p className="flex-1 text-muted-foreground">
              {t('برای گوشی و کامپیوتر. آنلاین می‌خرید و لینک اتصال همان لحظه می‌رسد.', 'For phones and computers. Buy online and get your connection link right away.')}
            </p>
            <Button variant="secondary" className="mt-2" asChild>
              <a href="/v3">{t('خرید و مدیریت سرویس', 'Buy or manage a service')}<ArrowLeft className="ltr:rotate-180" aria-hidden /></a>
            </Button>
          </div>
        </section>

        <section aria-labelledby="contact" className="mt-4 rounded-3xl bg-card p-6 lg:p-8">
          <h2 id="contact" className="mb-5 text-xl font-bold">{t('تماس با ما', 'Contact us')}</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            <a href={PHONE} className="flex items-center gap-4">
              <span className={icon}><Phone aria-hidden /></span>
              <span>
                <span className="block text-sm text-muted-foreground">{t('تلفن', 'Phone')}</span>
                <bdi dir="ltr" className="font-semibold">{phone}</bdi>
              </span>
            </a>
            <div className="flex items-center gap-4">
              <span className={icon}><MapPin aria-hidden /></span>
              <address className="not-italic">
                <span className="block text-sm text-muted-foreground">{t('آدرس', 'Address')}</span>
                <span className="font-semibold">{address}</span>
              </address>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Landing;
