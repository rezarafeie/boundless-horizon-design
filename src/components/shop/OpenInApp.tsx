import { useShopText } from './shopText';
import { Button } from '@/components/ui/button';

type Platform = 'android' | 'ios' | 'desktop';

interface VpnApp {
  name: string;
  platforms: Platform[];
  /** Hands the subscription link to the app, when it is installed. */
  open: (url: string) => string;
  install: Partial<Record<Platform, string>>;
}

const APPS: VpnApp[] = [
  {
    name: 'Hiddify',
    platforms: ['android', 'ios', 'desktop'],
    open: (url) => `hiddify://install-config?url=${encodeURIComponent(url)}`,
    install: {
      android: 'https://play.google.com/store/apps/details?id=app.hiddify.com',
      ios: 'https://apps.apple.com/us/app/hiddify-proxy-vpn/id6596777532',
      desktop: 'https://github.com/hiddify/hiddify-app/releases/latest',
    },
  },
  {
    name: 'v2rayNG',
    platforms: ['android'],
    open: (url) => `v2rayng://install-sub?url=${encodeURIComponent(url)}`,
    install: { android: 'https://github.com/2dust/v2rayNG/releases/latest' },
  },
];

function platform(): Platform {
  if (/android/i.test(navigator.userAgent)) return 'android';
  // iPads call themselves Macs, but Macs have no touch screen.
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return 'ios';
  return 'desktop';
}

export const OpenInApp = ({ url }: { url: string }) => {
  const { t } = useShopText();
  const device = platform();
  const apps = APPS.filter((app) => app.platforms.includes(device));

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {apps.map((app, index) => (
          <Button key={app.name} size="lg" variant={index === 0 ? 'default' : 'secondary'} asChild>
            <a href={app.open(url)}>{t(`افزودن به ${app.name}`, `Add to ${app.name}`)}</a>
          </Button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {t('برنامه را ندارید؟ اول نصبش کنید: ', 'Don’t have the app yet? Install it first: ')}
        {apps.map((app, index) => (
          <span key={app.name}>
            {index > 0 && t('، ', ', ')}
            <a href={app.install[device]} target="_blank" rel="noreferrer" className="font-semibold text-brand underline underline-offset-4">{app.name}</a>
          </span>
        ))}
      </p>
    </div>
  );
};
