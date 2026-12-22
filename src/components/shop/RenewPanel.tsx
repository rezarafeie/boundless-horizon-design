import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { savedOrders, shopApi } from '@/services/shopApi';
import { ProductList } from './ProductList';
import { useShopText } from './shopText';

type Target = { orderToken: string } | { session: string; invoiceId: string };

interface Props {
  target: Target;
  locationCode: string;
  serviceName: string;
}

export const RenewPanel = ({ target, locationCode, serviceName }: Props) => {
  const text = useShopText();
  const [productCode, setProductCode] = useState<string | null>(null);
  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const renew = useMutation({
    mutationFn: () => shopApi.renew({ productCode: productCode!, ...target }),
    onSuccess: ({ payUrl, orderToken }) => {
      savedOrders.add(orderToken, text.t(`تمدید ${serviceName}`, `Renewal of ${serviceName}`));
      window.location.assign(payUrl);
    },
  });
  const failure = catalog.error ?? renew.error;

  return (
    <div className="space-y-4">
      {catalog.isLoading && <p className="text-muted-foreground">{text.t('در حال دریافت پلن‌ها…', 'Loading plans…')}</p>}
      {catalog.data && (
        <ProductList
          products={catalog.data.products.filter((product) => product.locations.includes(locationCode))}
          selected={productCode}
          onSelect={setProductCode}
        />
      )}
      {failure && <p role="alert" className="text-sm text-destructive">{text.error(failure)}</p>}
      <Button disabled={!productCode || renew.isPending} onClick={() => renew.mutate()}>
        {text.t('پرداخت و تمدید', 'Pay and renew')}
      </Button>
    </div>
  );
};
