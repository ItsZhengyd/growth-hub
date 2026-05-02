package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/store"
)

type LotteryHandler struct {
	store store.Store
}

func NewLotteryHandler(s store.Store) *LotteryHandler {
	return &LotteryHandler{store: s}
}

// Spin 抽奖
// POST /api/v1/lottery/spin
func (h *LotteryHandler) Spin(c *gin.Context) {
	userID := c.GetString("userId")

	result, err := h.store.SpinLottery(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetStatus 获取抽奖状态
// GET /api/v1/lottery/status
func (h *LotteryHandler) GetStatus(c *gin.Context) {
	userID := c.GetString("userId")

	status, err := h.store.GetLotteryStatus(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, status)
}
