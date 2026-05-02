# GrowthHub - 增长营销平台

一个增长驱动的全栈营销平台，前端 Next.js SSR + 后端 Go API，涵盖活动中心、用户转化链路、Referral 裂变、SSR/SEO 优化、数据埋点、A/B 实验等完整增长工具链。

## 技术栈

### 前端
- **框架**: Next.js 14 (App Router, SSR/SSG)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **状态管理**: Zustand (persist middleware)
- **国际化**: next-intl (中/英/日)
- **部署**: Cloudflare Pages + GitHub Actions

### 后端
- **语言**: Go 1.22
- **框架**: Gin
- **认证**: JWT (HMAC-SHA256)
- **限流**: 令牌桶算法 (Token Bucket)
- **缓存**: Redis (秒杀库存/排行榜/限流)
- **部署**: Docker + docker-compose

## 核心功能 & API

| 模块 | 前端 | 后端 API |
|------|------|----------|
| 用户认证 | 注册/登录 | `POST /api/v1/auth/register` `POST /api/v1/auth/login` |
| 每日签到 | 连续奖励递增 | `POST /api/v1/checkin` `GET /api/v1/checkin/status` |
| 幸运抽奖 | 加权随机转盘 | `POST /api/v1/lottery/spin` `GET /api/v1/lottery/status` |
| 限时秒杀 | 倒计时+库存 | `POST /api/v1/seckill/grab` `GET /api/v1/seckill/items` |
| Referral | 邀请码/排行榜 | `GET /api/v1/referral/stats` `GET /api/v1/referral/leaderboard` |
| 转化漏斗 | 漏斗可视化 | `POST /api/v1/conversion/record` `GET /api/v1/conversion/funnel` |
| 新手引导 | 分步引导 | `GET /api/v1/conversion/onboarding` `POST .../complete` |
| A/B 实验 | 统计显著性 | `POST /api/v1/experiments/assign` `GET .../results` |
| 数据埋点 | 批量上报 | `POST /api/v1/track` `GET /api/v1/track/realtime` |

## 快速开始

### 前端
```bash
cd web
npm install
npm run dev
```

### 后端
```bash
cd server
go mod download
go run main.go
```

### Docker（完整环境）
```bash
docker-compose up -d
```

## 项目结构

```
growth-hub/
├── web/                       # Next.js 前端
│   ├── src/
│   │   ├── app/[locale]/      # i18n 页面路由
│   │   ├── components/        # UI 组件
│   │   ├── lib/               # 工具库（埋点/AB测试/状态/API客户端）
│   │   └── i18n/              # 国际化配置
│   ├── messages/              # 多语言文案 (zh/en/ja)
│   ├── package.json
│   └── wrangler.toml          # Cloudflare Pages 配置
├── server/                    # Go 后端
│   ├── main.go
│   ├── Dockerfile
│   └── internal/
│       ├── api/               # HTTP Handler (9个模块)
│       ├── middleware/         # JWT认证 + 令牌桶限流
│       ├── model/             # 数据模型
│       └── store/             # 存储接口 + 内存实现
├── docs/                      # 面试技术文档
├── docker-compose.yml
└── .github/workflows/         # CI/CD
```

## 后端架构

```
server/
├── main.go                    # 入口
├── Dockerfile                 # 多阶段构建
└── internal/
    ├── config/config.go       # 配置管理
    ├── model/                 # 数据模型
    ├── api/                   # HTTP Handler
    │   └── router.go          # 路由注册 & 中间件
    ├── middleware/
    │   ├── auth.go            # JWT 认证
    │   └── ratelimit.go       # 令牌桶限流
    └── store/
        ├── store.go           # 存储接口（可替换实现）
        └── memory.go          # 内存实现（含哈希分桶）
```

## 部署

### 前端 → Cloudflare Pages
1. Fork 本仓库
2. 在 GitHub Secrets 添加 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`
3. Push 到 main 自动部署

### 后端 → Docker / 云服务器
```bash
cd server
docker build -t growth-hub-server .
docker run -p 8080:8080 -e ENV=production growth-hub-server
```
