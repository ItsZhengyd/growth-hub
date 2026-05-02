package api

import (
	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/config"
	"github.com/growth-hub/server/internal/middleware"
	"github.com/growth-hub/server/internal/store"
	"github.com/rs/cors"
	"net/http"
)

func NewRouter(cfg *config.Config, s store.Store) *gin.Engine {
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()
	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	// CORS
	corsHandler := cors.New(cors.Options{
		AllowedOrigins:   []string{cfg.CORSOrigin, "https://growth-hub.pages.dev"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Authorization", "Content-Type"},
		AllowCredentials: true,
	})
	r.Use(wrapCors(corsHandler))

	// 限流中间件
	rateLimiter := middleware.NewRateLimiter(100) // 100 req/s per IP
	r.Use(rateLimiter.Middleware())

	// 健康检查
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "service": "growth-hub"})
	})

	// API v1
	v1 := r.Group("/api/v1")
	{
		// 公开接口
		auth := NewAuthHandler(cfg, s)
		v1.POST("/auth/register", auth.Register)
		v1.POST("/auth/login", auth.Login)

		// 埋点接口（无需认证，但有限流）
		track := NewTrackHandler(s)
		v1.POST("/track", track.IngestEvents)
		v1.GET("/track/realtime", track.GetRealtimeMetrics)
		v1.GET("/track/events", track.GetEventStream)

		// 需要认证的接口
		protected := v1.Group("")
		protected.Use(middleware.AuthMiddleware(cfg.JWTSecret))
		{
			// 签到
			checkin := NewCheckinHandler(s)
			protected.POST("/checkin", checkin.DoCheckin)
			protected.GET("/checkin/status", checkin.GetStatus)

			// 抽奖
			lottery := NewLotteryHandler(s)
			protected.POST("/lottery/spin", lottery.Spin)
			protected.GET("/lottery/status", lottery.GetStatus)

			// 秒杀
			seckill := NewSeckillHandler(s)
			v1.GET("/seckill/items", seckill.GetItems) // 公开
			protected.POST("/seckill/grab", seckill.Grab)

			// Referral
			referral := NewReferralHandler(s)
			protected.GET("/referral/stats", referral.GetStats)
			protected.GET("/referral/records", referral.GetRecords)
			v1.GET("/referral/leaderboard", referral.GetLeaderboard) // 公开

			// 转化漏斗
			conversion := NewConversionHandler(s)
			protected.POST("/conversion/record", conversion.RecordStep)
			v1.GET("/conversion/funnel", conversion.GetFunnel) // 公开
			protected.GET("/conversion/onboarding", conversion.GetOnboarding)
			protected.POST("/conversion/onboarding/complete", conversion.CompleteStep)

			// A/B 实验
			abtest := NewABTestHandler(s)
			v1.GET("/experiments", abtest.ListExperiments) // 公开
			v1.GET("/experiments/:id", abtest.GetExperiment)
			v1.GET("/experiments/:id/results", abtest.GetResults)
			protected.POST("/experiments", abtest.CreateExperiment)
			protected.POST("/experiments/assign", abtest.AssignVariant)
		}
	}

	return r
}

func wrapCors(c *cors.Cors) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		c.HandlerFunc(ctx.Writer, ctx.Request)
		if ctx.Request.Method == "OPTIONS" {
			ctx.AbortWithStatus(http.StatusNoContent)
			return
		}
		ctx.Next()
	}
}
