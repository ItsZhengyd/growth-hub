import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ClientOnly } from '@/components/ClientOnly';
import { AnalyticsDashboard } from '@/components/analytics/AnalyticsDashboard';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'analytics' });
  return { title: t('title') };
}

export default function AnalyticsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <ClientOnly>
        <AnalyticsDashboard />
      </ClientOnly>
    </div>
  );
}
