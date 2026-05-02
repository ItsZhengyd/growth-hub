'use client';

import { useState, useEffect, type ReactNode } from 'react';

/**
 * 客户端专属渲染包装器
 * SSR 时渲染 fallback（或空），客户端 hydration 后渲染 children
 * 彻底避免 hydration mismatch
 */
export function ClientOnly({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return fallback ?? (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
