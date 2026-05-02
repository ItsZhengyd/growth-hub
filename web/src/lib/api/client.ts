/**
 * API 客户端
 * 封装与 Go 后端的通信
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

class APIClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('gh_token');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('gh_token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('gh_token');
    }
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${this.baseURL}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP ${res.status}`);
    }

    return res.json();
  }

  // ===== Auth =====
  register(phone: string, code: string, nickname?: string, refCode?: string) {
    return this.request<{ token: string; user: any }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ phone, code, nickname, refCode }),
    });
  }

  login(phone: string, code: string) {
    return this.request<{ token: string; user: any }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
  }

  // ===== 签到 =====
  checkin() {
    return this.request<any>('/api/v1/checkin', { method: 'POST' });
  }

  getCheckinStatus() {
    return this.request<any>('/api/v1/checkin/status');
  }

  // ===== 抽奖 =====
  spinLottery() {
    return this.request<any>('/api/v1/lottery/spin', { method: 'POST' });
  }

  getLotteryStatus() {
    return this.request<any>('/api/v1/lottery/status');
  }

  // ===== 秒杀 =====
  getSeckillItems() {
    return this.request<any>('/api/v1/seckill/items');
  }

  grabSeckill(itemId: string) {
    return this.request<any>('/api/v1/seckill/grab', {
      method: 'POST',
      body: JSON.stringify({ itemId }),
    });
  }

  // ===== Referral =====
  getReferralStats() {
    return this.request<any>('/api/v1/referral/stats');
  }

  getReferralRecords() {
    return this.request<any>('/api/v1/referral/records');
  }

  getLeaderboard(limit = 10) {
    return this.request<any>(`/api/v1/referral/leaderboard?limit=${limit}`);
  }

  // ===== 转化漏斗 =====
  recordConversion(userId: string, step: string) {
    return this.request<any>('/api/v1/conversion/record', {
      method: 'POST',
      body: JSON.stringify({ userId, step }),
    });
  }

  getFunnel(period = '7d') {
    return this.request<any>(`/api/v1/conversion/funnel?period=${period}`);
  }

  getOnboarding() {
    return this.request<any>('/api/v1/conversion/onboarding');
  }

  completeOnboarding(stepKey: string) {
    return this.request<any>('/api/v1/conversion/onboarding/complete', {
      method: 'POST',
      body: JSON.stringify({ stepKey }),
    });
  }

  // ===== A/B 实验 =====
  getExperiments() {
    return this.request<any>('/api/v1/experiments');
  }

  getExperiment(id: string) {
    return this.request<any>(`/api/v1/experiments/${id}`);
  }

  getExperimentResults(id: string) {
    return this.request<any>(`/api/v1/experiments/${id}/results`);
  }

  assignVariant(userId: string, experimentId: string) {
    return this.request<any>('/api/v1/experiments/assign', {
      method: 'POST',
      body: JSON.stringify({ userId, experimentId }),
    });
  }

  createExperiment(data: any) {
    return this.request<any>('/api/v1/experiments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ===== 埋点 =====
  trackEvents(events: any[]) {
    return this.request<any>('/api/v1/track', {
      method: 'POST',
      body: JSON.stringify({ events }),
    });
  }

  getRealtimeMetrics() {
    return this.request<any>('/api/v1/track/realtime');
  }

  getEventStream(limit = 20) {
    return this.request<any>(`/api/v1/track/events?limit=${limit}`);
  }
}

export const apiClient = new APIClient(API_BASE);
