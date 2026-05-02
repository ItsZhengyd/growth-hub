import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { Link } from '@/i18n/routing';
import {
  Zap, Users, TrendingUp, Search, BarChart3, FlaskConical,
  ArrowRight, Gift, Target, Share2
} from 'lucide-react';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'seo' });
  return {
    title: t('title'),
    description: t('description'),
  };
}

const featureIcons = {
  activity: Gift,
  conversion: Target,
  referral: Share2,
  seo: Search,
  tracking: BarChart3,
  abtest: FlaskConical,
};

const featureColors = {
  activity: 'from-orange-500 to-red-500',
  conversion: 'from-blue-500 to-cyan-500',
  referral: 'from-green-500 to-emerald-500',
  seo: 'from-purple-500 to-violet-500',
  tracking: 'from-yellow-500 to-orange-500',
  abtest: 'from-pink-500 to-rose-500',
};

export default function HomePage() {
  const t = useTranslations('home');

  const features = ['activity', 'conversion', 'referral', 'seo', 'tracking', 'abtest'] as const;

  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary-900/20 via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-gray-400 mb-8">
              <Zap className="h-4 w-4 text-primary-400" />
              <span>Full-Stack Growth Marketing Platform</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight mb-6">
              <span className="gradient-text">{t('hero.title')}</span>
            </h1>

            <p className="mx-auto max-w-2xl text-lg sm:text-xl text-gray-400 mb-10">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/activities" className="btn-primary flex items-center gap-2">
                {t('hero.cta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/analytics" className="btn-secondary">
                {t('hero.secondary')}
              </Link>
            </div>

            {/* Stats */}
            <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-8 max-w-3xl mx-auto">
              {[
                { value: '99.9%', label: 'Uptime' },
                { value: '<50ms', label: 'SSR TTFB' },
                { value: '95+', label: 'Lighthouse' },
                { value: '3', label: 'Languages' },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-2xl sm:text-3xl font-bold gradient-text">{stat.value}</div>
                  <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">{t('features.title')}</h2>
            <div className="w-20 h-1 bg-gradient-to-r from-primary-500 to-accent-500 mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((key) => {
              const Icon = featureIcons[key];
              const color = featureColors[key];
              return (
                <div
                  key={key}
                  className="glass-card p-8 hover:border-white/20 transition-all duration-300 group"
                >
                  <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${color} mb-5`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold mb-3 group-hover:text-white transition-colors">
                    {t(`features.${key}.title`)}
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    {t(`features.${key}.desc`)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-24 border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">技术栈</h2>
            <p className="text-gray-400">Production-grade technologies</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { name: 'Next.js 14', desc: 'SSR / App Router' },
              { name: 'TypeScript', desc: '类型安全' },
              { name: 'Tailwind CSS', desc: '原子化样式' },
              { name: 'Zustand', desc: '状态管理' },
              { name: 'next-intl', desc: 'i18n 国际化' },
              { name: 'Cloudflare', desc: 'Edge 部署' },
            ].map((tech) => (
              <div key={tech.name} className="glass-card p-4 text-center hover:border-primary-500/30 transition-all">
                <div className="text-sm font-semibold text-white">{tech.name}</div>
                <div className="text-xs text-gray-500 mt-1">{tech.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
