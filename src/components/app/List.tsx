import { ArrowUpRight, ChevronLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export const List = ({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) => (
  <section>
    {title && (
      <div className="flex min-h-9 items-center justify-between px-4 pb-1">
        <h2 className="text-sm text-muted-foreground">{title}</h2>
        {action}
      </div>
    )}
    <div className="divide-y overflow-hidden rounded-3xl bg-card">{children}</div>
  </section>
);

interface RowProps {
  icon?: LucideIcon;
  label: ReactNode;
  hint?: ReactNode;
  /** A page of the app, an outside address, or something to do. None of them makes it a plain line. */
  to?: string;
  href?: string;
  onClick?: () => void;
  /** Stands at the end in place of the arrow. */
  end?: ReactNode;
}

export const Row = ({ icon: Icon, label, hint, to, href, onClick, end }: RowProps) => {
  const body = (
    <>
      {Icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/[0.08] text-brand">
          <Icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.9} aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
      {end}
      {!end && to && <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground ltr:rotate-180" aria-hidden />}
      {!end && href?.startsWith('http') && <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden />}
    </>
  );
  const look = 'flex min-h-[3.75rem] w-full items-center gap-3.5 px-4 py-2.5 text-start';
  const press = cn(look, 'transition-colors hover:bg-foreground/[0.03] active:bg-foreground/[0.07]');

  if (to) return <Link to={to} className={press}>{body}</Link>;
  if (href) return <a href={href} className={press} {...(href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>{body}</a>;
  if (onClick) return <button type="button" className={press} onClick={onClick}>{body}</button>;
  return <div className={look}>{body}</div>;
};
