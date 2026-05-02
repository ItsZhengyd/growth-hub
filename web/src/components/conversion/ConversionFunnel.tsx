'use client';

import { useTranslations } from 'next-intl';
import { TrendingDown, ArrowDown } from 'lucide-react';

const FUNNEL_DATA = [
  { key: 'visit', value: 100000, rate: 100 },
  { key: 'register', value: 23500, rate: 23.5 },
  { key: 'ftd', value: 8200, rate: 34.9 },
  { key: 'ftt', value: 5100, rate: 62.2 },
  { key: 'repurchase', value: 2800, rate: 54.9 },
];

export function ConversionFunnel() {
  const t = useTranslations('conversion.funnel');

  return (
    <div className="glass-card p-8">
      <h2 className="text-xl font-bold mb-8 flex items-center gap-2">
        <TrendingDown className="h-5 w-5 text-blue-400" />
        转化漏斗可视化
      </h2>

      <div className="space-y-4">
        {FUNNEL_DATA.map((step, i) => {
          const widthPercent = (step.value / FUNNEL_DATA[0].value) * 100;
          const dropRate = i > 0
            ? ((FUNNEL_DATA[i - 1].value - step.value) / FUNNEL_DATA[i - 1].value * 100).toFixed(1)
            : null;

          return (
            <div key={step.key}>
              {i > 0 && (
                <div className="flex items-center justify-center gap-2 py-2 text-xs text-gray-500">
                  <ArrowDown className="h-3 w-3" />
                  <span>转化率 {step.rate}% · 流失 {dropRate}%</span>
                </div>
              )}
              <div className="flex items-center gap-4">
                <div className="w-24 text-sm text-gray-400 text-right shrink-0">
                  {t(step.key)}
                </div>
                <div className="flex-1 relative">
                  <div
                    className="funnel-bar flex items-center px-4"
                    style={{
                      width: `${widthPercent}%`,
                      opacity: 1 - i * 0.12,
                    }}
                  >
                    <span className="text-white text-sm font-semibold whitespace-nowrap">
                      {step.value.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="w-16 text-sm text-gray-500 shrink-0">
                  {step.rate}%
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 关键指标 */}
      <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-400">23.5%</div>
          <div className="text-xs text-gray-500">注册转化率</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-400">8.2%</div>
          <div className="text-xs text-gray-500">整体FTD率</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">2.8%</div>
          <div className="text-xs text-gray-500">整体复购率</div>
        </div>
      </div>
    </div>
  );
}
