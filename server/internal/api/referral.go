package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/store"
)

type ReferralHandler struct {
	store store.Store
}

func NewReferralHandler(s store.Store) *ReferralHandler {
	return &ReferralHandler{store: s}
}

// GetStats 获取邀请统计
// GET /api/v1/referral/stats
func (h *ReferralHandler) GetStats(c *gin.Context) {
	userID := c.GetString("userId")

	stats, err := h.store.GetReferralStats(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

// GetRecords 获取邀请记录
// GET /api/v1/referral/records
func (h *ReferralHandler) GetRecords(c *gin.Context) {
	userID := c.GetString("userId")

	records, err := h.store.GetReferralRecords(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"records": records})
}

// GetLeaderboard 获取邀请排行榜
// GET /api/v1/referral/leaderboard?limit=10
func (h *ReferralHandler) GetLeaderboard(c *gin.Context) {
	limit := 10
	if l, err := strconv.Atoi(c.DefaultQuery("limit", "10")); err == nil && l > 0 && l <= 100 {
		limit = l
	}

	entries := h.store.GetLeaderboard(limit)
	c.JSON(http.StatusOK, gin.H{"leaderboard": entries})
}
