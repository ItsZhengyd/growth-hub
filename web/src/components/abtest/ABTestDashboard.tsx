'use client';

import { useState } from 'react';
import { FlaskConical, Play, Pause, CheckCircle, TrendingUp, AlertCircle } from 'lucide-react';
import {
  mockExperiments,
  mockResults,
  calculateSignificance,
  calculateMinSampleSize,
  type Experiment,
} from '@/lib/abtest/engine';

const statusConfig = {
  running: { icon: Play, color: 'text-green-400', bg: 'bg-green-500/20', label: '运行中' },
  paused: { icon: Pause, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: '已暂停' },
  completed: { icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-500/20', label: '已完成' },
};

export function ABTestDashboard() {
  const [selectedExp, setSelectedExp] = useState<Experiment>(mockExperiments[0]);

  const results = mockResults[selectedExp.id] || [];
  const controlResult = results.find((r) => r.variantId === 'control');

  // 计算统计显著性
  const significanceResults = results
    .filter((r) => r.variantId !== 'control')
    .map((r) => {
      if (!controlResult) return { ...r, significance: null };
      const sig = calculateSignificance(
        controlResult.conversions,
        controlResult.sampleSize,
        r.conversions,
        r.sampleSize
      );
      return { ...r, significance: sig };
    });

  // 最小样本量计算
  const minSample = calculateMinSampleSize(0.05, 0.1);

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <FlaskConical className="h-8 w-8 text-pink-400" />
        <h1 className="text-3xl font-bold gradient-text">A/B 实验平台</h1>
      </div>
      <p className="text-gray-400 mb-10">流量分桶 · 多变体实验 · 统计显著性分析</p>

      {/* 实验列表 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {mockExperiments.map((exp) => {
          const status = statusConfig[exp.status];
          const StatusIcon = status.icon;
          const isSelected = selectedExp.id === exp.id;

          return (
            <button
              key={exp.id}
              onClick={() => setSelectedExp(exp)}
              className={`glass-card p-5 text-left transition-all ${
                isSelected ? 'border-primary-500/50 bg-primary-500/5' : 'hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${status.bg} ${status.color}`}>
                  <StatusIcon className="h-3 w-3" />
                  {status.label}
                </span>
                <span className="text-xs text-gray-500">{exp.id}</span>
              </div>
              <h3 className="font-semibold mb-1">{exp.name}</h3>
              <p className="text-xs text-gray-500">{exp.description}</p>
              <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
                <span>{exp.variants.length} 个变体</span>
                <span>·</span>
                <span>目标: {exp.targetMetric}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 实验详情 */}
      <div className="glass-card p-8 mb-8">
        <h2 className="text-xl font-bold mb-6">{selectedExp.name} - 实验结果</h2>

        {/* 变体对比 */}
        <div className="space-y-4 mb-8">
          {results.map((result) => {
            const variant = selectedExp.variants.find((v) => v.id === result.variantId);
            const isControl = variant?.isControl;
            const sigResult = significanceResults.find((s) => s.variantId === result.variantId);

            return (
              <div
                key={result.variantId}
                className={`p-5 rounded-xl ${
                  isControl ? 'bg-white/5' : 'bg-white/5 border border-white/10'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      isControl ? 'bg-gray-500/20 text-gray-400' : 'bg-primary-500/20 text-primary-400'
                    }`}>
                      {isControl ? '对照组' : '实验组'}
                    </span>
                    <span className="font-semibold">{variant?.name}</span>
                  </div>
                  {!isControl && result.isSignificant && (
                    <span className="flex items-center gap-1 text-xs text-green-400">
                      <TrendingUp className="h-3 w-3" />
                      显著提升 +{result.lift.toFixed(1)}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">样本量</div>
                    <div className="text-lg font-bold">{result.sampleSize.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">转化数</div>
                    <div className="text-lg font-bold">{result.conversions.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">转化率</div>
                    <div className="text-lg font-bold">{result.conversionRate.toFixed(2)}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">置信度</div>
                    <div className={`text-lg font-bold ${
                      result.confidence > 95 ? 'text-green-400' : result.confidence > 80 ? 'text-yellow-400' : 'text-gray-400'
                    }`}>
                      {isControl ? '-' : `${result.confidence.toFixed(1)}%`}
                    </div>
                  </div>
                </div>

                {/* 转化率可视化 */}
                <div className="mt-4">
                  <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        isControl
                          ? 'bg-gray-500'
                          : result.isSignificant
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                          : 'bg-gradient-to-r from-primary-500 to-accent-500'
                      }`}
                      style={{ width: `${result.conversionRate * 10}%` }}
                    />
                  </div>
                </div>

                {/* 统计显著性详情 */}
                {sigResult?.significance && (
                  <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                    <span>Z-score: {sigResult.significance.zScore.toFixed(3)}</span>
                    <span>p-value: {sigResult.significance.pValue.toFixed(4)}</span>
                    <span className={sigResult.significance.isSignificant ? 'text-green-400' : 'text-yellow-400'}>
                      {sigResult.significance.isSignificant ? '✓ 统计显著' : '⚠ 尚未显著'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 最小样本量计算器 */}
        <div className="p-5 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="h-4 w-4 text-yellow-400" />
            <span className="text-sm font-semibold">样本量计算器</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-gray-500">基准转化率</div>
              <div className="font-semibold">5.0%</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">最小可检测效应 (MDE)</div>
              <div className="font-semibold">10%</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">统计功效</div>
              <div className="font-semibold">80%</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">每组最小样本量</div>
              <div className="font-semibold text-primary-400">{minSample.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 流量分桶可视化 */}
      <div className="glass-card p-8">
        <h2 className="text-xl font-bold mb-6">流量分桶</h2>
        <div className="flex items-center gap-1 h-12 rounded-xl overflow-hidden">
          {selectedExp.variants.map((variant, i) => {
            const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500'];
            return (
              <div
                key={variant.id}
                className={`h-full ${colors[i % colors.length]} flex items-center justify-center text-xs font-semibold text-white transition-all`}
                style={{ width: `${variant.weight}%` }}
              >
                {variant.name.split('（')[0]} ({variant.weight}%)
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 mt-3">
          基于用户ID的确定性哈希分桶，保证同一用户始终进入同一实验组
        </p>
      </div>
    </div>
  );
}
