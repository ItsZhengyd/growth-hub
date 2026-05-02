import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ClientOnly } from '@/components/ClientOnly';
import { ABTestDashboard } from '@/components/abtest/ABTestDashboard';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'abtest' });
  return { title: t('title') };
}

export default function ABTestPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <ClientOnly>
        <ABTestDashboard />
      </ClientOnly>
    </div>
  );
}
