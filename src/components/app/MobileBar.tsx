import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { useLanguage } from '@/contexts/LanguageContext';
import { useScrolled } from '@/hooks/use-scrolled';
import { cn } from '@/lib/utils';

/** App-style bar for phones: the page's title moves into it once the large one scrolls away. */
export const MobileBar = ({ title, back }: { title: string; back?: string }) => {
  const { t } = useShopText();
  const { language } = useLanguage();
  const scrolled = useScrolled(44);
  const Back = language === 'fa' ? ArrowRight : ArrowLeft;

  return (
    <div
      className={cn(
        'sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] transition-colors duration-200 lg:hidden',
        scrolled ? 'bg-background/85 backdrop-blur-xl' : 'border-transparent',
        !back && !scrolled && 'pointer-events-none',
      )}
    >
      <div className="grid h-12 grid-cols-[3rem_1fr_3rem] items-center px-2">
        {back ? (
          <Link
            to={back}
            aria-label={t('بازگشت', 'Back')}
            className="flex h-12 w-12 items-center justify-center rounded-full active:bg-muted"
          >
            <Back className="h-5 w-5" />
          </Link>
        ) : <span />}
        <span
          aria-hidden
          className={cn('truncate text-center font-bold transition-[opacity,transform] duration-200', !scrolled && 'translate-y-2 opacity-0')}
        >
          {title}
        </span>
      </div>
    </div>
  );
};
