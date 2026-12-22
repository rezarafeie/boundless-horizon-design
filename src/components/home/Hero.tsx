import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Logo';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';

// The logo's bars, running through the opening: [lane, length in vw, seconds, delay, resting place, colour].
const STREAMS: [lane: number, width: number, seconds: number, delay: number, rest: number, colour: string][] = [
  [1, 26, 9, -1, 8, 'bg-aqua'],
  [1, 9, 9, -4.5, 48, 'bg-white/70'],
  [1, 16, 9, -7, 74, 'bg-aqua/50'],
  [2.8, 14, 7, -2, 22, 'bg-aqua/40'],
  [2.8, 34, 7, -5, 56, 'bg-aqua/80'],
  [-2.8, 20, 8, -1.5, 4, 'bg-aqua/60'],
  [-2.8, 7, 8, -4, 38, 'bg-white/70'],
  [-2.8, 30, 8, -6.5, 60, 'bg-aqua'],
  [-1, 12, 10, -3, 16, 'bg-aqua/80'],
  [-1, 24, 10, -8, 44, 'bg-aqua/40'],
];

const Half = ({ top }: { top?: boolean }) => (
  <div className={`hero-half ${top ? 'hero-half-top' : 'hero-half-bottom'} mx-auto`}>
    <div className="h-full">
      <svg viewBox="0 0 100 50" className="h-full w-full" fill="none" strokeWidth="7.5" aria-hidden>
        <defs>
          <linearGradient id={top ? 'ring-top' : 'ring-bottom'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="hsl(174 74% 66%)" />
            <stop offset="1" stopColor="hsl(187 78% 42%)" />
          </linearGradient>
        </defs>
        <path
          d={top ? 'M3.8 50A46.200 46.200 0 0 1 96.200 50' : 'M3.8 0A46.200 46.200 0 0 0 96.200 0'}
          stroke={`url(#${top ? 'ring-top' : 'ring-bottom'})`}
        />
      </svg>
    </div>
  </div>
);

/** The logo at full size: a border that opens, with the network and the headline going through. */
export const Hero = () => {
  const { t } = useShopText();
  return (
    <section className="hero relative isolate overflow-hidden bg-petrol text-white">
      <div className="flex items-center justify-center gap-2.5 pt-[calc(1.1rem+env(safe-area-inset-top))] lg:hidden">
        <LogoMark className="h-8 w-8 text-aqua" />
        <span className="font-display font-bold">{t('شبکه بدون مرز', 'BNETS')}</span>
      </div>
      <div className="flex flex-col justify-center pb-10 pt-6 lg:min-h-[100svh] lg:pb-12 lg:pt-28 lg:[@media(max-height:780px)]:pb-6 lg:[@media(max-height:780px)]:pt-24">
        <Half top />
        <div className="relative flex h-[--gap] items-center justify-center">
          <div aria-hidden className="absolute inset-0 overflow-hidden">
            {STREAMS.map(([lane, width, seconds, delay, rest, colour], index) => (
              <span
                key={index}
                className={`stream ${colour}`}
                style={{
                  [lane > 0 ? 'top' : 'bottom']: `calc(var(--lane) * ${Math.abs(lane) - 0.6})`,
                  width: `${width}vw`,
                  animationDuration: `${seconds}s`,
                  animationDelay: `${delay}s`,
                  '--rest': `${rest}vw`,
                } as CSSProperties}
              />
            ))}
          </div>
          <h1 className="hero-headline relative px-4 text-center font-display font-black">
            {t('اینترنت بدون مرز', 'Boundless internet')}
          </h1>
        </div>
        <div className="relative">
          <Half />
          <div className="hero-below absolute inset-x-0 top-0 mx-auto flex w-[calc(var(--ring-size)*0.78)] flex-col items-center gap-3 pt-0.5 text-center lg:gap-6 lg:pt-4 lg:[@media(max-height:780px)]:gap-3 lg:[@media(max-height:780px)]:pt-1">
            <p className="text-[0.95rem] leading-relaxed text-white/85 lg:text-xl lg:[@media(max-height:780px)]:text-base">
              {t('یک لینک می‌گیرید، به برنامه‌ی اتصال می‌دهید و وصل می‌شوید.', 'Get one link, add it to your VPN app, and you’re online.')}
            </p>
            <Button size="xl" variant="aqua" className="max-lg:h-12 max-lg:px-7 max-lg:text-base lg:[@media(max-height:780px)]:h-12" asChild>
              <Link to="/subscription">{t('خرید سرویس', 'Buy a plan')}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
