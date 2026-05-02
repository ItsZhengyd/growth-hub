'use client';

import { useTranslations } from 'next-intl';
import { useActivityStore } from '@/lib/store/activityStore';
import { Check, Flame, Star } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

export function CheckinCard() {
  const t = useTranslations('activity.checkin');
  const { checkin, doCheckin, isCheckedToday, points } = useActivityStore();
  const checked = isCheckedToday();

  const handleCheckin = () => {
    if (checked) return;
    doCheckin();
    tracker?.track('checkin', { streak: checkin.streak + 1 });
    tracker?.funnelStep('engagement', 'daily_checkin');
  };

  // 生成7天签到日历
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dateStr = date.toISOString().split('T')[0];
    const isToday = i === 6;
    const isDone = checkin.checkedDays.includes(dateStr);
    return { date, dateStr, isToday, isDone, day: i + 1 };
  });

  return (
    <div className="glass-card p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-400" />
            {t('title')}
          </h2>
          <p className="text-sm text-gray-400 mt-1">{t('desc')}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-primary-400">{checkin.streak}</div>
          <div className="text-xs text-gray-500">连续天数</div>
        </div>
      </div>

      {/* 7天签到日历 */}
      <div className="flex items-center justify-between gap-2 mb-6">
        {days.map((d) => (
          <div key={d.dateStr} className="flex flex-col items-center gap-1">
            <span className="text-xs text-gray-500">Day {d.day}</span>
            <div
              className={`checkin-day ${
                d.isDone
                  ? 'checkin-day-done'
                  : d.isToday
                  ? 'checkin-day-today'
                  : 'checkin-day-future'
              }`}
            >
              {d.isDone ? (
                <Check className="h-4 w-4" />
              ) : d.day === 7 ? (
                <Star className="h-4 w-4" />
              ) : (
                d.day
              )}
            </div>
            <span className="text-xs text-gray-600">
              +{10 + d.day * 5}
            </span>
          </div>
        ))}
      </div>

      {/* 签到按钮 */}
      <button
        onClick={handleCheckin}
        disabled={checked}
        className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 ${
          checked
            ? 'bg-white/5 text-gray-500 cursor-not-allowed'
            : 'btn-primary'
        }`}
      >
        {checked ? t('done') : t('btn')}
      </button>

      <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
        <span>累计积分: {checkin.totalPoints}</span>
        <span>当前积分: {points}</span>
      </div>
    </div>
  );
}
