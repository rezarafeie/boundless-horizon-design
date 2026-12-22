import { Check } from 'lucide-react';
import type { ShopProduct } from '@/services/shopApi';
import { cn } from '@/lib/utils';
import { useShopText } from './shopText';

interface Props {
  products: ShopProduct[];
  selected: string | null;
  onSelect: (code: string) => void;
}

export const ProductList = ({ products, selected, onSelect }: Props) => {
  const text = useShopText();
  const { t } = text;
  const categories = [...new Set(products.map((product) => product.category))];
  const looksLike = (a: ShopProduct, b: ShopProduct) => a.volumeGb === b.volumeGb && a.days === b.days;

  return (
    <div className="space-y-6">
      {categories.map((category) => (
        <div key={category ?? ''} className="space-y-3">
          {category && categories.length > 1 && <h3 className="font-semibold text-muted-foreground">{category}</h3>}
          <div className="overflow-hidden rounded-3xl bg-card">
            {products.filter((product) => product.category === category).map((product) => {
              const chosen = selected === product.code;
              return (
                <button
                  key={product.code}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => onSelect(product.code)}
                  className={cn(
                    'relative flex w-full items-center gap-4 border-b px-4 py-4 text-start transition-colors last:border-0 sm:px-6',
                    'focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    chosen ? 'bg-petrol text-white' : 'hover:bg-secondary/60 active:bg-secondary',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold leading-none sm:text-4xl">
                        {product.volumeGb ? text.number(product.volumeGb, 1) : t('نامحدود', 'Unlimited')}
                      </span>
                      {product.volumeGb > 0 && <span className="font-semibold">{text.gigabytes}</span>}
                    </span>
                    <span className={cn('mt-1.5 block text-sm', chosen ? 'text-white/75' : 'text-muted-foreground')}>
                      {text.days(product.days)}
                      {/* Two plans that differ only by name need it here. */}
                      {products.some((other) => other !== product && looksLike(other, product)) && <> · <bdi>{product.name}</bdi></>}
                    </span>
                  </span>
                  <span className="text-end">
                    <span className="block text-lg font-bold sm:text-xl">{text.price(product.priceToman)}</span>
                    {product.volumeGb > 0 && (
                      <span className={cn('block text-sm', chosen ? 'text-white/75' : 'text-muted-foreground')}>
                        {t(`هر گیگ ${text.number(product.priceToman / product.volumeGb)}`, `${text.number(product.priceToman / product.volumeGb)} per GB`)}
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden
                    className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2', chosen && 'border-aqua bg-aqua text-petrol')}
                  >
                    {chosen && <Check className="h-4 w-4" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export const ProductListSkeleton = () => {
  const { t } = useShopText();
  return (
    <div role="status">
      <span className="sr-only">{t('در حال دریافت پلن‌ها…', 'Loading plans…')}</span>
      <div className="skeleton h-[26rem]" />
    </div>
  );
};
