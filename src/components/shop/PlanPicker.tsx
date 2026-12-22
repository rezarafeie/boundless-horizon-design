import { useEffect, useRef } from 'react';
import { Bowl } from '@/components/brand/Bowl';
import { useCounted } from '@/hooks/use-counted';
import type { ShopProduct } from '@/services/shopApi';
import { cn } from '@/lib/utils';
import { useShopText } from './shopText';

interface Props {
  products: ShopProduct[];
  selected: ShopProduct;
  onSelect: (code: string) => void;
}

// The first plan already shows some level, and the last one fills the bowl.
const FIRST = 0.12;
const LAST = 0.97;

/** The plans on a dial: how much, for how long, for what price. */
export const PlanDial = ({ products, selected, onSelect }: Props) => {
  const text = useShopText();
  const volume = useCounted(selected.volumeGb);
  const price = useCounted(selected.priceToman);
  const stops = products.map((_, index) => (products.length === 1 ? LAST : FIRST + ((LAST - FIRST) * index) / (products.length - 1)));

  return (
    <div className="w-full">
      <Bowl value={stops[products.indexOf(selected)]} stops={stops} onPick={(index) => onSelect(products[index].code)}>
        <span className={selected.volumeGb ? 'big-number' : 'text-[15cqw] font-semibold leading-none'}>
          {selected.volumeGb ? text.number(volume, Number.isInteger(selected.volumeGb) ? 0 : 1) : text.t('نامحدود', 'Unlimited')}
        </span>
        {selected.volumeGb > 0 && <span className="mt-1 text-muted-foreground">{text.gigabytes}</span>}
      </Bowl>
      <p className="mt-4 text-center">
        <span className="block text-2xl font-bold">{text.price(Math.round(price))}</span>
        <span className="text-muted-foreground">{text.days(selected.days)}</span>
      </p>
    </div>
  );
};

export const PlanChips = ({ products, selected, onSelect }: Props) => {
  const { t, number, days, planName } = useShopText();
  const row = useRef<HTMLDivElement>(null);
  // With many plans the row scrolls, and the selected one may start out of view.
  useEffect(() => {
    row.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [selected]);
  const label = (product: ShopProduct) => {
    const amount = product.volumeGb ? number(product.volumeGb, 1) : t('نامحدود', 'Unlimited');
    const sameAmount = products.filter((other) => other.volumeGb === product.volumeGb);
    if (sameAmount.length === 1) return amount;
    // Plans of one size differ by their time, or else only by name.
    return sameAmount.some((other) => other !== product && other.days === product.days)
      ? planName(product.name)
      : `${amount} · ${days(product.days)}`;
  };

  return (
    <div ref={row} role="group" aria-label={t('حجم به گیگابایت', 'Data in GB')} className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-foreground/[0.05] p-1">
      {products.map((product) => (
        <button
          key={product.code}
          type="button"
          aria-pressed={product === selected}
          onClick={() => onSelect(product.code)}
          className={cn(
            'h-11 min-w-fit flex-1 whitespace-nowrap rounded-full px-4 transition-[color,background-color,box-shadow] duration-200',
            product === selected ? 'bg-popover font-bold text-brand shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <bdi>{label(product)}</bdi>
        </button>
      ))}
    </div>
  );
};

/** What is picked before the customer picks: the one in the middle. */
export const middlePlan = (products: ShopProduct[]): ShopProduct | undefined => products[Math.floor((products.length - 1) / 2)];
