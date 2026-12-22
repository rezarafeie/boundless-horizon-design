import { useLanguage } from '@/contexts/LanguageContext';
import { ShopApiError } from '@/services/shopApi';

const ERRORS: Record<string, [fa: string, en: string]> = {
  login_failed: ['کد درست نیست یا اعتبارش تمام شده است.', 'The code is wrong or has expired.'],
  login_required: ['لطفاً دوباره وارد شوید.', 'Please log in again.'],
  rate_limited: ['تعداد درخواست‌ها زیاد است. کمی بعد دوباره امتحان کنید.', 'Too many requests. Try again in a little while.'],
  contact_required: ['شماره موبایل یا ایمیل معتبر وارد کنید.', 'Enter a valid mobile number or email.'],
  telegram_required: ['برای خرید، اول با تلگرام وارد شوید.', 'Log in with Telegram to buy.'],
  not_available: ['این پلن دیگر در دسترس نیست. صفحه را تازه کنید.', 'This plan is no longer available. Refresh the page.'],
  payment_unavailable: ['پرداخت آنلاین سایت الان در دسترس نیست. تا آن موقع از ربات t.me/getbnbot خرید یا تمدید کنید.', 'Online payment is not available right now. Until then, buy or renew in the bot: t.me/getbnbot.'],
  not_renewable: ['این سرویس از سایت قابل تمدید نیست. به پشتیبانی پیام دهید.', 'This service can’t be renewed here. Please contact support.'],
  bot_start_required: ['اول ربات را باز کنید و استارت بزنید، بعد دوباره امتحان کنید.', 'First open the bot and press Start, then try again.'],
  telegram_unverified: ['تلگرام این ورود را تأیید نکرد. تلگرام را به‌روز کنید و این صفحه را دوباره از ربات باز کنید.', 'Telegram did not confirm this login. Update Telegram and open this page from the bot again.'],
  already_connected: ['این سرویس قبلاً به یک حساب تلگرام دیگر وصل شده است.', 'This service is already connected to another Telegram account.'],
  not_in_telegram: ['این صفحه را از دکمه‌ی «اتصال به تلگرام» در صفحه‌ی سفارش باز کنید.', 'Open this page with the “Connect Telegram” button on your order page.'],
  preview_only: ['این نسخه‌ی پیش‌نمایش است و خرید و سرویس در آن کار نمی‌کند.', 'This is a preview: buying and services don’t work here.'],
  not_found: ['پیدا نشد. لینک را بررسی کنید.', 'Not found. Check the link.'],
  bad_request: ['اطلاعات وارد شده درست نیست.', 'The details entered are not valid.'],
};
const UPSTREAM: [string, string] = [
  'ارتباط با سرور برقرار نشد. چند لحظه بعد دوباره امتحان کنید.',
  'Could not reach the server. Try again in a moment.',
];

export function useShopText() {
  const { language } = useLanguage();
  const fa = language === 'fa';
  const locale = fa ? 'fa-IR' : 'en-US';
  const t = (persian: string, english: string) => (fa ? persian : english);
  const number = (value: number, digits = 0) => value.toLocaleString(locale, { maximumFractionDigits: digits });
  return {
    t,
    number,
    /** The bot's plan names open with emoji. */
    planName: (name: string) => name.replace(/^[^\p{L}\p{N}]+/u, ''),
    price: (toman: number) => t(`${number(toman)} تومان`, `${number(toman)} Toman`),
    // The unit apart from the number, for places that set the number large.
    gigabytes: t('گیگابایت', 'GB'),
    volume: (gb: number) => (gb ? t(`${number(gb, 1)} گیگابایت`, `${number(gb, 1)} GB`) : t('حجم نامحدود', 'Unlimited data')),
    days: (days: number) => (days ? t(`${number(days)} روز`, `${number(days)} days`) : t('زمان نامحدود', 'No time limit')),
    date: (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'medium' }),
    error: (error: unknown) => t(...((error instanceof ShopApiError && ERRORS[error.message]) || UPSTREAM)),
  };
}
