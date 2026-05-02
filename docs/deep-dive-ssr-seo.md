# SSR 渲染与 SEO 深度解析

## Next.js App Router SSR 原理

### Server Components vs Client Components

```
Server Components（默认）：
- 在服务端渲染为 HTML
- 不包含在客户端 JS bundle 中
- 可以直接访问数据库、文件系统
- 不能使用 useState、useEffect 等 Hook

Client Components（'use client'）：
- 服务端预渲染 + 客户端 hydration
- 包含在客户端 JS bundle 中
- 可以使用所有 React Hook
- 可以监听浏览器事件
```

### 本项目的 SSR 策略

| 组件 | 类型 | 原因 |
|------|------|------|
| Layout | Server | 静态结构，不需要交互 |
| Page (首页) | Server | SEO 关键页面，需要服务端渲染 |
| Header | Client | 需要 useState 控制菜单展开 |
| CheckinCard | Client | 需要 Zustand store 交互 |
| ConversionFunnel | Client | 需要动画和交互 |
| Sitemap | Server | 纯数据生成 |

### Streaming SSR

```
传统 SSR：
服务端渲染完整 HTML → 发送给客户端 → 客户端 hydration
（用户看到白屏直到整个页面渲染完成）

Streaming SSR（React 18）：
服务端渲染 shell → 立即发送 → 客户端显示骨架
  → 异步数据就绪 → 流式发送剩余 HTML → 增量 hydration
（用户更快看到内容，交互更快可用）
```

## SEO 优化详解

### 1. Sitemap 动态生成

本项目 `src/app/sitemap.ts` 实现：
- 为 3 种语言 × 6 个页面 = 18 个 URL 生成 sitemap
- 设置合理的 priority 和 changeFrequency
- 自动更新 lastModified

**大型站点优化：**
```
当页面数 > 50000 时，使用 Sitemap Index：
/sitemap-index.xml
  → /sitemap-pages-1.xml (50000 URLs)
  → /sitemap-pages-2.xml (50000 URLs)
  → /sitemap-products.xml
```

### 2. 结构化数据（JSON-LD）

本项目在 layout.tsx 中注入 WebApplication schema：
```json
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "GrowthHub",
  "applicationCategory": "BusinessApplication"
}
```

**其他常用 schema：**
- BreadcrumbList：面包屑导航
- FAQPage：FAQ 页面
- Product：商品页面
- Organization：公司信息

### 3. Core Web Vitals 优化策略

**LCP 优化（< 2.5s）：**
- SSR 预渲染首屏内容
- 关键资源预加载：`<link rel="preload">`
- 图片优化：WebP/AVIF 格式、响应式尺寸
- 字体优化：`next/font` 自动优化

**INP 优化（< 200ms）：**
- 代码分割：`dynamic(() => import(...))`
- 长任务拆分：`requestIdleCallback` / `scheduler.yield()`
- 埋点异步化：不阻塞用户交互

**CLS 优化（< 0.1）：**
- 图片设置 width/height 或 aspect-ratio
- 动态内容预留空间
- 避免动态注入改变布局的元素

### 4. 多语言 SEO

```html
<!-- hreflang 标签 -->
<link rel="alternate" hreflang="zh-CN" href="https://example.com/zh" />
<link rel="alternate" hreflang="en-US" href="https://example.com/en" />
<link rel="alternate" hreflang="ja-JP" href="https://example.com/ja" />
<link rel="alternate" hreflang="x-default" href="https://example.com" />
```

本项目通过 `generateMetadata` 的 `alternates` 字段自动生成。

### 5. 页面收录优化

- robots.txt：允许爬取页面，禁止爬取 API
- canonical URL：避免重复内容
- 内链建设：页面间合理互链
- 页面加载速度：直接影响收录效率
