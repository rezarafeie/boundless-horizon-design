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
  const categories = [...new Set(products.map((product) => product.category))];

  return (
    <div className="space-y-6">
      {categories.map((category) => (
        <div key={category ?? ''} className="space-y-3">
          {category && categories.length > 1 && <h3 className="text-sm font-medium text-muted-foreground">{category}</h3>}
          <div className="grid gap-3 sm:grid-cols-2">
            {products.filter((product) => product.category === category).map((product) => (
              <button
                key={product.code}
                type="button"
                aria-pressed={selected === product.code}
                onClick={() => onSelect(product.code)}
                className={cn(
                  'rounded-lg border bg-card p-4 text-start transition-colors hover:border-primary',
                  selected === product.code && 'border-primary ring-1 ring-primary',
                )}
              >
                <span className="block font-semibold">{product.name}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {text.volume(product.volumeGb)} · {text.days(product.days)}
                </span>
                {product.note && <span className="mt-1 block text-sm text-muted-foreground">{product.note}</span>}
                <span className="mt-3 block text-lg font-bold">{text.price(product.priceToman)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
