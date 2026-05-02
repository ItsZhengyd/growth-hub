'use client';

import { useTranslations } from 'next-intl';
import { Zap } from 'lucide-react';

export function Footer() {
  const t = useTranslations('footer');

  return (
    <footer className="border-t border-white/10 bg-[var(--background)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-primary-500 to-accent-500">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold gradient-text">GrowthHub</span>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-sm text-gray-500" aria-label="Footer navigation">
            <span className="hover:text-gray-300 cursor-pointer transition-colors">{t('about')}</span>
            <span className="hover:text-gray-300 cursor-pointer transition-colors">{t('docs')}</span>
            <span className="hover:text-gray-300 cursor-pointer transition-colors">{t('github')}</span>
            <span className="hover:text-gray-300 cursor-pointer transition-colors">{t('privacy')}</span>
            <span className="hover:text-gray-300 cursor-pointer transition-colors">{t('terms')}</span>
          </nav>

          <p className="text-xs text-gray-600">{t('copyright')}</p>
        </div>
      </div>
    </footer>
  );
}
