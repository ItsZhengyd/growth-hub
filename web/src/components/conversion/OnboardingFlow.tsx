'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, User, Phone, Zap, Gift } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

const STEPS = [
  { key: 'step1', icon: User, color: 'from-blue-500 to-cyan-500' },
  { key: 'step2', icon: Phone, color: 'from-purple-500 to-violet-500' },
  { key: 'step3', icon: Zap, color: 'from-orange-500 to-red-500' },
  { key: 'step4', icon: Gift, color: 'from-green-500 to-emerald-500' },
] as const;

export function OnboardingFlow() {
  const t = useTranslations('conversion.onboarding');
  const [completedSteps, setCompletedSteps] = useState<number[]>([0]);

  const completeStep = (index: number) => {
    if (completedSteps.includes(index)) return;
    setCompletedSteps((prev) => [...prev, index]);
    tracker?.funnelStep('onboarding', STEPS[index].key);
  };

  const progress = (completedSteps.length / STEPS.length) * 100;

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-bold mb-2">{t('title')}</h3>
      <p className="text-sm text-gray-400 mb-6">
        {t('progress', { percent: Math.round(progress).toString() })}
      </p>

      {/* 进度条 */}
      <div className="w-full h-2 bg-white/10 rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 步骤 */}
      <div className="space-y-4">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const completed = completedSteps.includes(i);
          const isNext = !completed && completedSteps.includes(i - 1);

          return (
            <div
              key={step.key}
              className={`flex items-center gap-4 p-4 rounded-xl transition-all cursor-pointer ${
                completed
                  ? 'bg-white/5 opacity-60'
                  : isNext || i === 0
                  ? 'bg-white/5 hover:bg-white/10 border border-primary-500/20'
                  : 'bg-white/5 opacity-40'
              }`}
              onClick={() => (isNext || (i === 0 && !completed)) && completeStep(i)}
              role="button"
              tabIndex={0}
              aria-label={`Step ${i + 1}: ${t(step.key)}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                completed
                  ? 'bg-green-500'
                  : `bg-gradient-to-br ${step.color}`
              }`}>
                {completed ? (
                  <Check className="h-5 w-5 text-white" />
                ) : (
                  <Icon className="h-5 w-5 text-white" />
                )}
              </div>
              <div className="flex-1">
                <div className={`text-sm font-medium ${completed ? 'line-through text-gray-500' : ''}`}>
                  {t(step.key)}
                </div>
              </div>
              {!completed && (isNext || i === 0) && (
                <span className="text-xs px-3 py-1 rounded-full bg-primary-500/20 text-primary-400">
                  去完成
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
