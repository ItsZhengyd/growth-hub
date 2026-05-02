'use client';

import { useState } from 'react';
import { tracker } from '@/lib/tracking/tracker';
import { DemoLanding } from './DemoLanding';
import { DemoRegister } from './DemoRegister';
import { DemoOnboarding } from './DemoOnboarding';
import { DemoProduct } from './DemoProduct';
import { DemoTrackingPanel } from './DemoTrackingPanel';

/**
 * C 端产品体验 Demo
 * 模拟真实用户从落地页 → 注册 → 新手引导 → 使用产品的完整链路
 * 每一步都有真实的埋点上报
 */

export type DemoStep = 'landing' | 'register' | 'onboarding' | 'product';

export function DemoApp() {
  const [step, setStep] = useState<DemoStep>('landing');
  const [user, setUser] = useState<{ nickname: string; phone: string } | null>(null);
  const [refCode, setRefCode] = useState('');

  // 模拟从 URL 读取 ref 参数
  useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setRefCode(ref);
        tracker?.track('referral_link_click', { refCode: ref });
      }
    }
  });

  const goTo = (next: DemoStep) => {
    tracker?.funnelStep('user_journey', next);
    setStep(next);
  };

  const handleRegister = (nickname: string, phone: string) => {
    setUser({ nickname, phone });
    tracker?.track('register_complete', { nickname, hasRefCode: !!refCode });
    tracker?.funnelStep('conversion', 'register');
    goTo('onboarding');
  };

  const handleOnboardingDone = () => {
    tracker?.track('onboarding_complete');
    tracker?.funnelStep('conversion', 'ftd');
    goTo('product');
  };

  return (
    <div className="min-h-screen relative">
      {/* 顶部提示条 */}
      <div className="bg-gradient-to-r from-primary-500/20 to-accent-500/20 border-b border-white/10 px-4 py-2 text-center text-xs text-gray-400">
        🔬 C 端产品体验 Demo — 所有操作均会触发真实埋点，右下角可查看埋点日志
      </div>

      {step === 'landing' && (
        <DemoLanding
          refCode={refCode}
          onRegister={() => goTo('register')}
        />
      )}
      {step === 'register' && (
        <DemoRegister
          refCode={refCode}
          onComplete={handleRegister}
          onBack={() => goTo('landing')}
        />
      )}
      {step === 'onboarding' && user && (
        <DemoOnboarding
          nickname={user.nickname}
          onComplete={handleOnboardingDone}
        />
      )}
      {step === 'product' && user && (
        <DemoProduct nickname={user.nickname} />
      )}

      {/* 埋点实时日志面板 */}
      <DemoTrackingPanel />
    </div>
  );
}
