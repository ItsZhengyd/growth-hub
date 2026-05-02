'use client';

import { useState, useEffect } from 'react';

/**
 * 防止 Zustand persist 导致的 SSR hydration 不匹配
 * 服务端渲染时返回 false，客户端 hydration 完成后返回 true
 */
export function useHydration() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated;
}
