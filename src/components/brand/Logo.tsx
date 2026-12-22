import { cn } from '@/lib/utils';

/**
 * The mark is the letter ب, the first of "بدون مرز" and the sound BNETS starts with.
 * The bowl is a border with no lid, and the dot is already on the other side of it.
 */
export const LogoMark = ({ className, moving }: { className?: string; moving?: boolean }) => (
  <svg viewBox="0 0 64 64" className={cn('h-8 w-8', moving && 'mark-moving', className)} fill="none" aria-hidden>
    <path d="M11 12.500A21 21 0 0 0 53 12.500" stroke="hsl(var(--brand))" strokeWidth="11" strokeLinecap="round" />
    <circle className="mark-dot" cx="32" cy="51.500" r="7" fill="hsl(var(--spark))" />
  </svg>
);
