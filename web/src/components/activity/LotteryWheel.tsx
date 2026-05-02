'use client';

import { useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useActivityStore } from '@/lib/store/activityStore';
import { Sparkles, RotateCw } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

const SEGMENTS = [
  { label: '100积分', color: '#3b82f6' },
  { label: '谢谢参与', color: '#6b7280' },
  { label: '200积分', color: '#8b5cf6' },
  { label: '¥10券', color: '#f59e0b' },
  { label: '500积分', color: '#10b981' },
  { label: '¥50券', color: '#ef4444' },
  { label: '神秘大奖', color: '#d946ef' },
  { label: '100积分', color: '#06b6d4' },
];

export function LotteryWheel() {
  const t = useTranslations('activity.lottery');
  const { lottery, spinLottery } = useActivityStore();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<string | null>(null);

  const handleSpin = () => {
    if (spinning || lottery.remainingChances <= 0) return;

    setSpinning(true);
    setResult(null);

    const prize = spinLottery();
    tracker?.track('lottery_spin', { prize });
    tracker?.funnelStep('engagement', 'lottery');

    // 随机旋转角度
    const newRotation = rotation + 1440 + Math.random() * 360;
    setRotation(newRotation);

    setTimeout(() => {
      setSpinning(false);
      setResult(prize);
    }, 4000);
  };

  return (
    <div className="glass-card p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-400" />
            {t('title')}
          </h2>
          <p className="text-sm text-gray-400 mt-1">{t('desc')}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-accent-400">{lottery.remainingChances}</div>
          <div className="text-xs text-gray-500">剩余次数</div>
        </div>
      </div>

      {/* 转盘 */}
      <div className="wheel-container mb-6">
        <svg viewBox="0 0 300 300" className="w-full h-full">
          <g
            transform={`rotate(${rotation} 150 150)`}
            className="wheel-spin"
            style={{ transform: `rotate(${rotation}deg)`, transformOrigin: '150px 150px' }}
          >
            {SEGMENTS.map((seg, i) => {
              const angle = (360 / SEGMENTS.length) * i;
              const rad = (angle * Math.PI) / 180;
              const nextRad = ((angle + 360 / SEGMENTS.length) * Math.PI) / 180;
              const x1 = 150 + 140 * Math.cos(rad);
              const y1 = 150 + 140 * Math.sin(rad);
              const x2 = 150 + 140 * Math.cos(nextRad);
              const y2 = 150 + 140 * Math.sin(nextRad);

              const midAngle = angle + 360 / SEGMENTS.length / 2;
              const midRad = (midAngle * Math.PI) / 180;
              const textX = 150 + 90 * Math.cos(midRad);
              const textY = 150 + 90 * Math.sin(midRad);

              return (
                <g key={i}>
                  <path
                    d={`M150,150 L${x1},${y1} A140,140 0 0,1 ${x2},${y2} Z`}
                    fill={seg.color}
                    opacity={0.8}
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                  <text
                    x={textX}
                    y={textY}
                    fill="white"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midAngle} ${textX} ${textY})`}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
          </g>
          {/* 指针 */}
          <polygon points="150,10 140,40 160,40" fill="white" />
          {/* 中心按钮 */}
          <circle cx="150" cy="150" r="30" fill="white" opacity="0.9" />
          <text x="150" y="150" textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight="bold" fill="#1f2937">
            GO
          </text>
        </svg>
      </div>

      {/* 抽奖按钮 */}
      <button
        onClick={handleSpin}
        disabled={spinning || lottery.remainingChances <= 0}
        className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
          spinning || lottery.remainingChances <= 0
            ? 'bg-white/5 text-gray-500 cursor-not-allowed'
            : 'btn-primary'
        }`}
      >
        <RotateCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
        {spinning ? '抽奖中...' : lottery.remainingChances <= 0 ? t('noChance') : t('spin')}
      </button>

      {/* 结果 */}
      {result && (
        <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-primary-500/10 to-accent-500/10 border border-primary-500/20 text-center">
          <span className="text-lg font-bold gradient-text">🎉 恭喜获得 {result}！</span>
        </div>
      )}

      {/* 历史记录 */}
      {lottery.history.length > 0 && (
        <div className="mt-4">
          <div className="text-xs text-gray-500 mb-2">最近记录</div>
          <div className="flex flex-wrap gap-2">
            {lottery.history.slice(0, 5).map((h, i) => (
              <span key={i} className="text-xs px-2 py-1 rounded-full bg-white/5 text-gray-400">
                {h.prize}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
