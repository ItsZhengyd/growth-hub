package api

import (
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/model"
	"github.com/growth-hub/server/internal/store"
)

/**
 * 埋点数据接收 Handler
 *
 * 面试要点：
 * 1. 批量接收：一次请求处理多条事件，减少网络开销
 * 2. 数据校验：验证事件格式和必填字段
 * 3. 异步写入：接收后立即返回 200，异步写入存储
 * 4. 生产环境：写入 Kafka → Flink 实时计算 → ClickHouse 存储
 * 5. 采样率：高流量场景服务端也可以做二次采样
 */

type TrackHandler struct {
	store store.Store
}

func NewTrackHandler(s store.Store) *TrackHandler {
	return &TrackHandler{store: s}
}

// IngestEvents 批量接收埋点事件
// POST /api/v1/track
func (h *TrackHandler) IngestEvents(c *gin.Context) {
	var req model.TrackBatchReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 数据校验：过滤无效事件
	validEvents := make([]model.TrackEvent, 0, len(req.Events))
	for _, e := range req.Events {
		if e.Event != "" && e.Timestamp > 0 && e.SessionID != "" {
			validEvents = append(validEvents, e)
		}
	}

	if len(validEvents) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no valid events"})
		return
	}

	// 异步写入（生产环境发送到 Kafka）
	go func() {
		if err := h.store.IngestEvents(validEvents); err != nil {
			log.Printf("[Track] Failed to ingest events: %v", err)
		}
	}()

	// 立即返回，不等待写入完成
	c.JSON(http.StatusOK, model.TrackBatchResp{
		Success:  true,
		Received: len(validEvents),
	})
}

// GetRealtimeMetrics 获取实时指标
// GET /api/v1/track/realtime
func (h *TrackHandler) GetRealtimeMetrics(c *gin.Context) {
	metrics := h.store.GetRealtimeMetrics()
	c.JSON(http.StatusOK, metrics)
}

// GetEventStream 获取事件流
// GET /api/v1/track/events?limit=20
func (h *TrackHandler) GetEventStream(c *gin.Context) {
	limit := 20
	if l, err := strconv.Atoi(c.DefaultQuery("limit", "20")); err == nil && l > 0 && l <= 100 {
		limit = l
	}

	events := h.store.GetEventStream(limit)
	c.JSON(http.StatusOK, gin.H{"events": events})
}
