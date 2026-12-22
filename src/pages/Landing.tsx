import { ArrowLeft, Clapperboard, Cloud, CodeXml, MapPin, Phone } from 'lucide-react';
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
  const products = [
    {
      href: 'https://builder.bnets.co',
      Icon: CodeXml,
      name: t('سازنده بدون مرز', 'BNETS Builder'),
      text: t('سایت، اپ و کدنویسی با هوش مصنوعی. وایب کدینگ: شما می‌گویید، سازنده می‌سازد.', 'Websites, apps and code with AI. Vibe coding: you describe it, Builder makes it.'),
    },
    {
      href: 'https://studio.bnets.co',
      Icon: Clapperboard,
      name: t('استودیو بدون مرز', 'BNETS Studio'),
      text: t('ساخت ویدیو و عکس با هوش مصنوعی.', 'Videos and images made with AI.'),
    },
    {
      href: 'https://cloud.bnets.co',
      Icon: Cloud,
      name: t('ابر بدون مرز', 'BNETS Cloud'),
      text: t('بک‌اند برای سایت و اپ شما، با هوش مصنوعی.', 'A backend for your site or app, with AI.'),
    },
  ];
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
              <span className="text-[24cqw] font-semibold leading-none tracking-tight">AI</span>
              <span className="mt-3 text-muted-foreground">{t('هوش مصنوعی', 'for making things')}</span>
            </Bowl>
          </div>
          <div className="max-w-md space-y-5">
            <h1 className="text-4xl font-bold !leading-[1.35] lg:text-6xl lg:!leading-[1.3]">{t('با هوش مصنوعی بسازید، بدون مرز', 'Make it with AI, without borders')}</h1>
            <p className="text-lg text-muted-foreground">
              {t('سایت و اپ، ویدیو و عکس، و بک‌اند. هر کدام با ابزار خودش.', 'Sites and apps, videos and images, and backends. Each with its own tool.')}
            </p>
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <a href="https://builder.bnets.co">{t('شروع با سازنده', 'Start with Builder')}<ArrowLeft className="ltr:rotate-180" aria-hidden /></a>
            </Button>
          </div>
        </section>

        <section aria-label={t('محصولات', 'Products')} className="grid gap-4 lg:grid-cols-3">
          {products.map(({ href, Icon, name, text }) => (
            <a key={href} href={href} className="group flex flex-col items-start gap-3 rounded-3xl bg-card p-6 transition-transform active:scale-[0.98] lg:p-8">
              <span className={icon}><Icon aria-hidden /></span>
              <h2 className="text-xl font-bold">{name}</h2>
              <p className="flex-1 text-muted-foreground">{text}</p>
              <span className="mt-2 flex items-center gap-2 font-semibold text-brand">
                <bdi dir="ltr">{new URL(href).host}</bdi>
                <ArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1 ltr:rotate-180 ltr:group-hover:translate-x-1" aria-hidden />
              </span>
            </a>
          ))}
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
