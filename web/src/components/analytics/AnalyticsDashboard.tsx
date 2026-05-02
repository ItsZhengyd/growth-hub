'use client';

import { useState } from 'react';
import { BarChart3, Eye, Users, Timer, TrendingUp, MousePointer, ArrowUpRight, ArrowDownRight } from 'lucide-react';

// 模拟实时数据
const REALTIME_METRICS = [
  { key: 'pv', label: '页面浏览', value: 12847, change: 12.3, icon: Eye, color: 'text-blue-400' },
  { key: 'uv', label: '独立访客', value: 3256, change: 8.7, icon: Users, color: 'text-green-400' },
  { key: 'bounce', label: '跳出率', value: 34.2, change: -5.1, icon: MousePointer, color: 'text-yellow-400', suffix: '%' },
  { key: 'duration', label: '平均时长', value: 245, change: 15.2, icon: Timer, color: 'text-purple-400', format: 'time' },
  { key: 'conversion', label: '转化率', value: 6.8, change: 2.4, icon: TrendingUp, color: 'text-accent-400', suffix: '%' },
];

const EVENT_LOG = [
  { time: '14:32:05', event: 'page_view', page: '/activities', userId: 'u_8x2k' },
  { time: '14:32:03', event: 'lottery_spin', page: '/activities', userId: 'u_9m3j' },
  { time: '14:31:58', event: 'checkin', page: '/activities', userId: 'u_7p1n' },
  { time: '14:31:52', event: 'referral_copy_link', page: '/referral', userId: 'u_4k8w' },
  { time: '14:31:47', event: 'funnel_step', page: '/conversion', userId: 'u_2r5t', properties: 'step: ftd' },
  { time: '14:31:41', event: 'experiment_exposure', page: '/register', userId: 'u_6h3m', properties: 'exp: exp-001' },
  { time: '14:31:35', event: 'click', page: '/referral', userId: 'u_1w9q', properties: 'element: share_btn' },
  { time: '14:31:28', event: 'page_view', page: '/conversion', userId: 'u_5j7e' },
  { time: '14:31:22', event: 'seckill_grab', page: '/activities', userId: 'u_3d6f' },
  { time: '14:31:15', event: 'conversion_modal_cta', page: '/', userId: 'u_8n2p' },
];

const HOURLY_DATA = [
  { hour: '00', pv: 320 }, { hour: '01', pv: 180 }, { hour: '02', pv: 95 },
  { hour: '03', pv: 60 }, { hour: '04', pv: 45 }, { hour: '05', pv: 78 },
  { hour: '06', pv: 210 }, { hour: '07', pv: 580 }, { hour: '08', pv: 920 },
  { hour: '09', pv: 1250 }, { hour: '10', pv: 1480 }, { hour: '11', pv: 1320 },
  { hour: '12', pv: 980 }, { hour: '13', pv: 1150 }, { hour: '14', pv: 1380 },
];

const RETENTION_DATA = [
  { day: 'Day 1', rate: 45.2 },
  { day: 'Day 3', rate: 28.7 },
  { day: 'Day 7', rate: 18.3 },
  { day: 'Day 14', rate: 12.1 },
  { day: 'Day 30', rate: 8.5 },
];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState<'realtime' | 'events' | 'retention'>('realtime');

  const maxPV = Math.max(...HOURLY_DATA.map((d) => d.pv));

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <BarChart3 className="h-8 w-8 text-blue-400" />
        <h1 className="text-3xl font-bold gradient-text">数据分析</h1>
      </div>
      <p className="text-gray-400 mb-10">实时数据 · 事件追踪 · 留存分析 · 埋点监控</p>

      {/* 核心指标 */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {REALTIME_METRICS.map((metric) => {
          const Icon = metric.icon;
          const isPositive = metric.change > 0;
          const displayValue = metric.format === 'time'
            ? formatDuration(metric.value)
            : `${metric.value.toLocaleString()}${metric.suffix || ''}`;

          return (
            <div key={metric.key} className="stat-card">
              <div className="flex items-center justify-between mb-3">
                <Icon className={`h-5 w-5 ${metric.color}`} />
                <span className={`flex items-center gap-0.5 text-xs ${
                  isPositive ? 'text-green-400' : 'text-red-400'
                }`}>
                  {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(metric.change)}%
                </span>
              </div>
              <div className="text-2xl font-bold">{displayValue}</div>
              <div className="text-xs text-gray-500 mt-1">{metric.label}</div>
            </div>
          );
        })}
      </div>

      {/* Tab 切换 */}
      <div className="flex items-center gap-1 mb-6 p-1 bg-white/5 rounded-xl w-fit">
        {[
          { key: 'realtime', label: '实时流量' },
          { key: 'events', label: '事件流' },
          { key: 'retention', label: '留存分析' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-primary-500/20 text-primary-400'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 实时流量图表 */}
      {activeTab === 'realtime' && (
        <div className="glass-card p-8">
          <h3 className="text-lg font-bold mb-6">今日小时级 PV 趋势</h3>
          <div className="flex items-end gap-2 h-64">
            {HOURLY_DATA.map((d) => (
              <div key={d.hour} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs text-gray-500">{d.pv}</span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-primary-500 to-accent-500 transition-all duration-500 hover:opacity-80"
                  style={{ height: `${(d.pv / maxPV) * 200}px` }}
                />
                <span className="text-xs text-gray-600">{d.hour}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 事件流 */}
      {activeTab === 'events' && (
        <div className="glass-card p-8">
          <h3 className="text-lg font-bold mb-6">实时事件流</h3>
          <div className="space-y-2">
            {EVENT_LOG.map((event, i) => (
              <div
                key={i}
                className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm"
              >
                <span className="text-xs text-gray-600 font-mono w-20 shrink-0">{event.time}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  event.event === 'page_view' ? 'bg-blue-500/20 text-blue-400' :
                  event.event.includes('funnel') ? 'bg-purple-500/20 text-purple-400' :
                  event.event.includes('click') || event.event.includes('cta') ? 'bg-green-500/20 text-green-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {event.event}
                </span>
                <span className="text-gray-500 text-xs">{event.page}</span>
                <span className="text-gray-600 text-xs font-mono">{event.userId}</span>
                {event.properties && (
                  <span className="text-gray-600 text-xs">{event.properties}</span>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-4">
            埋点数据通过 sendBeacon API 批量上报，支持离线缓存和采样率控制
          </p>
        </div>
      )}

      {/* 留存分析 */}
      {activeTab === 'retention' && (
        <div className="glass-card p-8">
          <h3 className="text-lg font-bold mb-6">用户留存曲线</h3>
          <div className="space-y-4">
            {RETENTION_DATA.map((d) => (
              <div key={d.day} className="flex items-center gap-4">
                <span className="w-16 text-sm text-gray-400 shrink-0">{d.day}</span>
                <div className="flex-1 h-8 bg-white/5 rounded-lg overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-lg flex items-center px-3 transition-all duration-700"
                    style={{ width: `${d.rate}%` }}
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      {d.rate}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div className="text-center">
              <div className="text-xl font-bold text-blue-400">45.2%</div>
              <div className="text-xs text-gray-500">次日留存</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-purple-400">18.3%</div>
              <div className="text-xs text-gray-500">7日留存</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-400">8.5%</div>
              <div className="text-xs text-gray-500">30日留存</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
