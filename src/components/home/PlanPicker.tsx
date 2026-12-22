import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { shopApi } from '@/services/shopApi';

const BARS = 100;

/** The live plans as one question: how much data? The bars show the answer next to the largest plan. */
export const PlanPicker = () => {
  const text = useShopText();
  const { t } = text;
  const [picked, setPicked] = useState<string | null>(null);
  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const plans = (catalog.data?.products ?? []).filter((product) => product.volumeGb > 0);
  const plan = plans.find((product) => product.code === picked) ?? plans[Math.floor((plans.length - 1) / 2)];

  // The shop page says what is wrong and offers a retry; here the section just stays out of the way.
  if (catalog.error || (catalog.data && !plan)) return null;
  if (!plan) return <section className="wrap py-14 lg:py-28"><div className="skeleton h-[30rem]" /></section>;

  const largest = Math.max(...plans.map((product) => product.volumeGb));
  const filled = Math.round((plan.volumeGb / largest) * BARS);

  return (
    <section className="wrap grid gap-7 py-14 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-28">
      <div className="space-y-6 lg:space-y-9">
        <h2 className="title">{t('چقدر اینترنت لازم دارید؟', 'How much data do you need?')}</h2>
        <div role="group" aria-label={t('حجم', 'Data')} className="flex flex-wrap gap-2">
          {plans.map((product) => (
            <button
              key={product.code}
              type="button"
              aria-pressed={product === plan}
              onClick={() => setPicked(product.code)}
              className={cn(
                'h-14 min-w-14 flex-1 rounded-full px-3 font-display text-lg font-bold transition-colors duration-200',
                product === plan ? 'bg-petrol text-aqua dark:bg-aqua dark:text-petrol' : 'bg-card hover:bg-secondary',
              )}
            >
              {text.number(product.volumeGb, 1)}
            </button>
          ))}
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="flex items-baseline gap-2">
              <span className="font-display text-7xl font-black leading-none lg:text-8xl">{text.number(plan.volumeGb, 1)}</span>
              <span className="text-lg font-bold">{text.gigabytes}</span>
            </p>
            <p className="mt-2 text-muted-foreground">{text.days(plan.days)}</p>
          </div>
          <div className="text-end">
            <p className="whitespace-nowrap text-xl font-extrabold sm:text-2xl">{text.price(plan.priceToman)}</p>
            <p className="text-muted-foreground">
              {t(`هر گیگ ${text.number(plan.priceToman / plan.volumeGb)}`, `${text.number(plan.priceToman / plan.volumeGb)} per GB`)}
            </p>
          </div>
        </div>
        <Button size="xl" className="w-full" asChild>
          <Link to={`/subscription?plan=${encodeURIComponent(plan.code)}`}>{t('خرید همین پلن', 'Buy this plan')}</Link>
        </Button>
      </div>
      <div aria-hidden className="hidden grid-cols-10 gap-x-2.5 gap-y-4 lg:grid">
        {Array.from({ length: BARS }, (_, index) => {
          // Fills from the bottom row up, like a level.
          const level = (9 - Math.floor(index / 10)) * 10 + (index % 10);
          return (
            <span
              key={index}
              className={cn('h-5 rounded-full transition-colors duration-300', level < filled ? 'bg-aqua' : 'bg-muted')}
              style={{ transitionDelay: `${level * 4}ms` }}
            />
          );
        })}
      </div>
    </section>
  );
};
