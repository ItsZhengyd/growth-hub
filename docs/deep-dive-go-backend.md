# Go 后端架构深度解析

## 整体架构

```
客户端请求 → Gin Router → CORS 中间件 → 限流中间件 → JWT 认证
  → Handler（业务逻辑）→ Store 接口 → 具体实现（Memory/Redis/MySQL）
```

### 为什么选 Go？

**面试回答要点：**
- 高并发：goroutine 轻量级协程，秒杀场景天然适合
- 编译型语言：部署简单，单二进制文件，Docker 镜像极小（~10MB）
- 标准库强大：net/http、encoding/json、sync 等开箱即用
- 类型安全：编译期检查，减少运行时错误
- 生态成熟：Gin、go-redis、gorm 等库稳定可靠

---

## 分层架构设计

### 1. API 层（Handler）

```go
// 职责：参数校验、调用 Store、返回响应
func (h *CheckinHandler) DoCheckin(c *gin.Context) {
    userID := c.GetString("userId") // 从 JWT 中间件获取
    result, err := h.store.Checkin(userID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }
    c.JSON(http.StatusOK, result)
}
```

**面试回答要点：**
- Handler 只做参数校验和响应格式化，不包含业务逻辑
- 业务逻辑在 Store 层，方便单元测试（mock Store 接口）
- 错误处理统一格式：`{"error": "message"}`

### 2. 中间件层

#### JWT 认证

```
请求 → 提取 Authorization Header → 解析 Bearer Token
  → 验证签名（HMAC-SHA256）→ 检查过期时间
  → 将 userId 注入 Context → 下游 Handler 使用
```

**面试回答要点：**
- 为什么自己实现而不用第三方库？→ 展示对 JWT 原理的理解
- JWT 三段结构：Header（算法）.Payload（数据）.Signature（签名）
- 无状态认证：服务端不存储 session，适合水平扩展
- Token 刷新策略：短期 access token (1h) + 长期 refresh token (7d)
- 安全考量：
  - HTTPS 传输
  - HttpOnly Cookie 存储（防 XSS）
  - Token 黑名单（Redis SET）处理登出

#### 令牌桶限流

```go
type tokenBucket struct {
    tokens     float64    // 当前令牌数
    lastRefill time.Time  // 上次补充时间
}

func (rl *RateLimiter) allow(key string) bool {
    // 1. 按时间补充令牌
    elapsed := now.Sub(bucket.lastRefill).Seconds()
    bucket.tokens += elapsed * rate
    // 2. 消耗一个令牌
    if bucket.tokens < 1 { return false }
    bucket.tokens--
    return true
}
```

**面试回答要点：**
- 令牌桶 vs 漏桶：
  - 令牌桶：允许突发流量（桶满时可以一次性消耗多个令牌）
  - 漏桶：严格平滑输出（固定速率处理请求）
  - 秒杀场景用令牌桶更合适，允许瞬间高并发
- 分布式限流：
  ```lua
  -- Redis + Lua 脚本实现分布式令牌桶
  local tokens = redis.call('GET', KEYS[1])
  if tokens and tonumber(tokens) > 0 then
      redis.call('DECR', KEYS[1])
      return 1
  end
  return 0
  ```
- 多维度限流：IP 级别 + 用户级别 + 接口级别

### 3. Store 层（存储接口）

```go
type Store interface {
    Checkin(userID string) (*CheckinResponse, error)
    SpinLottery(userID string) (*LotteryResult, error)
    GrabSeckill(userID string, itemID string) (*SeckillGrabResp, error)
    // ...
}
```

**面试回答要点：**
- 接口设计：定义 Store interface，实现可替换
- 当前：MemoryStore（演示用）
- 生产环境：RedisStore + MySQLStore
- 依赖注入：main.go 中创建具体实现，注入到 Handler
- 方便测试：单元测试中 mock Store 接口

---

## 秒杀系统（高并发核心）

### 当前实现（内存 + Mutex）

```go
func (s *MemoryStore) GrabSeckill(userID, itemID string) (*SeckillGrabResp, error) {
    s.mu.Lock()
    defer s.mu.Unlock()
    
    // 1. 检查是否已抢过（防重复）
    // 2. 检查时间窗口
    // 3. 检查库存
    // 4. 扣减库存
    // 5. 记录订单
}
```

### 生产环境方案

