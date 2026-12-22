import { useShopText } from '@/components/shop/shopText';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { SUPPORT_URL } from '@/lib/links';

const QUESTIONS: { fa: [string, string]; en: [string, string] }[] = [
  {
    fa: ['بعد از پرداخت چقدر طول می‌کشد؟', 'سرویس بلافاصله بعد از تأیید بانک ساخته می‌شود و لینک اتصال در همان صفحه نشان داده می‌شود.'],
    en: ['How long does it take after I pay?', 'Your service is created as soon as the bank confirms, and the connection link appears on the same page.'],
  },
  {
    fa: ['روی چه دستگاه‌هایی کار می‌کند؟', 'اندروید، آیفون، ویندوز و مک. برنامه‌ی Hiddify روی همه‌ی این‌ها هست و لینک شما را مستقیم می‌گیرد.'],
    en: ['Which devices does it work on?', 'Android, iPhone, Windows and Mac. The Hiddify app runs on all of them and takes your link directly.'],
  },
  {
    fa: ['برای خرید باید تلگرام داشته باشم؟', 'نه. با شماره موبایل یا ایمیل هم می‌شود خرید و هر وقت خواستید سرویس را به تلگرام وصل کنید.'],
    en: ['Do I need Telegram to buy?', 'No. A mobile number or email is enough, and you can connect the service to Telegram whenever you like.'],
  },
  {
    fa: ['لینک سرویسم را گم کردم. چه کار کنم؟', 'در همین مرورگر، بخش «سرویس‌ها» سفارش‌هایتان را نشان می‌دهد. اگر آنجا نبود، شماره یا ایمیل خریدتان را به پشتیبانی بدهید.'],
    en: ['I lost my service link. What now?', 'In the same browser, “My services” lists your orders. If it isn’t there, send support the number or email you used.'],
  },
  {
    fa: ['تست رایگان دارید؟', 'خرید از سایت تست رایگان ندارد. اگر پیش از خرید سؤالی دارید، از پشتیبانی بپرسید.'],
    en: ['Is there a free trial?', 'Not on the website. If you have a question before buying, ask support.'],
  },
];

export const Faq = () => {
  const { t } = useShopText();
  return (
    <section className="wrap grid gap-8 pb-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20 lg:pb-10">
      <div className="space-y-5">
        <h2 className="title">{t('سؤال‌های پیش از خرید', 'Before you buy')}</h2>
        <Button variant="outline" size="lg" className="max-lg:hidden" asChild>
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer">{t('سؤال دیگری دارید؟ بپرسید', 'Ask us something else')}</a>
        </Button>
      </div>
      <Accordion type="single" collapsible className="overflow-hidden rounded-3xl bg-card px-5 sm:px-8">
        {QUESTIONS.map(({ fa, en }) => (
          <AccordionItem key={en[0]} value={en[0]} className="last:border-0">
            <AccordionTrigger className="gap-4 py-5 text-start text-base font-bold hover:no-underline lg:text-lg">{t(fa[0], en[0])}</AccordionTrigger>
            <AccordionContent className="pb-6 text-base text-muted-foreground">{t(fa[1], en[1])}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Button variant="outline" size="lg" className="lg:hidden" asChild>
        <a href={SUPPORT_URL} target="_blank" rel="noreferrer">{t('سؤال دیگری دارید؟ بپرسید', 'Ask us something else')}</a>
      </Button>
    </section>
  );
};
