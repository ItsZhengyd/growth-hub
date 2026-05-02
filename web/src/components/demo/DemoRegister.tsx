'use client';

import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { tracker } from '@/lib/tracking/tracker';

interface Props {
  refCode: string;
  onComplete: (nickname: string, phone: string) => void;
  onBack: () => void;
}

/**
 * 注册页面
 * 埋点：表单聚焦、表单提交、注册耗时、邀请码填写
 */
export function DemoRegister({ refCode, onComplete, onBack }: Props) {
  const [phone, setPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [startTime] = useState(Date.now());

  const sendCode = () => {
    if (!phone || phone.length < 11) {
      setErrors({ phone: '请输入正确的手机号' });
      return;
    }
    setSending(true);
    tracker?.track('sms_code_send', { phone: phone.slice(0, 3) + '****' });

    // 模拟发送
    setTimeout(() => {
      setSending(false);
      setCountdown(60);
      setCode('1234'); // 自动填充模拟验证码
      const timer = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) { clearInterval(timer); return 0; }
          return c - 1;
        });
      }, 1000);
    }, 800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!phone || phone.length < 11) newErrors.phone = '请输入手机号';
    if (!code) newErrors.code = '请输入验证码';
    if (!nickname) newErrors.nickname = '请输入昵称';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      tracker?.track('register_validation_error', { fields: Object.keys(newErrors) });
      return;
    }

    const duration = Date.now() - startTime;
    tracker?.track('register_submit', {
      duration,
      hasRefCode: !!refCode,
    });

    onComplete(nickname, phone);
  };

  const trackFocus = (field: string) => {
    tracker?.track('form_field_focus', { field, page: 'register' });
  };

  return (
    <div className="min-h-[calc(100vh-40px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <button
          onClick={() => { tracker?.click('register_back'); onBack(); }}
          className="flex items-center gap-1 text-gray-500 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回
        </button>

        <div className="glass-card p-8">
          <h1 className="text-2xl font-bold mb-2">创建账户</h1>
          <p className="text-gray-400 text-sm mb-8">注册即可体验全部功能</p>

          {refCode && (
            <div className="mb-6 p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-sm text-green-400">
              🎁 邀请码 <span className="font-mono font-bold">{refCode}</span> 已自动填入，注册后双方各得奖励
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">昵称</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => { setNickname(e.target.value); setErrors({}); }}
                onFocus={() => trackFocus('nickname')}
                placeholder="给自己取个名字"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-primary-500/50 focus:outline-none transition-colors"
              />
              {errors.nickname && <p className="text-red-400 text-xs mt-1">{errors.nickname}</p>}
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">手机号</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setErrors({}); }}
                onFocus={() => trackFocus('phone')}
                placeholder="请输入手机号"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-primary-500/50 focus:outline-none transition-colors"
              />
              {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-1.5 block">验证码</label>
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <input
                    type={showCode ? 'text' : 'password'}
                    value={code}
                    onChange={(e) => { setCode(e.target.value); setErrors({}); }}
                    onFocus={() => trackFocus('code')}
                    placeholder="输入验证码"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-primary-500/50 focus:outline-none transition-colors pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode(!showCode)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={sending || countdown > 0}
                  className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm whitespace-nowrap hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {sending ? '发送中...' : countdown > 0 ? `${countdown}s` : '获取验证码'}
                </button>
              </div>
              {errors.code && <p className="text-red-400 text-xs mt-1">{errors.code}</p>}
              {code === '1234' && <p className="text-green-400 text-xs mt-1">✓ 验证码已自动填入（Demo 模式）</p>}
            </div>

            <button type="submit" className="btn-primary w-full py-3.5 text-base">
              注册
            </button>
          </form>

          <p className="text-xs text-gray-600 text-center mt-6">
            注册即表示同意 <span className="text-gray-400 cursor-pointer">服务条款</span> 和 <span className="text-gray-400 cursor-pointer">隐私政策</span>
          </p>
        </div>
      </div>
    </div>
  );
}
