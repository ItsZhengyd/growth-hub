import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cloudflare Pages 兼容
  images: {
    unoptimized: true,
  },
};

export default withNextIntl(nextConfig);
