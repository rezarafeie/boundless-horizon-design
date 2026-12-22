import { useEffect, useRef } from 'react';
import type { ShopProduct } from '@/services/shopApi';
import { cn } from '@/lib/utils';
import { useShopText } from '@/components/shop/shopText';

/** The plan as a number: how much, for how long, for what price. */
export const PlanNumber = ({ product }: { product: ShopProduct }) => {
  const text = useShopText();
  return (
    <div key={product.code} className="number-in text-center" aria-live="polite">
      <p className="flex items-baseline justify-center gap-2.5">
        <span className="big-number">{product.volumeGb ? text.number(product.volumeGb, 1) : text.t('نامحدود', 'Unlimited')}</span>
        {product.volumeGb > 0 && <span className="text-xl text-muted-foreground">{text.gigabytes}</span>}
      </p>
      <p className="mt-3 text-lg">
        {text.price(product.priceToman)}
        <span className="text-muted-foreground"> · {text.days(product.days)}</span>
      </p>
    </div>
  );
};

interface Props {
  products: ShopProduct[];
  selected: ShopProduct;
  onSelect: (code: string) => void;
}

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
    <div ref={row} role="group" aria-label={t('حجم به گیگابایت', 'Data in GB')} className="no-scrollbar flex gap-1 overflow-x-auto">
      {products.map((product) => (
        <button
          key={product.code}
          type="button"
          aria-pressed={product === selected}
          onClick={() => onSelect(product.code)}
          className={cn(
            'h-12 min-w-fit flex-1 whitespace-nowrap rounded-full px-4 transition-colors duration-150',
            product === selected ? 'bg-foreground/[0.08] font-semibold' : 'text-muted-foreground hover:bg-foreground/[0.04]',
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
