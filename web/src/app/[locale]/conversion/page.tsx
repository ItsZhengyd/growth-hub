import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ClientOnly } from '@/components/ClientOnly';
import { ConversionFunnel } from '@/components/conversion/ConversionFunnel';
import { OnboardingFlow } from '@/components/conversion/OnboardingFlow';
import { ConversionModal } from '@/components/conversion/ConversionModal';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'conversion' });
  return { title: t('title') };
}

export default function ConversionPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold mb-2 gradient-text">用户转化链路</h1>
      <p className="text-gray-400 mb-10">注册 → FTD → FTT → 复购 全链路优化</p>

      <ClientOnly>
        <ConversionFunnel />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
          <OnboardingFlow />
          <ConversionModal />
        </div>
      </ClientOnly>
    </div>
  );
}
