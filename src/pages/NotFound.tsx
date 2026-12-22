import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Notice } from '@/components/app/Notice';
import { useShopText } from '@/components/shop/shopText';
import { Button } from '@/components/ui/button';

const NotFound = () => {
  const { t } = useShopText();
  return (
    <div className="px-5 pt-14">
      <Notice
        icon={Compass}
        title={t('این صفحه پیدا نشد', 'Page not found')}
        actions={<Button size="lg" asChild><Link to="/">{t('رفتن به خانه', 'Go home')}</Link></Button>}
      >
        {t('شاید آدرس اشتباه است یا صفحه جابه‌جا شده.', 'The address may be wrong, or the page has moved.')}
      </Notice>
    </div>
  );
};

export default NotFound;
