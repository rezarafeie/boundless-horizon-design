import { Link } from 'react-router-dom';
import { ShopLayout } from '@/components/shop/ShopLayout';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';

const NotFound = () => {
  const { t } = useShopText();
  return (
    <ShopLayout
      back="/"
      title={t('این صفحه پیدا نشد', 'Page not found')}
      intro={t('شاید آدرس اشتباه است یا صفحه جابه‌جا شده.', 'The address may be wrong, or the page has moved.')}
    >
      <Button size="lg" asChild><Link to="/">{t('رفتن به خانه', 'Go home')}</Link></Button>
    </ShopLayout>
  );
};

export default NotFound;
