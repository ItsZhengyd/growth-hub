'use client';

import { useState, useEffect } from 'react';
import { useActivityStore } from '@/lib/store/activityStore';
import { Clock, Zap, AlertTriangle } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

function Countdown({ targetTime }: { targetTime: string }) {
  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = new Date(targetTime).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ h: 0, m: 0, s: 0 });
        return;
      }
      setTimeLeft({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [targetTime]);

  return (
    <div className="flex items-center gap-1 font-mono text-sm">
      <span className="bg-white/10 px-2 py-1 rounded">{String(timeLeft.h).padStart(2, '0')}</span>
      <span>:</span>
      <span className="bg-white/10 px-2 py-1 rounded">{String(timeLeft.m).padStart(2, '0')}</span>
      <span>:</span>
      <span className="bg-white/10 px-2 py-1 rounded">{String(timeLeft.s).padStart(2, '0')}</span>
    </div>
  );
}

export function SeckillSection() {
  const { seckillItems, grabSeckill } = useActivityStore();
  const [grabbed, setGrabbed] = useState<Record<string, boolean>>({});

  const handleGrab = (itemId: string) => {
    const success = grabSeckill(itemId);
    setGrabbed((prev) => ({ ...prev, [itemId]: true }));
    tracker?.track('seckill_grab', { itemId, success });
    tracker?.funnelStep('conversion', 'seckill_purchase');
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Zap className="h-6 w-6 text-red-400" />
        限时秒杀
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {seckillItems.map((item) => {
          const now = Date.now();
          const started = now >= new Date(item.startTime).getTime();
          const ended = now >= new Date(item.endTime).getTime();
          const soldOut = item.stock <= 0;
          const progress = ((item.totalStock - item.stock) / item.totalStock) * 100;

          return (
            <div key={item.id} className="glass-card p-6 relative overflow-hidden">
              {soldOut && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                  <span className="text-2xl font-bold text-gray-400 rotate-[-15deg]">已售罄</span>
                </div>
              )}

              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">{item.name}</h3>
                {!ended && !started && (
                  <div className="flex items-center gap-1 text-yellow-400 text-xs">
                    <Clock className="h-3 w-3" />
                    即将开始
                  </div>
                )}
                {started && !ended && (
                  <div className="flex items-center gap-1 text-red-400 text-xs animate-pulse">
                    <AlertTriangle className="h-3 w-3" />
                    抢购中
                  </div>
                )}
              </div>

              <div className="flex items-baseline gap-3 mb-4">
                <span className="text-3xl font-bold text-red-400">¥{item.seckillPrice}</span>
                <span className="text-sm text-gray-500 line-through">¥{item.originalPrice}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">
                  {Math.round((1 - item.seckillPrice / item.originalPrice) * 100)}% OFF
                </span>
              </div>

              {/* 库存进度条 */}
              <div className="mb-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>已抢 {item.totalStock - item.stock} 件</span>
                  <span>剩余 {item.stock} 件</span>
                </div>
                <div className="seckill-progress">
                  <div className="seckill-progress-bar" style={{ width: `${progress}%` }} />
                </div>
              </div>

              {/* 倒计时 */}
              {!started && (
                <div className="mb-4">
                  <div className="text-xs text-gray-500 mb-1">距开始</div>
                  <Countdown targetTime={item.startTime} />
                </div>
              )}

              <button
                onClick={() => handleGrab(item.id)}
                disabled={!started || ended || soldOut || grabbed[item.id]}
                className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all ${
                  !started
                    ? 'bg-white/5 text-gray-500 cursor-not-allowed'
                    : ended || soldOut
                    ? 'bg-white/5 text-gray-500 cursor-not-allowed'
                    : grabbed[item.id]
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-gradient-to-r from-red-500 to-orange-500 text-white hover:from-red-600 hover:to-orange-600 active:scale-95'
                }`}
              >
                {grabbed[item.id] ? '已抢到 ✓' : !started ? '即将开始' : ended || soldOut ? '已结束' : '立即抢购'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
