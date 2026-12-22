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

/** The apps for this device, the recommended one first. */
export function vpnApps() {
  const device = platform();
  return APPS.filter((app) => app.platforms.includes(device))
    .map(({ name, open, install }) => ({ name, open, install: install[device]! }));
}
