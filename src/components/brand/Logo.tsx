import { cn } from '@/lib/utils';

/** The BNETS mark: a border that is cut open, with the network running through it. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={cn('h-9 w-9', className)} fill="none" aria-hidden>
    <g stroke="currentColor" strokeWidth="7.6">
      <path d="M4.6 47.6A45.4 45.4 0 0 1 94.6 40" />
      <path d="M5.8 60A45.4 45.4 0 0 0 94.2 60" />
    </g>
    <g fill="currentColor">
      <path
        fillRule="evenodd"
        d="M30.4 24.6h25.8c7.4 0 12.2 4.4 12.2 11.4v5.4c0 4.4-2 7.2-5.6 8.6 3.8 1.4 5.8 4.4 5.8 9v5c0 7.200-5 11.500-12.700 11.500H30.400zM39.200 32.600v12.800h16c2.800 0 4.400-1.500 4.400-4.200v-4.400c0-2.700-1.600-4.200-4.400-4.200zM39.200 53.400v14.200h16.200c2.800 0 4.400-1.500 4.400-4.300v-5.600c0-2.800-1.600-4.300-4.400-4.300z"
      />
      <rect x="16" y="43.300" width="11.400" height="4.600" rx="2.300" />
      <rect x="1.500" y="51" width="25.900" height="4.800" rx="2.400" />
      <path d="M69.400 47.900c0-2.800 1.700-4.600 4.300-4.600h21a2.300 2.300 0 0 1 0 4.600zM69.400 51h25.300a2.400 2.400 0 0 1 0 4.800h-21c-2.600 0-4.300-1.900-4.300-4.800z" />
    </g>
  </svg>
);
