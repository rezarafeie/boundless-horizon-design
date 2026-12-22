import { useMutation, useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Row } from '@/components/app/List';
import { Sheet } from '@/components/app/Sheet';
import { Button } from '@/components/ui/button';
import { savedOrders, shopApi } from '@/services/shopApi';
import { middlePlan, PlanChips, PlanDial } from './PlanPicker';
import { useShopText } from './shopText';

type Target = { orderToken: string } | { session: string; invoiceId: string };

interface Props {
  target: Target;
  locationCode: string;
  serviceName: string;
}

const RenewPanel = ({ target, locationCode, serviceName }: Props) => {
  const text = useShopText();
  const [productCode, setProductCode] = useState<string | null>(null);
  const catalog = useQuery({ queryKey: ['shop', 'catalog'], queryFn: shopApi.catalog });
  const products = catalog.data?.products.filter((product) => product.locations.includes(locationCode)) ?? [];
  const product = products.find((item) => item.code === productCode) ?? middlePlan(products);
  const renew = useMutation({
    mutationFn: () => shopApi.renew({ productCode: product!.code, ...target }),
    onSuccess: ({ payUrl, orderToken }) => {
      savedOrders.add(orderToken, text.t(`تمدید ${serviceName}`, `Renewal of ${serviceName}`));
      window.location.assign(payUrl);
    },
  });
  const failure = catalog.error ?? renew.error;

  return (
    <div className="space-y-6 overflow-x-clip">
      {catalog.isLoading && <div role="status" aria-label={text.t('در حال دریافت پلن‌ها…', 'Loading plans…')} className="skeleton h-72" />}
      {catalog.data && !product && (
        <p>{text.t('الان پلنی برای تمدید نیست. به پشتیبانی پیام دهید.', 'No plans to renew with right now. Please contact support.')}</p>
      )}
      {product && (
        <>
          <PlanDial products={products} selected={product} onSelect={setProductCode} />
          <PlanChips products={products} selected={product} onSelect={setProductCode} />
        </>
      )}
      {failure && <p role="alert" className="text-sm text-destructive">{text.error(failure)}</p>}
      <Button size="lg" className="w-full" disabled={!product || renew.isPending || renew.isSuccess} onClick={() => renew.mutate()}>
        {renew.isPending || renew.isSuccess
          ? text.t('در حال رفتن به درگاه بانک…', 'Opening the payment page…')
          : text.t('پرداخت و تمدید', 'Pay and renew')}
      </Button>
    </div>
  );
};

export const RenewRow = (props: Props) => {
  const { t } = useShopText();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row icon={RefreshCw} label={t('تمدید', 'Renew')} onClick={() => setOpen(true)} />
      <Sheet title={t('تمدید سرویس', 'Renew the service')} open={open} onOpenChange={setOpen}>
        <RenewPanel {...props} />
      </Sheet>
    </>
  );
};
