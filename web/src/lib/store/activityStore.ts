'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CheckinState {
  checkedDays: string[]; // ISO date strings
  streak: number;
  totalPoints: number;
}

interface LotteryState {
  remainingChances: number;
  lastPrize: string | null;
  history: { prize: string; date: string }[];
}

interface ReferralState {
  code: string;
  link: string;
  invited: number;
  registered: number;
  converted: number;
  totalEarned: number;
}

interface SeckillItem {
  id: string;
  name: string;
  originalPrice: number;
  seckillPrice: number;
  stock: number;
  totalStock: number;
  startTime: string;
  endTime: string;
}

interface ActivityStore {
  // 签到
  checkin: CheckinState;
  doCheckin: () => void;
  isCheckedToday: () => boolean;

  // 抽奖
  lottery: LotteryState;
  spinLottery: () => string;
  addLotteryChance: (count: number) => void;

  // Referral
  referral: ReferralState;
  generateReferralLink: () => void;

  // 秒杀
  seckillItems: SeckillItem[];
  grabSeckill: (itemId: string) => boolean;

  // 积分
  points: number;
  addPoints: (amount: number) => void;
}

const PRIZES = [
  { name: '100积分', weight: 30 },
  { name: '200积分', weight: 25 },
  { name: '500积分', weight: 15 },
  { name: '优惠券 ¥10', weight: 15 },
  { name: '优惠券 ¥50', weight: 8 },
  { name: '神秘大奖', weight: 2 },
  { name: '谢谢参与', weight: 5 },
];

function weightedRandom(items: typeof PRIZES): string {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * total;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item.name;
  }
  return items[items.length - 1].name;
}

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export const useActivityStore = create<ActivityStore>()(
  persist(
    (set, get) => ({
      // 签到状态
      checkin: {
        checkedDays: [],
        streak: 0,
        totalPoints: 0,
      },

      doCheckin: () => {
        const today = getTodayStr();
        const state = get();
        if (state.checkin.checkedDays.includes(today)) return;

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        const isConsecutive = state.checkin.checkedDays.includes(yesterdayStr);
        const newStreak = isConsecutive ? state.checkin.streak + 1 : 1;

        // 连续签到奖励递增：基础10分 + 连续天数 * 5
        const reward = 10 + newStreak * 5;

        set({
          checkin: {
            checkedDays: [...state.checkin.checkedDays, today],
            streak: newStreak,
            totalPoints: state.checkin.totalPoints + reward,
          },
          points: state.points + reward,
        });
      },

      isCheckedToday: () => {
        return get().checkin.checkedDays.includes(getTodayStr());
      },

      // 抽奖状态
      lottery: {
        remainingChances: 3,
        lastPrize: null,
        history: [],
      },

      spinLottery: () => {
        const state = get();
        if (state.lottery.remainingChances <= 0) return '';

        const prize = weightedRandom(PRIZES);

        set({
          lottery: {
            remainingChances: state.lottery.remainingChances - 1,
            lastPrize: prize,
            history: [
              { prize, date: new Date().toISOString() },
              ...state.lottery.history,
            ],
          },
        });

        // 积分类奖品自动加积分
        const pointsMatch = prize.match(/(\d+)积分/);
        if (pointsMatch) {
          const pts = parseInt(pointsMatch[1]);
          set({ points: get().points + pts });
        }

        return prize;
      },

      addLotteryChance: (count: number) => {
        set((state) => ({
          lottery: {
            ...state.lottery,
            remainingChances: state.lottery.remainingChances + count,
          },
        }));
      },

      // Referral
      referral: {
        code: 'GH' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        link: '',
        invited: 47,
        registered: 32,
        converted: 18,
        totalEarned: 3600,
      },

      generateReferralLink: () => {
        const code = get().referral.code;
        set((state) => ({
          referral: {
            ...state.referral,
            link: `${typeof window !== 'undefined' ? window.location.origin : ''}/register?ref=${code}`,
          },
        }));
      },

      // 秒杀
      seckillItems: [
        {
          id: 'sk-001',
          name: 'VIP月卡',
          originalPrice: 99,
          seckillPrice: 9.9,
          stock: 50,
          totalStock: 100,
          startTime: new Date(Date.now() + 3600000).toISOString(),
          endTime: new Date(Date.now() + 7200000).toISOString(),
        },
        {
          id: 'sk-002',
          name: '1000积分礼包',
          originalPrice: 49,
          seckillPrice: 4.9,
          stock: 8,
          totalStock: 200,
          startTime: new Date(Date.now() - 1800000).toISOString(),
          endTime: new Date(Date.now() + 1800000).toISOString(),
        },
        {
          id: 'sk-003',
          name: '专属头像框',
          originalPrice: 29,
          seckillPrice: 1,
          stock: 0,
          totalStock: 500,
          startTime: new Date(Date.now() - 3600000).toISOString(),
          endTime: new Date(Date.now() - 1800000).toISOString(),
        },
      ],

      grabSeckill: (itemId: string) => {
        const state = get();
        const itemIndex = state.seckillItems.findIndex((i) => i.id === itemId);
        if (itemIndex === -1) return false;

        const item = state.seckillItems[itemIndex];
        if (item.stock <= 0) return false;

        const now = new Date();
        if (now < new Date(item.startTime) || now > new Date(item.endTime)) return false;

        const newItems = [...state.seckillItems];
        newItems[itemIndex] = { ...item, stock: item.stock - 1 };
        set({ seckillItems: newItems });
        return true;
      },

      // 积分
      points: 1250,
      addPoints: (amount: number) => {
        set((state) => ({ points: state.points + amount }));
      },
    }),
    {
      name: 'growth-hub-activity',
    }
  )
);
