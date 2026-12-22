import type { ReactNode } from 'react';
import { MobileBar } from '@/components/app/MobileBar';
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  intro?: string;
  /** Where the phone's back arrow leads. Without it the page is a tab of its own. */
  back?: string;
  wide?: boolean;
  children: ReactNode;
}

export const ShopLayout = ({ title, intro, back, wide, children }: Props) => (
  <>
    <MobileBar title={title} back={back} />
    <div className={cn('wrap pb-10 lg:pt-36', !wide && 'max-w-3xl')}>
      <h1 className="title">{title}</h1>
      {intro && <p className="mt-2 max-w-[56ch] text-muted-foreground sm:text-lg">{intro}</p>}
      <div className="mt-7 space-y-8 lg:mt-10">{children}</div>
    </div>
  </>
);
