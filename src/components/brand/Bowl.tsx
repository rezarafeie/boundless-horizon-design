import { type PointerEvent, type ReactNode, useRef } from 'react';
import { cn } from '@/lib/utils';

const CENTER = { x: 160, y: 42 };
const RADIUS = 138;
/** The arc goes this many degrees past a half circle on each side. */
const PAST = 12;
const SWEEP = 180 + 2 * PAST;

const at = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(CENTER.x + radius * Math.cos(angle)).toFixed(2)} ${(CENTER.y + radius * Math.sin(angle)).toFixed(2)}`;
};
const arc = (radius: number) => `M${at(radius, -PAST)}A${radius} ${radius} 0 1 1 ${at(radius, 180 + PAST)}`;

interface Props {
  /** How full it is, 0 to 1. */
  value: number;
  /** Places the dot can stop at, 0 to 1. With `onPick` the dot is dragged between them. */
  stops?: number[];
  onPick?: (index: number) => void;
  low?: boolean;
  children: ReactNode;
}

/** The logo's bowl as a dial. It fills from the reading side: right in Persian, left in English. */
export const Bowl = ({ value, stops = [], onPick, low, children }: Props) => {
  const svg = useRef<SVGSVGElement>(null);
  const picked = useRef(-1);

  const pick = (event: PointerEvent) => {
    // The matrix includes the mirroring for English, so the point comes out in the drawing's own terms.
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    let degrees = (Math.atan2(point.y - CENTER.y, point.x - CENTER.x) * 180) / Math.PI;
    if (degrees < -90) degrees += 360;
    const place = (degrees + PAST) / SWEEP;
    const distance = (stop: number) => Math.abs(stop - place);
    const nearest = stops.reduce((best, stop, index) => (distance(stop) < distance(stops[best]) ? index : best), 0);
    if (nearest === picked.current) return;
    picked.current = nearest;
    navigator.vibrate?.(6);
    onPick!(nearest);
  };

  return (
    <div className="dial relative">
      <svg ref={svg} viewBox="0 0 320 196" className="block w-full overflow-visible ltr:-scale-x-100" fill="none" strokeLinecap="round" aria-hidden>
        {/* Waves leave to the sides and are gone before they reach the text below. */}
        <g className="bowl-waves stroke-brand" strokeWidth="1.25">
          {[172, 208, 248].map((radius, index) => <path key={radius} d={arc(radius)} opacity={0.3 - index * 0.09} />)}
        </g>
        <path d={arc(RADIUS)} className="stroke-foreground/[0.07]" strokeWidth="16" />
        {stops.map((stop) => (
          <circle key={stop} cx={CENTER.x + RADIUS} cy={CENTER.y} r="2.5" className="fill-foreground/25" transform={`rotate(${stop * SWEEP - PAST} ${CENTER.x} ${CENTER.y})`} />
        ))}
        <path
          d={arc(RADIUS)}
          pathLength="100"
          strokeDasharray="100 200"
          className={cn('bowl-level', low ? 'stroke-warn' : 'stroke-brand')}
          strokeWidth="16"
          style={{ strokeDashoffset: 100 * (1 - value) }}
        />
        <g className="bowl-dot" style={{ transform: `rotate(${value * SWEEP - PAST}deg)`, transformOrigin: `${CENTER.x}px ${CENTER.y}px` }}>
          <circle cx={CENTER.x + RADIUS} cy={CENTER.y} r={onPick ? 17 : 11} className="fill-popover [filter:drop-shadow(0_2px_5px_rgb(10_20_80/0.3))]" />
          <circle cx={CENTER.x + RADIUS} cy={CENTER.y} r={onPick ? 8 : 5} className={low ? 'fill-warn' : 'fill-spark'} />
        </g>
        {onPick && (
          <path
            d={arc(RADIUS)}
            stroke="transparent"
            strokeWidth="58"
            className="cursor-grab touch-none active:cursor-grabbing"
            style={{ pointerEvents: 'stroke' }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              picked.current = -1;
              pick(event);
            }}
            onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pick(event)}
          />
        )}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[76%] flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
};
