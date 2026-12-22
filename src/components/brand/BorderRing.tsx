import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const RADIUS = 43;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The logo's open ring as a meter. `value` is 0 to 1; null draws the ring without a level. */
export const RingGauge = ({ value, low, children }: { value: number | null; low?: boolean; children: ReactNode }) => (
  <div className="relative aspect-square w-full">
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" fill="none" strokeWidth="8.500" aria-hidden>
      <mask id="ring-opening">
        <rect width="100" height="100" fill="white" />
        <rect y="44.500" width="100" height="11" fill="black" />
      </mask>
      <g mask="url(#ring-opening)">
        <circle cx="50" cy="50" r={RADIUS} className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          transform="rotate(-90 50 50)"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - (value ?? 1))}
          className={cn('gauge-arc', low ? 'stroke-warn' : 'stroke-aqua')}
        />
      </g>
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
  </div>
);

type MarkState = 'closed' | 'working' | 'open' | 'attention';

/** Says where an order stands: a closed border, one that is opening, or an open one. */
export const BorderMark = ({ state, children }: { state: MarkState; children?: ReactNode }) => (
  <div className={cn('relative h-28 w-28', state === 'open' && 'mark-open')}>
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none" strokeWidth="8" aria-hidden>
      {state === 'open' ? (
        <g className="stroke-aqua">
          <path className="mark-top" d="M7 42A43 43 0 0 1 93 42" />
          <path className="mark-bottom" d="M7 58A43 43 0 0 0 93 58" />
        </g>
      ) : (
        <circle
          cx="50"
          cy="50"
          r="43"
          pathLength="120"
          strokeDasharray={state === 'working' ? '50 10' : '6 4'}
          className={cn(state === 'working' && 'mark-turning stroke-aqua', state === 'closed' && 'stroke-input', state === 'attention' && 'stroke-warn')}
        />
      )}
    </svg>
    <div className="mark-sign absolute inset-0 flex items-center justify-center [&_svg]:h-10 [&_svg]:w-10">{children}</div>
  </div>
);
