import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useIsDesktop } from '@/hooks/use-desktop';

interface Props {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

/** One step on top of the page: pulled up from the bottom on phones, a dialog on wide screens. */
export const Sheet = ({ title, open, onOpenChange, children }: Props) => {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-h-[90svh] max-w-md gap-6 overflow-y-auto rounded-3xl border-0 bg-popover p-7">
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          {children}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          <div className="mx-auto max-w-lg space-y-6">
            <DrawerTitle className="text-center font-semibold">{title}</DrawerTitle>
            {children}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
