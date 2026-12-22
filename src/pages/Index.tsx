import { useState } from 'react';
import { AfterPurchase } from '@/components/home/AfterPurchase';
import { Facts } from '@/components/home/Facts';
import { Faq } from '@/components/home/Faq';
import { Hero } from '@/components/home/Hero';
import { MyService } from '@/components/home/MyService';
import { PlanPicker } from '@/components/home/PlanPicker';
import { useIsDesktop } from '@/hooks/use-desktop';
import { savedOrders } from '@/services/shopApi';

const Index = () => {
  const isDesktop = useIsDesktop();
  const [orders] = useState(savedOrders.list);

  return (
    <>
      {!isDesktop && orders.length > 0 ? <MyService orders={orders} /> : <Hero />}
      <PlanPicker />
      <AfterPurchase />
      <Facts />
      <Faq />
    </>
  );
};

export default Index;
