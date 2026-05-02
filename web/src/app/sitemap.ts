import type { MetadataRoute } from 'next';

/**
 * 动态 Sitemap 生成
 *
 * 面试要点：
 * 1. Next.js 内置 sitemap.ts 支持，自动生成 /sitemap.xml
 * 2. 多语言 sitemap：为每个 locale 生成对应的 URL
 * 3. 优先级和更新频率设置
 * 4. 大型站点可使用 sitemap index 分片
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://growth-hub.pages.dev';
  const locales = ['zh', 'en', 'ja'];

  const routes = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/activities', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/referral', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/conversion', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/abtest', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/analytics', priority: 0.6, changeFrequency: 'weekly' as const },
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];

  for (const route of routes) {
    for (const locale of locales) {
      const localePath = locale === 'zh' ? route.path : `/${locale}${route.path}`;
      sitemapEntries.push({
        url: `${baseUrl}${localePath}`,
        lastModified: new Date(),
        changeFrequency: route.changeFrequency,
        priority: route.priority,
      });
    }
  }

  return sitemapEntries;
}
