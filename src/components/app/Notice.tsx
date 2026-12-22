import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { LogoMark } from '@/components/brand/Logo';

interface Props {
  /** Without an icon the notice is about something still running, and shows the logo at work. */
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}

/** The middle of a screen that has one thing to say. */
export const Notice = ({ icon: Icon, title, children, actions }: Props) => (
  <div role="status" className="flex min-h-[60svh] flex-col items-center justify-center gap-3 text-center">
    {Icon
      ? (
        <span className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-brand/[0.08] text-brand">
          <Icon className="h-9 w-9" strokeWidth={1.6} aria-hidden />
        </span>
      )
      : <LogoMark moving className="mb-3 h-20 w-20" />}
    <h2 className="text-2xl font-bold">{title}</h2>
    {children && <div className="max-w-[42ch] text-muted-foreground">{children}</div>}
    {actions && <div className="mt-4 flex w-full max-w-xs flex-col gap-2">{actions}</div>}
  </div>
);
