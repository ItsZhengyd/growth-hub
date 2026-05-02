# GrowthHub 面试技术要点指南

本文档覆盖 JD 中所有核心技术点，帮助你在面试中深入回答。

---

## 1. 活动中心（抽奖/签到/秒杀/积分）

### 签到系统设计

**连续签到奖励递增算法：**
- 基础奖励 10 分 + 连续天数 × 5 分
- 使用日期字符串数组记录签到历史
- 判断连续：检查昨天是否在已签到列表中

**面试回答要点：**
- 为什么用日期字符串而不是计数器？→ 防止跨天边界问题，支持补签功能扩展
- 数据持久化：Zustand persist middleware → localStorage，生产环境用服务端存储
- 防刷策略：服务端校验时间戳 + 用户ID去重 + 接口限流

### 抽奖系统（加权随机算法）

```typescript
// 加权随机：累加权重，随机数落在哪个区间就选哪个奖品
function weightedRandom(items: {name: string, weight: number}[]): string {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * total;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item.name;
  }
  return items[items.length - 1].name;
}
```

**面试回答要点：**
- 概率控制：通过 weight 配置每个奖品的中奖概率
- 保底机制：记录连续未中奖次数，达到阈值强制出奖
- 库存控制：大奖有库存限制，发完即止
- 防作弊：抽奖逻辑必须在服务端执行，前端只做动画展示

### 秒杀系统

**面试回答要点：**
- 高并发处理：
  1. 前端：按钮防抖 + 倒计时精确到毫秒 + 请求排队
  2. 网关层：限流（令牌桶/漏桶算法）
  3. 服务层：Redis 预减库存（DECR 原子操作）
  4. 数据层：乐观锁更新库存（UPDATE ... WHERE stock > 0）
- 库存超卖防护：Redis DECR 返回值 < 0 时直接拒绝
- 异步下单：秒杀成功后发消息到队列，异步创建订单

---

## 2. 用户转化链路（注册→FTD→FTT→复购）

### 转化漏斗

**核心概念：**
- FTD (First Time Deposit)：首次存款/充值
- FTT (First Time Transaction)：首次交易/消费
- 每一步的转化率 = 当前步骤人数 / 上一步骤人数
- 整体转化率 = 最终步骤人数 / 第一步骤人数

**面试回答要点：**
- 漏斗分析的价值：找到流失最严重的环节，针对性优化
- 优化手段：
  - 注册→FTD：新手引导、首充奖励、限时优惠弹窗
  - FTD→FTT：操作引导、模拟交易、新手任务
  - FTT→复购：积分体系、签到奖励、个性化推荐

### 转化弹窗触发策略

```
触发条件（任一满足即触发）：
1. 用户停留 > 30s 且未操作
2. 滚动深度 > 70% 未转化
3. 退出意图检测（鼠标移向浏览器关闭区域）

频控规则：
- 同一用户 24h 内最多展示 2 次
- 用户关闭后 30min 内不再展示
- 已转化用户不展示
```

**面试回答要点：**
- 退出意图检测：监听 mouseleave 事件，判断鼠标 Y 坐标 < 0
- 频控实现：localStorage 记录展示时间戳数组，检查时间窗口内次数
- A/B 测试集成：不同弹窗样式/文案/触发时机的效果对比

### 新手引导（Onboarding）

**面试回答要点：**
- 渐进式引导 vs 一次性引导：渐进式完成率更高（本项目 A/B 实验验证）
- 进度持久化：服务端记录用户完成状态
- 跳过机制：允许跳过但记录跳过率，分析是否影响后续转化

---

## 3. Referral 邀请裂变体系

### 邀请链路设计

```
分享者 → 生成专属链接（含 ref 参数）
  → 被邀请者点击链接
  → 注册时绑定邀请关系
  → 被邀请者完成目标行为
  → 双方发放奖励
```

**面试回答要点：**
- 邀请码生成：短码（6-8位）+ 用户ID映射，支持自定义
- 归因逻辑：URL 参数 > Cookie > 设备指纹，优先级递减
- 防刷策略：
  - 同一设备/IP 限制注册数
  - 新用户需完成实名认证才算有效邀请
  - 异常行为检测（批量注册、相同设备）
- 多级奖励：直接邀请 + 间接邀请（二级），需要防止传销风险

### 排行榜实现

**面试回答要点：**
- Redis Sorted Set：ZADD 更新分数，ZREVRANGE 获取排名
- 实时性 vs 性能：可以用定时任务每分钟更新，而非实时计算
- 防刷：排行榜只计算有效邀请（被邀请者完成目标行为）

---

## 4. SSR 渲染与 SEO 优化

### Next.js SSR 原理

**面试回答要点：**
- App Router 默认 Server Components：组件在服务端渲染，减少客户端 JS
- 'use client' 指令：标记需要客户端交互的组件
- 数据获取：Server Components 直接 async/await，无需 useEffect
- Streaming SSR：React 18 Suspense + 流式渲染，首屏更快

### SEO 优化清单

| 优化项 | 实现方式 | 本项目代码位置 |
|--------|----------|---------------|
| Sitemap | `src/app/sitemap.ts` 动态生成 | 多语言 URL 全覆盖 |
| robots.txt | `src/app/robots.ts` | 禁止爬取 API 路由 |
| 结构化数据 | JSON-LD in layout.tsx | WebApplication schema |
| Open Graph | generateMetadata | 多语言 og:locale |
| 语言标签 | `<html lang>` + alternates | hreflang 标签 |
| 语义化 HTML | nav, main, footer, aria-label | 全站语义化 |

