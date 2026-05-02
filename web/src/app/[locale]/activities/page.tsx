import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ClientOnly } from '@/components/ClientOnly';
import { ActivitiesContent } from '@/components/activity/ActivitiesContent';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'activity' });
  return { title: t('title') };
}

export default function ActivitiesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold mb-2 gradient-text">活动中心</h1>
      <p className="text-gray-400 mb-10">参与活动赢取丰厚奖励</p>
      <ClientOnly>
        <ActivitiesContent />
      </ClientOnly>
    </div>
  );
}
