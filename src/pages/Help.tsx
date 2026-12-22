import { MessageCircle } from 'lucide-react';
import { List, Row } from '@/components/app/List';
import { Page } from '@/components/app/Page';
import { useShopText } from '@/components/shop/shopText';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useIsDesktop } from '@/hooks/use-desktop';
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
    fa: ['آی‌پی ثابت است؟', 'بله. آدرس شما وسط کار عوض نمی‌شود و برای حساب‌ها و سایت‌هایی که به تغییر آی‌پی حساس‌اند مناسب است.'],
    en: ['Is the IP fixed?', 'Yes. Your address doesn’t change mid-session, which matters for accounts and sites that watch for it.'],
  },
  {
    fa: ['فعالیت من ثبت می‌شود؟', 'نه. فعالیت شما در اینترنت ثبت و نگهداری نمی‌شود.'],
    en: ['Do you keep logs?', 'No. What you do online is not recorded or kept.'],
  },
  {
    fa: ['بعد از تمدید لینک عوض می‌شود؟', 'نه. لینک اتصال همان می‌ماند و لازم نیست چیزی را دوباره تنظیم کنید.'],
    en: ['Does my link change after I renew?', 'No. Your connection link stays the same, so there is nothing to set up again.'],
  },
  {
    fa: ['برای خرید باید تلگرام داشته باشم؟', 'نه. با شماره موبایل یا ایمیل هم می‌شود خرید و هر وقت خواستید سرویس را به تلگرام وصل کنید تا قبل از تمام شدن حجم یا زمان خبرتان کند.'],
    en: ['Do I need Telegram to buy?', 'No. A mobile number or email is enough. You can connect the service to Telegram whenever you like, and it will tell you before your data or time runs out.'],
  },
  {
    fa: ['لینک سرویسم را گم کردم. چه کار کنم؟', 'در همین مرورگر، بخش «سرویس‌ها» سفارش‌هایتان را نشان می‌دهد. اگر آنجا نبود، شماره یا ایمیل خریدتان را به پشتیبانی بدهید.'],
    en: ['I lost my service link. What now?', 'In the same browser, “Services” lists your orders. If it isn’t there, send support the number or email you used.'],
  },
  {
    fa: ['تست رایگان دارید؟', 'خرید از سایت تست رایگان ندارد. اگر پیش از خرید سؤالی دارید، از پشتیبانی بپرسید.'],
    en: ['Is there a free trial?', 'Not on the website. If you have a question before buying, ask support.'],
  },
];

const Help = () => {
  const { t } = useShopText();
  // On phones help is under "More"; wide screens have it in the side panel.
  const isDesktop = useIsDesktop();
  return (
    <Page title={t('راهنما', 'Help')} back={isDesktop ? undefined : '/settings'}>
      <Accordion type="single" collapsible className="overflow-hidden rounded-3xl bg-card">
        {QUESTIONS.map(({ fa, en }) => (
          <AccordionItem key={en[0]} value={en[0]} className="px-4 last:border-0">
            <AccordionTrigger className="gap-4 py-4 text-start text-base font-normal hover:no-underline">{t(fa[0], en[0])}</AccordionTrigger>
            <AccordionContent className="pb-5 text-base text-muted-foreground">{t(fa[1], en[1])}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <List>
        <Row icon={MessageCircle} label={t('پیام به پشتیبانی', 'Message support')} href={SUPPORT_URL} />
      </List>
    </Page>
  );
};

export default Help;
