import { CircleHelp, Ellipsis, Gauge, Plus } from 'lucide-react';

/** The app's main places. Wide screens list help and settings on their own, phones keep them under "More". */
export const SECTIONS = {
  buy: { to: '/', icon: Plus, fa: 'خرید', en: 'Buy', under: [] },
  services: { to: '/renewal', icon: Gauge, fa: 'سرویس‌ها', en: 'Services', under: ['/shop/order', '/service'] },
  help: { to: '/help', icon: CircleHelp, fa: 'راهنما', en: 'Help', under: [] },
  more: { to: '/settings', icon: Ellipsis, fa: 'بیشتر', en: 'More', under: ['/help', '/install'] },
};

export const isAt = (pathname: string, { to, under }: { to: string; under: string[] }) =>
  pathname === to || under.some((path) => pathname.startsWith(path));
