/**
 * 用户行为埋点系统
 * 支持：页面浏览(PV)、自定义事件、用户属性、漏斗追踪
 *
 * 面试要点：
 * 1. 埋点数据结构设计：event_name + properties + timestamp + session_id + user_id
 * 2. 批量上报策略：累积到一定数量或定时上报，减少网络请求
 * 3. 离线缓存：使用 localStorage 暂存，网络恢复后补报
 * 4. 性能考量：使用 requestIdleCallback 避免阻塞主线程
 * 5. 采样率控制：高流量场景下按比例采样
 */

export interface TrackEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp: number;
  sessionId: string;
  userId?: string;
  page: string;
}

const BATCH_SIZE = 10;
const FLUSH_INTERVAL = 5000; // 5s
const STORAGE_KEY = 'gh_tracking_queue';

class Tracker {
  private queue: TrackEvent[] = [];
  private sessionId: string;
  private userId?: string;
  private flushTimer?: ReturnType<typeof setInterval>;
  private sampleRate: number = 1; // 1 = 100%

  constructor() {
    this.sessionId = this.generateSessionId();
    this.loadFromStorage();
    this.startFlushTimer();
    this.setupPageVisibility();
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch {}
  }

  private saveToStorage() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    } catch {}
  }

  private startFlushTimer() {
    if (typeof window === 'undefined') return;
    this.flushTimer = setInterval(() => this.flush(), FLUSH_INTERVAL);
  }

  private setupPageVisibility() {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.flush();
      }
    });
  }

  setUser(userId: string) {
    this.userId = userId;
  }

  setSampleRate(rate: number) {
    this.sampleRate = Math.max(0, Math.min(1, rate));
  }

  track(event: string, properties?: Record<string, any>) {
    // 采样率控制
    if (Math.random() > this.sampleRate) return;

    const trackEvent: TrackEvent = {
      event,
      properties,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId,
      page: typeof window !== 'undefined' ? window.location.pathname : '',
    };

    this.queue.push(trackEvent);
    this.saveToStorage();

    if (this.queue.length >= BATCH_SIZE) {
      this.flush();
    }

    // 同时输出到控制台（开发环境）
    if (process.env.NODE_ENV === 'development') {
      console.log('[Track]', event, properties);
    }
  }

  // 页面浏览
  pageView(page: string, properties?: Record<string, any>) {
    this.track('page_view', { page, ...properties });
  }

  // 漏斗事件
  funnelStep(funnel: string, step: string, properties?: Record<string, any>) {
    this.track('funnel_step', { funnel, step, ...properties });
  }

  // 点击事件
  click(element: string, properties?: Record<string, any>) {
    this.track('click', { element, ...properties });
  }

  // 曝光事件
  impression(element: string, properties?: Record<string, any>) {
    this.track('impression', { element, ...properties });
  }

  // A/B 实验曝光
  experimentExposure(experimentId: string, variant: string) {
    this.track('experiment_exposure', { experimentId, variant });
  }

  private async flush() {
    if (this.queue.length === 0) return;

    const events = [...this.queue];
    this.queue = [];
    this.saveToStorage();

    try {
      // 使用 sendBeacon 确保页面关闭时也能发送
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/track',
          JSON.stringify({ events })
        );
      } else {
        await fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ events }),
          keepalive: true,
        });
      }
    } catch {
      // 发送失败，放回队列
      this.queue = [...events, ...this.queue];
      this.saveToStorage();
    }
  }

  // 获取当前队列（用于调试/展示）
  getQueue(): TrackEvent[] {
    return [...this.queue];
  }

  // 获取统计摘要
  getStats() {
    return {
      sessionId: this.sessionId,
      userId: this.userId,
      queueSize: this.queue.length,
      sampleRate: this.sampleRate,
    };
  }

  destroy() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    this.flush();
  }
}

// 单例
export const tracker = typeof window !== 'undefined' ? new Tracker() : null;
