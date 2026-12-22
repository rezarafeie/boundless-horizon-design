import { CircleHelp, Gauge, Plus, Settings2 } from 'lucide-react';

/** The app's four places, in the bar at the bottom on phones and in the middle of the top on wide screens. */
export const SECTIONS = [
  { to: '/', icon: Plus, fa: 'خرید', en: 'Buy', under: [] },
  { to: '/renewal', icon: Gauge, fa: 'سرویس‌ها', en: 'Services', under: ['/shop/order', '/service'] },
  { to: '/help', icon: CircleHelp, fa: 'راهنما', en: 'Help', under: [] },
  { to: '/settings', icon: Settings2, fa: 'تنظیمات', en: 'Settings', under: ['/install'] },
];

export const currentSection = (pathname: string) =>
  SECTIONS.findIndex(({ to, under }) => pathname === to || under.some((path) => pathname.startsWith(path)));
