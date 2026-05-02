package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/store"
)

type CheckinHandler struct {
	store store.Store
}

func NewCheckinHandler(s store.Store) *CheckinHandler {
	return &CheckinHandler{store: s}
}

// DoCheckin 每日签到
// POST /api/v1/checkin
func (h *CheckinHandler) DoCheckin(c *gin.Context) {
	userID := c.GetString("userId")

	result, err := h.store.Checkin(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetStatus 获取签到状态
// GET /api/v1/checkin/status
func (h *CheckinHandler) GetStatus(c *gin.Context) {
	userID := c.GetString("userId")

	status, err := h.store.GetCheckinStatus(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, status)
}
