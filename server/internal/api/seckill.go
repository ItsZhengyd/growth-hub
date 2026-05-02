package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/model"
	"github.com/growth-hub/server/internal/store"
)

/**
 * 秒杀 Handler
 *
 * 面试要点：
 * 1. 接口限流：令牌桶算法，秒杀接口单独更严格的限流
 * 2. 库存预减：Redis DECR 原子操作，返回值 < 0 直接拒绝
 * 3. 异步下单：抢购成功后发 MQ 消息，异步创建订单
 * 4. 防重复：用户维度去重，同一用户同一商品只能抢一次
 * 5. 超时未支付：订单超时自动取消，库存回滚
 */

type SeckillHandler struct {
	store store.Store
}

func NewSeckillHandler(s store.Store) *SeckillHandler {
	return &SeckillHandler{store: s}
}

// GetItems 获取秒杀商品列表
// GET /api/v1/seckill/items
func (h *SeckillHandler) GetItems(c *gin.Context) {
	items := h.store.GetSeckillItems()
	c.JSON(http.StatusOK, gin.H{"items": items})
}

// Grab 抢购
// POST /api/v1/seckill/grab
func (h *SeckillHandler) Grab(c *gin.Context) {
	userID := c.GetString("userId")

	var req model.SeckillGrabReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result, err := h.store.GrabSeckill(userID, req.ItemID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if result.Success {
		c.JSON(http.StatusOK, result)
	} else {
		c.JSON(http.StatusConflict, result)
	}
}
