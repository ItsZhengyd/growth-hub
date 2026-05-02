'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useActivityStore } from '@/lib/store/activityStore';
import { Copy, Check, Users, UserCheck, TrendingUp, Coins, Share2, Gift, Trophy } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

const LEADERBOARD = [
  { rank: 1, name: 'Alex***', count: 156, avatar: '🥇' },
  { rank: 2, name: 'Bob***', count: 132, avatar: '🥈' },
  { rank: 3, name: 'Carol***', count: 98, avatar: '🥉' },
  { rank: 4, name: 'David***', count: 87, avatar: '👤' },
  { rank: 5, name: 'Eve***', count: 76, avatar: '👤' },
  { rank: 6, name: 'Frank***', count: 65, avatar: '👤' },
  { rank: 7, name: 'Grace***', count: 54, avatar: '👤' },
  { rank: 8, name: 'Henry***', count: 43, avatar: '👤' },
];

const REWARD_TIERS = [
  { count: 5, reward: '¥50 优惠券', unlocked: true },
  { count: 10, reward: 'VIP 月卡', unlocked: true },
  { count: 20, reward: '¥200 现金', unlocked: false },
  { count: 50, reward: '年度VIP', unlocked: false },
  { count: 100, reward: '¥1000 现金', unlocked: false },
];

export function ReferralDashboard() {
  const t = useTranslations('referral');
  const { referral, generateReferralLink } = useActivityStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    generateReferralLink();
    tracker?.pageView('/referral');
  }, [generateReferralLink]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      tracker?.track('referral_copy_link');
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const stats = [
    { icon: Users, label: t('stats.invited'), value: referral.invited, color: 'text-blue-400' },
    { icon: UserCheck, label: t('stats.registered'), value: referral.registered, color: 'text-green-400' },
    { icon: TrendingUp, label: t('stats.converted'), value: referral.converted, color: 'text-purple-400' },
    { icon: Coins, label: t('stats.earned'), value: `¥${referral.totalEarned}`, color: 'text-yellow-400' },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Share2 className="h-8 w-8 text-green-400" />
        <h1 className="text-3xl font-bold gradient-text">{t('title')}</h1>
      </div>
      <p className="text-gray-400 mb-10">{t('subtitle')}</p>

      {/* 邀请码和链接 */}
      <div className="glass-card p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-sm text-gray-400 mb-2 block">{t('myCode')}</label>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-4 py-3 bg-white/5 rounded-xl font-mono text-lg font-bold text-primary-400">
                {referral.code}
              </div>
              <button
                onClick={() => handleCopy(referral.code)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Copy referral code"
              >
                {copied ? <Check className="h-5 w-5 text-green-400" /> : <Copy className="h-5 w-5 text-gray-400" />}
              </button>
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-2 block">{t('myLink')}</label>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-4 py-3 bg-white/5 rounded-xl text-sm text-gray-300 truncate">
                {referral.link || '生成中...'}
              </div>
              <button
                onClick={() => handleCopy(referral.link)}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Copy referral link"
              >
                {copied ? <Check className="h-5 w-5 text-green-400" /> : <Copy className="h-5 w-5 text-gray-400" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            <stat.icon className={`h-5 w-5 ${stat.color} mb-3`} />
            <div className="text-2xl font-bold">{stat.value}</div>
            <div className="text-sm text-gray-500">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 奖励阶梯 */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Gift className="h-5 w-5 text-accent-400" />
            奖励阶梯
          </h3>
          <div className="space-y-3">
            {REWARD_TIERS.map((tier) => (
              <div
                key={tier.count}
                className={`flex items-center justify-between p-3 rounded-xl transition-all ${
                  tier.unlocked
                    ? 'bg-gradient-to-r from-primary-500/10 to-accent-500/10 border border-primary-500/20'
                    : 'bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    tier.unlocked ? 'bg-primary-500 text-white' : 'bg-white/10 text-gray-500'
                  }`}>
                    {tier.count}
                  </div>
                  <span className={tier.unlocked ? 'text-white' : 'text-gray-500'}>
                    邀请 {tier.count} 人
                  </span>
                </div>
                <span className={`text-sm font-semibold ${tier.unlocked ? 'text-primary-400' : 'text-gray-600'}`}>
                  {tier.reward} {tier.unlocked && '✓'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 排行榜 */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-400" />
            {t('leaderboard.title')}
          </h3>
          <div className="space-y-2">
            {LEADERBOARD.map((user) => (
              <div
                key={user.rank}
                className={`flex items-center justify-between p-3 rounded-xl ${
                  user.rank <= 3 ? 'bg-white/5' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl w-8 text-center">{user.avatar}</span>
                  <span className="text-sm">{user.name}</span>
                </div>
                <span className="text-sm font-semibold text-gray-400">{user.count} 人</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 活动规则 */}
      <div className="glass-card p-6 mt-8">
        <h3 className="text-lg font-bold mb-4">{t('rules.title')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['step1', 'step2', 'step3'] as const).map((step, i) => (
            <div key={step} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-sm font-bold shrink-0">
                {i + 1}
              </div>
              <p className="text-sm text-gray-400">{t(`rules.${step}`)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
