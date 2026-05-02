'use client';

import { useState, useEffect } from 'react';
import { tracker } from '@/lib/tracking/tracker';
import { Activity, ChevronUp, ChevronDown, X } from 'lucide-react';

/**
 * 埋点实时日志面板
 * 悬浮在右下角，实时展示所有埋点事件
 * 面试时可以打开这个面板，展示埋点系统的工作过程
 */
export function DemoTrackingPanel() {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<{ event: string; time: string; props?: string }[]>([]);

  useEffect(() => {
    // 劫持 tracker.track 来捕获事件
    if (!tracker) return;

    const originalTrack = tracker.track.bind(tracker);
    tracker.track = (event: string, properties?: Record<string, any>) => {
      originalTrack(event, properties);
      setEvents((prev) => [
        {
          event,
          time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
          props: properties ? JSON.stringify(properties) : undefined,
        },
        ...prev.slice(0, 49), // 保留最近 50 条
      ]);
    };

    // 同样劫持其他方法
    const originalPageView = tracker.pageView.bind(tracker);
    tracker.pageView = (page: string, properties?: Record<string, any>) => {
      originalPageView(page, properties);
      setEvents((prev) => [
        { event: 'page_view', time: new Date().toLocaleTimeString('zh-CN', { hour12: false }), props: JSON.stringify({ page, ...properties }) },
        ...prev.slice(0, 49),
      ]);
    };

    const originalClick = tracker.click.bind(tracker);
    tracker.click = (element: string, properties?: Record<string, any>) => {
      originalClick(element, properties);
      setEvents((prev) => [
        { event: 'click', time: new Date().toLocaleTimeString('zh-CN', { hour12: false }), props: JSON.stringify({ element, ...properties }) },
        ...prev.slice(0, 49),
      ]);
    };

    const originalFunnel = tracker.funnelStep.bind(tracker);
    tracker.funnelStep = (funnel: string, step: string, properties?: Record<string, any>) => {
      originalFunnel(funnel, step, properties);
      setEvents((prev) => [
        { event: 'funnel_step', time: new Date().toLocaleTimeString('zh-CN', { hour12: false }), props: JSON.stringify({ funnel, step, ...properties }) },
        ...prev.slice(0, 49),
      ]);
    };

    return () => {
      // 恢复原始方法
      tracker.track = originalTrack;
      tracker.pageView = originalPageView;
      tracker.click = originalClick;
      tracker.funnelStep = originalFunnel;
    };
  }, []);

  const eventColor = (event: string) => {
    if (event === 'page_view') return 'bg-blue-500/20 text-blue-400';
    if (event === 'click') return 'bg-green-500/20 text-green-400';
    if (event === 'funnel_step') return 'bg-purple-500/20 text-purple-400';
    if (event.includes('error')) return 'bg-red-500/20 text-red-400';
    return 'bg-gray-500/20 text-gray-400';
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* 展开的面板 */}
      {open && (
        <div className="mb-2 w-96 max-h-80 glass-card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between p-3 border-b border-white/10">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-green-400" />
              埋点日志
              <span className="text-xs text-gray-500">({events.length})</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setEvents([])} className="text-xs text-gray-500 hover:text-gray-300 px-2">
                清空
              </button>
              <button onClick={() => setOpen(false)} className="text-gray-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {events.length === 0 && (
              <p className="text-xs text-gray-600 text-center py-4">操作页面，埋点事件会实时显示在这里</p>
            )}
            {events.map((e, i) => (
              <div key={i} className="flex items-start gap-2 text-xs p-1.5 rounded-lg hover:bg-white/5">
                <span className="text-gray-600 font-mono shrink-0 w-16">{e.time}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${eventColor(e.event)}`}>
                  {e.event}
                </span>
                {e.props && (
                  <span className="text-gray-600 truncate">{e.props}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 触发按钮 */}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-500/20 to-accent-500/20 border border-primary-500/30 hover:border-primary-500/50 transition-all"
      >
        <Activity className="h-4 w-4 text-green-400" />
        <span className="text-sm font-medium">埋点日志</span>
        {events.length > 0 && (
          <span className="w-5 h-5 rounded-full bg-primary-500 text-[10px] flex items-center justify-center text-white">
            {events.length > 99 ? '99+' : events.length}
          </span>
        )}
        {open ? <ChevronDown className="h-3 w-3 text-gray-400" /> : <ChevronUp className="h-3 w-3 text-gray-400" />}
      </button>
    </div>
  );
}
