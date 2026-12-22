import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  /** Without an icon the notice is about something still running, and shows a spinner. */
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}

/** The middle of a screen that has one thing to say. */
export const Notice = ({ icon: Icon, title, children, actions }: Props) => (
  <div role="status" className="flex min-h-[60svh] flex-col items-center justify-center gap-3 text-center">
    {Icon
      ? <Icon className="mb-2 h-9 w-9" strokeWidth={1.4} aria-hidden />
      : <span className="mb-2 h-9 w-9 animate-spin rounded-full border-2 border-border border-t-foreground" aria-hidden />}
    <h2 className="text-xl font-semibold">{title}</h2>
    {children && <div className="max-w-[42ch] text-muted-foreground">{children}</div>}
    {actions && <div className="mt-4 flex w-full max-w-xs flex-col gap-2">{actions}</div>}
  </div>
);