### Core Web Vitals 优化

**面试回答要点：**
- LCP (Largest Contentful Paint)：
  - SSR 预渲染关键内容
  - 图片使用 next/image 自动优化
  - 关键 CSS 内联
- FID (First Input Delay) / INP：
  - 减少主线程阻塞：代码分割、动态导入
  - 埋点使用 requestIdleCallback
- CLS (Cumulative Layout Shift)：
  - 图片/广告预留空间
  - 字体使用 font-display: swap

---

## 5. 数据埋点系统

### 埋点架构设计

```
用户行为 → Tracker SDK（前端）
  → 事件队列（内存 + localStorage 缓存）
  → 批量上报（sendBeacon / fetch keepalive）
  → 接收 API → 消息队列（Kafka）
  → 实时计算（Flink）→ 实时看板
  → 离线计算（Spark）→ 数据仓库
```

### 核心设计决策

**面试回答要点：**

1. **批量上报 vs 实时上报**
   - 批量：累积 10 条或每 5s 上报一次，减少网络请求
   - 实时：关键转化事件立即上报（如支付成功）

2. **sendBeacon vs fetch**
   - sendBeacon：页面关闭时也能发送，不阻塞页面卸载
   - fetch keepalive：备选方案，兼容性更好

3. **离线缓存**
   - localStorage 暂存未发送事件
   - 网络恢复后自动补报
   - 存储容量限制：超过阈值丢弃最旧事件

4. **采样率控制**
   - 高流量场景按比例采样（如 10%）
   - 关键事件不采样（转化、支付）
   - 动态调整：服务端下发采样率配置

5. **数据结构设计**
   ```typescript
   interface TrackEvent {
     event: string;           // 事件名
     properties?: Record<string, any>; // 自定义属性
     timestamp: number;       // 客户端时间戳
     sessionId: string;       // 会话ID
     userId?: string;         // 用户ID（登录后）
     page: string;            // 页面路径
   }
   ```

---

## 6. A/B 实验平台

### 流量分桶算法

```typescript
// 确定性哈希：同一用户始终进入同一组
function hashBucket(userId: string, experimentId: string): number {
  const str = `${userId}-${experimentId}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash) % 100;
}
```

**面试回答要点：**
- 为什么用哈希而不是随机？→ 确定性，同一用户多次访问看到同一版本
- 正交实验：不同实验层使用不同的哈希盐值，互不干扰
- 流量隔离：实验流量和正常流量分开，避免污染

### 统计显著性（Z-test）

**面试回答要点：**
- p-value < 0.05 → 95% 置信度 → 结果可信
- 最小样本量计算：基于 MDE（最小可检测效应）和统计功效
- 常见陷阱：
  - 过早停止实验（偷看数据）
  - 多重比较问题（多个变体需要 Bonferroni 校正）
  - 新奇效应（用户对新版本的短期好奇）

---

## 7. 国际化（i18n）

### next-intl 实现方案

**面试回答要点：**
- URL 路由级别：`/zh/activities` vs `/en/activities`
- 默认语言省略前缀：`localePrefix: 'as-needed'`
- 服务端翻译：`getTranslations` 在 Server Components 中使用
- 客户端翻译：`useTranslations` Hook
- SEO 友好：每个语言版本有独立 URL，hreflang 标签

### 多语言最佳实践

- 文案管理：JSON 文件按语言分离，支持嵌套 key
- 动态内容：使用 ICU 消息格式（复数、性别等）
- RTL 支持：CSS logical properties（如 margin-inline-start）
- 日期/数字格式化：Intl API

---

## 8. 状态管理（Zustand）

**面试回答要点：**
- 为什么选 Zustand 而不是 Redux？
  - 更轻量（~1KB vs ~7KB）
  - 无 Provider 包裹，直接 Hook 调用
  - 内置 persist middleware，开箱即用
  - TypeScript 类型推导更好
- persist middleware：自动序列化到 localStorage
- 选择性订阅：`useStore(state => state.xxx)` 避免不必要的重渲染

---

## 9. Cloudflare Pages 部署

### GitHub Actions CI/CD

```yaml
# 构建流程
1. checkout 代码
2. 安装依赖 (npm ci)
3. 构建 (@cloudflare/next-on-pages)
4. 部署 (wrangler pages deploy)
```

**面试回答要点：**
- Edge Runtime：代码运行在全球边缘节点，延迟更低
- @cloudflare/next-on-pages：将 Next.js 构建产物转换为 Cloudflare Pages 兼容格式
- 环境变量管理：GitHub Secrets 存储敏感信息
- 预览部署：PR 自动部署预览环境

---

## 10. AI 编程工具使用

**面试回答要点（JD 明确要求）：**
- 日常使用 Cursor / Claude Code / Kiro 等 AI 编程工具
- 提效案例：
  - 本项目使用 AI 辅助生成了完整的组件结构和业务逻辑
  - AI 辅助编写 A/B 实验的统计算法
  - AI 辅助国际化文案翻译
  - AI 辅助代码审查和性能优化建议
- 最佳实践：
  - 明确的 prompt 工程：描述清楚需求和约束
  - 分步骤生成：先架构设计，再逐模块实现
  - 人工审查：AI 生成的代码必须理解后再使用
  - 结合 steering 文件规范团队 AI 使用标准
