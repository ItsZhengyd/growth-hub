'use client';

import { useState } from 'react';
import { User, CreditCard, BarChart3, Gift, Check, ArrowRight } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

interface Props {
  nickname: string;
  onComplete: () => void;
}

const STEPS = [
  { key: 'profile', icon: User, title: '完善资料', desc: '设置头像和个人信息', color: 'from-blue-500 to-cyan-500' },
  { key: 'deposit', icon: CreditCard, title: '首次充值', desc: '充值任意金额即可获得 100% 奖金', color: 'from-green-500 to-emerald-500' },
  { key: 'trade', icon: BarChart3, title: '首笔交易', desc: '完成一笔交易体验平台功能', color: 'from-purple-500 to-violet-500' },
  { key: 'reward', icon: Gift, title: '领取礼包', desc: '新手大礼包等你来拿', color: 'from-orange-500 to-red-500' },
];

/**
 * 新手引导流程
 * 埋点：每步完成、跳过、总耗时
 */
export function DemoOnboarding({ nickname, onComplete }: Props) {
  const [completed, setCompleted] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);

  const completeStep = (key: string) => {
    if (completed.includes(key)) return;

    tracker?.track('onboarding_step_complete', { step: key, index: current });
    tracker?.funnelStep('onboarding', key);

    const next = [...completed, key];
    setCompleted(next);

    if (next.length === STEPS.length) {
      tracker?.track('onboarding_all_complete', { totalSteps: STEPS.length });
      setTimeout(onComplete, 800);
    } else {
      setCurrent(current + 1);
    }
  };

  const skip = () => {
    tracker?.track('onboarding_skip', { completedSteps: completed.length });
    onComplete();
  };

  const progress = (completed.length / STEPS.length) * 100;

  return (
    <div className="min-h-[calc(100vh-40px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">欢迎，{nickname}！👋</h1>
          <p className="text-gray-400">完成以下步骤，解锁全部功能和新手奖励</p>
        </div>

        {/* 进度条 */}
        <div className="mb-8">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>进度 {completed.length}/{STEPS.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* 步骤列表 */}
        <div className="space-y-3 mb-8">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const isDone = completed.includes(step.key);
            const isCurrent = i === current && !isDone;

            return (
              <div
                key={step.key}
                className={`glass-card p-5 transition-all ${
                  isDone ? 'opacity-60' : isCurrent ? 'border-primary-500/30 bg-primary-500/5' : 'opacity-40'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    isDone ? 'bg-green-500' : `bg-gradient-to-br ${step.color}`
                  }`}>
                    {isDone ? <Check className="h-6 w-6 text-white" /> : <Icon className="h-6 w-6 text-white" />}
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-semibold ${isDone ? 'line-through text-gray-500' : ''}`}>{step.title}</h3>
                    <p className="text-xs text-gray-500">{step.desc}</p>
                  </div>
                  {isCurrent && (
                    <button
                      onClick={() => completeStep(step.key)}
                      className="btn-primary text-sm px-4 py-2 flex items-center gap-1"
                    >
                      完成 <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  {isDone && (
                    <span className="text-green-400 text-sm">✓</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button onClick={skip} className="w-full text-center text-sm text-gray-600 hover:text-gray-400 transition-colors">
          跳过，稍后完成
        </button>
      </div>
    </div>
  );
}
