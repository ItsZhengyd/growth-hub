'use client';

import { useHydration } from '@/lib/hooks/useHydration';
import { CheckinCard } from './CheckinCard';
import { LotteryWheel } from './LotteryWheel';
import { SeckillSection } from './SeckillSection';

export function ActivitiesContent() {
  const hydrated = useHydration();

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <CheckinCard />
        <LotteryWheel />
      </div>
      <SeckillSection />
    </>
  );
}
