import type { Metadata } from 'next';
import { ClientOnly } from '@/components/ClientOnly';
import { DemoApp } from '@/components/demo/DemoApp';

export const metadata: Metadata = {
  title: '产品体验 Demo',
};

export default function DemoPage() {
  return (
    <ClientOnly>
      <DemoApp />
    </ClientOnly>
  );
}
