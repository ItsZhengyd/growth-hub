'use client';

import { useState } from 'react';
import { useActivityStore } from '@/lib/store/activityStore';
import { tracker } from '@/lib/tracking/tracker';
import {
  TrendingUp, TrendingDown, Star, Copy, Check,
  Gift, Flame, RotateCw, Share2, Bell
} from 'lucide-react';

interface Props {
  nickname: string;
}

// 模拟行情数据
const MARKETS = [
  { symbol: 'BTC/USDT', price: 67234.5, change: 2.34, volume: '12.3B' },
  { symbol: 'ETH/USDT', price: 3456.78, change: -1.23, volume: '5.6B' },
  { symbol: 'SOL/USDT', price: 178.9, change: 5.67, volume: '2.1B' },
  { symbol: 'BNB/USDT', price: 612.34, change: 0.89, volume: '1.8B' },
];

/**
 * 产品主页面
 * 模拟真实产品的核心功能，每个操作都有埋点
 */
export function DemoProduct({ nickname }: Props) {
  const [activeTab, setActiveTab] = useState<'market' | 'activity' | 'invite'>('market');
  const { checkin, doCheckin, isCheckedToday, lottery, spinLottery, referral, points } = useActivityStore();
  const [copied, setCopied] = useState(false);
  const [lotteryResult, setLotteryResult] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCheckin = () => {
    if (isCheckedToday()) return;
    doCheckin();
    tracker?.track('product_checkin', { streak: checkin.streak + 1 });
    tracker?.funnelStep('engagement', 'daily_checkin');
    showNotify(`签到成功！连续 ${checkin.streak + 1} 天，+${10 + (checkin.streak + 1) * 5} 积分`);
  };

  const handleSpin = () => {
    if (lottery.remainingChances <= 0) return;
    const prize = spinLottery();
    tracker?.track('product_lottery_spin', { prize });
    setLotteryResult(prize);
    showNotify(`🎉 恭喜获得 ${prize}！`);
  };

  const handleCopyRef = async () => {
    const link = `${window.location.origin}/demo?ref=${referral.code}`;
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopied(true);
    tracker?.track('product_referral_copy', { code: referral.code });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTrade = (symbol: string, action: 'buy' | 'sell') => {
    tracker?.track('product_trade_click', { symbol, action });
    tracker?.funnelStep('conversion', 'ftt');
    showNotify(`${action === 'buy' ? '买入' : '卖出'} ${symbol} 模拟订单已提交`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* 通知 */}
      {notification && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl bg-gradient-to-r from-primary-500/20 to-accent-500/20 border border-primary-500/30 text-sm animate-fade-in">
          {notification}
        </div>
      )}

      {/* 用户信息栏 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold">Hi, {nickname} 👋</h2>
          <p className="text-sm text-gray-500">积分余额: <span className="text-primary-400 font-semibold">{points}</span></p>
        </div>
        <button
          onClick={() => { tracker?.click('product_notification_bell'); }}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors relative"
        >
          <Bell className="h-5 w-5 text-gray-400" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center">3</span>
        </button>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-1 p-1 bg-white/5 rounded-xl mb-6">
        {[
          { key: 'market', label: '行情', icon: TrendingUp },
          { key: 'activity', label: '活动', icon: Gift },
          { key: 'invite', label: '邀请', icon: Share2 },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key as any);
              tracker?.click('product_tab_switch', { tab: tab.key });
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key ? 'bg-primary-500/20 text-primary-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* 行情 Tab */}
      {activeTab === 'market' && (
        <div className="space-y-3">
          {MARKETS.map((m) => (
            <div key={m.symbol} className="glass-card p-4 flex items-center justify-between">
              <div>
                <div className="font-semibold">{m.symbol}</div>
                <div className="text-xs text-gray-500">Vol: {m.volume}</div>
              </div>
              <div className="text-right">
                <div className="font-mono font-semibold">${m.price.toLocaleString()}</div>
                <div className={`text-xs flex items-center gap-1 justify-end ${m.change > 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {m.change > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {m.change > 0 ? '+' : ''}{m.change}%
                </div>
              </div>
              <div className="flex gap-2 ml-4">
                <button onClick={() => handleTrade(m.symbol, 'buy')} className="px-3 py-1.5 text-xs rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors">
                  买入
                </button>
                <button onClick={() => handleTrade(m.symbol, 'sell')} className="px-3 py-1.5 text-xs rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                  卖出
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 活动 Tab */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          {/* 签到 */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-400" />
                <span className="font-semibold">每日签到</span>
              </div>
              <span className="text-sm text-gray-500">连续 {checkin.streak} 天</span>
            </div>
            <button
              onClick={handleCheckin}
              disabled={isCheckedToday()}
              className={`w-full py-3 rounded-xl font-semibold transition-all ${
                isCheckedToday() ? 'bg-white/5 text-gray-500 cursor-not-allowed' : 'btn-primary'
              }`}
            >
              {isCheckedToday() ? '✓ 今日已签到' : '立即签到'}
            </button>
          </div>

          {/* 抽奖 */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-400" />
                <span className="font-semibold">幸运抽奖</span>
              </div>
              <span className="text-sm text-gray-500">剩余 {lottery.remainingChances} 次</span>
            </div>
            <button
              onClick={handleSpin}
              disabled={lottery.remainingChances <= 0}
              className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                lottery.remainingChances <= 0 ? 'bg-white/5 text-gray-500 cursor-not-allowed' : 'btn-primary'
              }`}
            >
              <RotateCw className="h-4 w-4" />
              {lottery.remainingChances <= 0 ? '次数已用完' : '抽奖'}
            </button>
            {lotteryResult && (
              <p className="text-center text-sm text-primary-400 mt-3">🎉 {lotteryResult}</p>
            )}
          </div>
        </div>
      )}

      {/* 邀请 Tab */}
      {activeTab === 'invite' && (
        <div className="space-y-4">
          <div className="glass-card p-6 text-center">
            <Share2 className="h-10 w-10 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">邀请好友，各得奖励</h3>
            <p className="text-sm text-gray-400 mb-6">每邀请一位好友注册，双方各得 200 积分</p>

            <div className="mb-4">
              <label className="text-xs text-gray-500 mb-1 block">我的邀请码</label>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-4 py-3 bg-white/5 rounded-xl font-mono text-lg text-primary-400 font-bold">
                  {referral.code}
                </div>
                <button onClick={handleCopyRef} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                  {copied ? <Check className="h-5 w-5 text-green-400" /> : <Copy className="h-5 w-5 text-gray-400" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-white/5 rounded-xl">
                <div className="text-xl font-bold">{referral.invited}</div>
                <div className="text-xs text-gray-500">已邀请</div>
              </div>
              <div className="p-3 bg-white/5 rounded-xl">
                <div className="text-xl font-bold">{referral.converted}</div>
                <div className="text-xs text-gray-500">已转化</div>
              </div>
              <div className="p-3 bg-white/5 rounded-xl">
                <div className="text-xl font-bold text-primary-400">¥{referral.totalEarned}</div>
                <div className="text-xs text-gray-500">累计奖励</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
