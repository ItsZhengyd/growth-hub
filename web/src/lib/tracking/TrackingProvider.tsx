'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { tracker } from './tracker';

export function TrackingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    tracker?.pageView(pathname);
  }, [pathname]);

  useEffect(() => {
    return () => {
      tracker?.destroy();
    };
  }, []);

  return <>{children}</>;
}
