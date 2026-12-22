import type { ReactNode } from 'react';
import FooterSection from '@/components/FooterSection';
import Navigation from '@/components/Navigation';

export const SUPPORT_URL = 'https://t.me/bnets_support';

export const ShopLayout = ({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) => (
  <div className="min-h-screen bg-background">
    <Navigation />
    <main className="mx-auto max-w-3xl px-4 pb-20 pt-28">
      <h1 className="text-3xl font-bold">{title}</h1>
      {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
      <div className="mt-8 space-y-8">{children}</div>
    </main>
    <FooterSection />
  </div>
);
