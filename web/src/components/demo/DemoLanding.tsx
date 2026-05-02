'use client';

import { useEffect, useRef, useState } from 'react';
import { Zap, Star, Shield, TrendingUp, ArrowRight, ChevronDown } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

interface Props {
  refCode: string;
  onRegister: () => void;
}

/**
 * C 端落地页
 * 埋点：页面浏览、滚动深度、CTA 点击、退出意图
 */
export function DemoLanding({ refCode, onRegister }: Props) {
  const [scrollDepth, setScrollDepth] = useState(0);
  const [showExitModal, setShowExitModal] = useState(false);
  const exitShown = useRef(false);

  useEffect(() => {
    tracker?.pageView('/demo/landing');
    tracker?.track('landing_view', { source: refCode ? 'referral' : 'direct' });

    // 滚动深度追踪
    const handleScroll = () => {
      const depth = Math.round(
        (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
      );
      if (depth > scrollDepth) {
        setScrollDepth(depth);
        // 每 25% 上报一次
        if (depth >= 25 && scrollDepth < 25) tracker?.track('scroll_depth', { depth: 25 });
        if (depth >= 50 && scrollDepth < 50) tracker?.track('scroll_depth', { depth: 50 });
        if (depth >= 75 && scrollDepth < 75) tracker?.track('scroll_depth', { depth: 75 });
        if (depth >= 100 && scrollDepth < 100) tracker?.track('scroll_depth', { depth: 100 });
      }
    };

    // 退出意图检测
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY < 10 && !exitShown.current) {
        exitShown.current = true;
        setShowExitModal(true);
        tracker?.track('exit_intent_detected');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [refCode, scrollDepth]);

  const handleCTA = () => {
    tracker?.click('landing_cta_primary');
    tracker?.funnelStep('conversion', 'cta_click');
    onRegister();
  };

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 py-20 sm:py-32">
        <div className="absolute inset-0 bg-gradient-to-b from-primary-900/30 via-transparent to-transparent" />
        <div className="absolute top-20 left-1/4 w-80 h-80 bg-primary-500/15 rounded-full blur-3xl" />
        <div className="absolute top-32 right-1/4 w-80 h-80 bg-accent-500/15 rounded-full blur-3xl" />

        <div className="relative max-w-4xl mx-auto text-center">
          {refCode && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm mb-6">
              🎁 好友邀请专属福利 — 注册即送 200 积分
            </div>
          )}

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-6">
            <span className="gradient-text">让你的资产</span>
            <br />
            <span className="text-white">智能增长</span>
          </h1>

          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-10">
            AI 驱动的智能投资平台，提供实时行情分析、自动化交易策略、
            社区跟单等一站式服务。已有超过 10 万用户信赖。
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <button onClick={handleCTA} className="btn-primary text-lg px-8 py-4 flex items-center gap-2">
              免费注册
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              onClick={() => {
                tracker?.click('landing_cta_secondary');
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-secondary text-lg px-8 py-4"
            >
              了解更多
            </button>
          </div>

          <div className="flex items-center justify-center gap-8 text-sm text-gray-500">
            <span>🔒 资金安全保障</span>
            <span>📊 10万+ 用户</span>
            <span>⚡ 毫秒级响应</span>
          </div>

          <div className="mt-12 animate-bounce">
            <ChevronDown className="h-6 w-6 text-gray-600 mx-auto" />
          </div>
        </div>
      </section>

      {/* 功能亮点 */}
      <section id="features" className="px-4 py-20 max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">为什么选择我们</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: TrendingUp, title: 'AI 智能分析', desc: '基于深度学习的行情预测，准确率超过 85%', color: 'from-blue-500 to-cyan-500' },
            { icon: Zap, title: '极速交易', desc: '毫秒级订单执行，不错过任何机会', color: 'from-orange-500 to-red-500' },
            { icon: Star, title: '社区跟单', desc: '一键跟随顶级交易员策略，轻松获利', color: 'from-purple-500 to-violet-500' },
            { icon: Shield, title: '安全可靠', desc: '银行级加密，多重风控保障资金安全', color: 'from-green-500 to-emerald-500' },
          ].map((f, i) => (
            <div
              key={f.title}
              className="glass-card p-6 hover:border-white/20 transition-all cursor-pointer"
              onClick={() => tracker?.click('feature_card', { feature: f.title, index: i })}
            >
              <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${f.color} mb-4`}>
                <f.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-gray-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 社会证明 */}
      <section className="px-4 py-20 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12">用户评价</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: '张***', text: '用了3个月，收益稳定增长，AI分析很准', rating: 5 },
              { name: '李***', text: '跟单功能太方便了，适合我这种新手', rating: 5 },
              { name: 'Mike***', text: '界面简洁，操作流畅，推荐！', rating: 4 },
            ].map((r) => (
              <div key={r.name} className="glass-card p-6 text-left">
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-300 mb-3">"{r.text}"</p>
                <p className="text-xs text-gray-500">— {r.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 底部 CTA */}
      <section className="px-4 py-20">
        <div className="max-w-2xl mx-auto text-center glass-card p-12">
          <h2 className="text-2xl font-bold mb-4">准备好开始了吗？</h2>
          <p className="text-gray-400 mb-8">注册即送新手礼包，0 门槛体验全部功能</p>
          <button onClick={handleCTA} className="btn-primary text-lg px-10 py-4">
            立即注册
          </button>
        </div>
      </section>

      {/* 退出意图弹窗 */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-md mx-4 text-center">
            <div className="text-4xl mb-4">🎁</div>
            <h3 className="text-xl font-bold mb-2">等一下！</h3>
            <p className="text-gray-400 mb-6">
              现在注册可获得限时专属福利：<br />
              <span className="text-primary-400 font-semibold">500 积分 + 7 天 VIP 体验</span>
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  tracker?.click('exit_modal_cta');
                  setShowExitModal(false);
                  onRegister();
                }}
                className="btn-primary flex-1"
              >
                领取福利
              </button>
              <button
                onClick={() => {
                  tracker?.click('exit_modal_close');
                  setShowExitModal(false);
                }}
                className="btn-secondary flex-1"
              >
                再看看
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