```
                    ┌─────────────┐
用户请求 ──→ CDN ──→│  API Gateway │──→ 限流（令牌桶）
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │   Go 服务    │
                    │  Redis DECR  │──→ 库存 >= 0 → MQ
                    │  (原子操作)   │──→ 库存 < 0  → 返回售罄
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  Kafka MQ   │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ 订单消费者   │──→ MySQL 创建订单
                    └─────────────┘
```

**Redis 库存预减（Lua 脚本保证原子性）：**
```lua
local stock = redis.call('DECR', KEYS[1])
if stock < 0 then
    redis.call('INCR', KEYS[1])  -- 回滚
    return 0  -- 售罄
end
return 1  -- 成功
```

**面试回答要点：**
- 为什么用 Redis 而不是 MySQL？→ Redis 单线程 + 内存操作，QPS 10万+
- 为什么用 Lua 脚本？→ 保证 DECR + 判断 + 回滚的原子性
- 异步下单：秒杀成功只是"资格"，真正下单在 MQ 消费者中
- 超时未支付：15分钟未支付自动取消，库存回滚（延迟队列）
- 防重复：Redis SET 记录 userId+itemId，SETNX 原子操作

---

## A/B 实验引擎

### 哈希分桶

```go
func hashBucket(userID, experimentID string) int {
    h := fnv.New32a()
    h.Write([]byte(userID + "-" + experimentID))
    return int(h.Sum32() % 100)
}
```

**面试回答要点：**
- FNV-1a 哈希：快速、分布均匀、确定性
- 为什么 mod 100？→ 方便按百分比分配流量
- 正交实验：不同实验用不同的盐值（experimentID），互不干扰

### 统计显著性（Z-test）

```go
func calculateSignificance(controlConv, controlTotal, treatmentConv, treatmentTotal int) {
    p1 := float64(controlConv) / float64(controlTotal)
    p2 := float64(treatmentConv) / float64(treatmentTotal)
    pPooled := float64(controlConv+treatmentConv) / float64(controlTotal+treatmentTotal)
    se := math.Sqrt(pPooled * (1 - pPooled) * (1/float64(controlTotal) + 1/float64(treatmentTotal)))
    zScore := (p2 - p1) / se
    pValue := 2 * (1 - normalCDF(math.Abs(zScore)))
}
```

---

## 埋点数据管道

### 当前实现

```go
// 异步写入，立即返回
go func() {
    h.store.IngestEvents(validEvents)
}()
c.JSON(http.StatusOK, TrackBatchResp{Success: true, Received: len(validEvents)})
```

### 生产环境

```
前端 sendBeacon → Go API（校验+限流）
  → Kafka Producer（异步发送）
  → Kafka Topic: tracking_events
  → Flink Consumer（实时聚合）→ Redis（实时指标）
  → Spark Job（离线分析）→ ClickHouse（OLAP 查询）
```

**面试回答要点：**
- 为什么用 Kafka？→ 削峰填谷，解耦生产者和消费者
- 为什么用 ClickHouse？→ 列式存储，聚合查询极快，适合分析场景
- 数据延迟：实时管道 < 1s，离线管道 T+1

---

## Go 并发模型

### sync.Mutex vs sync.RWMutex

```go
// 读多写少场景用 RWMutex
s.mu.RLock()   // 多个 goroutine 可以同时读
s.mu.RUnlock()

s.mu.Lock()    // 写操作独占
s.mu.Unlock()
```

**面试回答要点：**
- 签到/抽奖：写操作，用 Lock()
- 查询状态：读操作，用 RLock()
- 秒杀场景：高并发写，考虑用 channel 或 Redis 替代 Mutex
- sync.Map：适合 key 不重叠的并发读写场景

### Goroutine 使用

```go
// 埋点异步写入
go func() {
    h.store.IngestEvents(validEvents)
}()

// 限流器定期清理
go func() {
    ticker := time.NewTicker(5 * time.Minute)
    for range ticker.C {
        rl.cleanup()
    }
}()
```

**面试回答要点：**
- goroutine 成本：~2KB 栈空间，可以轻松创建百万级
- 注意 goroutine 泄漏：确保有退出机制（context.Done、channel close）
- 生产环境用 worker pool 控制并发数

---

## 错误处理

```go
// Go 的错误处理哲学：显式检查，不用异常
result, err := h.store.Checkin(userID)
if err != nil {
    c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
    return
}
```

**面试回答要点：**
- Go 没有 try-catch，用返回值传递错误
- 自定义错误类型：区分业务错误和系统错误
- 错误包装：`fmt.Errorf("checkin failed: %w", err)` 保留错误链
- panic/recover：只用于不可恢复的错误，Gin 的 Recovery 中间件兜底
