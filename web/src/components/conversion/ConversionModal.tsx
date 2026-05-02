'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { X, Gift, Clock, ArrowRight } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

/**
 * 转化弹窗组件
 *
 * 面试要点：
 * 1. 触发时机策略：基于用户行为（停留时间、滚动深度、退出意图）
 * 2. 频控机制：同一用户在一定时间内不重复展示
 * 3. A/B 测试集成：不同弹窗样式/文案的效果对比
 * 4. 埋点上报：曝光、点击、关闭事件
 */
export function ConversionModal() {
  const t = useTranslations('conversion.modal');
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5分钟倒计时

  useEffect(() => {
    // 模拟：3秒后展示弹窗（实际场景基于用户行为触发）
    const timer = setTimeout(() => {
      setShowModal(true);
      tracker?.impression('conversion_modal');
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!showModal) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [showModal]);

  const handleCTA = () => {
    tracker?.click('conversion_modal_cta');
    tracker?.funnelStep('conversion', 'modal_click');
    setShowModal(false);
  };

  const handleClose = () => {
    tracker?.click('conversion_modal_close');
    setShowModal(false);
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  return (
    <div className="glass-card p-6">
      <h3 className="text-lg font-bold mb-4">转化弹窗演示</h3>
      <p className="text-sm text-gray-400 mb-6">
        智能触发的转化弹窗，基于用户行为（停留时间、滚动深度、退出意图）自动展示
      </p>

      {/* 弹窗预览 */}
      <div className={`relative rounded-2xl overflow-hidden transition-all duration-500 ${
        showModal ? 'opacity-100 scale-100' : 'opacity-50 scale-95'
      }`}>
        <div className="bg-gradient-to-br from-primary-900/80 to-accent-900/80 border border-white/10 rounded-2xl p-8">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>

          <div className="text-center">
            <div className="inline-flex p-3 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 mb-4">
              <Gift className="h-8 w-8 text-white" />
            </div>

            <h4 className="text-xl font-bold mb-2">{t('offer')}</h4>
            <p className="text-sm text-gray-400 mb-4">{t('desc')}</p>

            {/* 倒计时 */}
            <div className="flex items-center justify-center gap-2 mb-6">
              <Clock className="h-4 w-4 text-yellow-400" />
              <span className="font-mono text-yellow-400">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
            </div>

            {/* 优惠内容 */}
            <div className="space-y-2 mb-6">
              {[
                '首次存款享 100% 奖金匹配',
                '完成首笔交易送 500 积分',
                '邀请好友双方各得 ¥20',
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-gray-300">
                  <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                    <span className="text-green-400 text-xs">✓</span>
                  </div>
                  {item}
                </div>
              ))}
            </div>

            <button
              onClick={handleCTA}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {t('cta')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 触发策略说明 */}
      <div className="mt-6 space-y-2 text-xs text-gray-500">
        <div className="font-semibold text-gray-400">触发策略：</div>
        <div>• 用户停留 &gt; 30s 且未操作</div>
        <div>• 滚动深度 &gt; 70% 未转化</div>
        <div>• 检测到退出意图（鼠标移向关闭按钮）</div>
        <div>• 频控：同一用户 24h 内最多展示 2 次</div>
      </div>
    </div>
  );
}
