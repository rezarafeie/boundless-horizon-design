import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useShopText } from '@/components/shop/shopText';
import { useLanguage } from '@/contexts/LanguageContext';
import { useScrolled } from '@/hooks/use-scrolled';
import { cn } from '@/lib/utils';

interface Props {
  title: string;
  /** Where the back arrow leads. Without it the page is a tab of its own. */
  back?: string;
  children: ReactNode;
}

/** A screen with its title in the bar, the way apps have it. */
export const Page = ({ title, back, children }: Props) => {
  const { t } = useShopText();
  const { language } = useLanguage();
  const scrolled = useScrolled(4);
  const Back = language === 'fa' ? ArrowRight : ArrowLeft;

  return (
    <div className={back ? 'page-push' : 'page-enter'}>
      <header
        className={cn(
          'sticky top-0 z-30 border-b bg-background pt-[env(safe-area-inset-top)] transition-colors lg:static lg:border-0 lg:pt-12',
          !scrolled && 'border-transparent',
        )}
      >
        <div className="mx-auto grid h-14 max-w-2xl grid-cols-[3rem_1fr_3rem] items-center px-1 lg:flex lg:gap-1 lg:px-6">
          {back ? (
            <Link
              to={back}
              aria-label={t('بازگشت', 'Back')}
              className="flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-muted active:bg-muted lg:-ms-3 lg:h-10 lg:w-10"
            >
              <Back className="h-5 w-5" />
            </Link>
          ) : <span className="lg:hidden" />}
          <h1 className="truncate text-center font-semibold lg:text-2xl">{title}</h1>
        </div>
      </header>
      <div className="mx-auto max-w-2xl space-y-8 px-4 pb-10 pt-3 lg:px-6 lg:pt-6">{children}</div>
    </div>
  );
};
