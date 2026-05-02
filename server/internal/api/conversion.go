package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/model"
	"github.com/growth-hub/server/internal/store"
)

type ConversionHandler struct {
	store store.Store
}

func NewConversionHandler(s store.Store) *ConversionHandler {
	return &ConversionHandler{store: s}
}

// RecordStep 记录转化步骤
// POST /api/v1/conversion/record
func (h *ConversionHandler) RecordStep(c *gin.Context) {
	var req model.RecordConversionReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.store.RecordConversion(req.UserID, req.Step); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// GetFunnel 获取漏斗数据
// GET /api/v1/conversion/funnel?period=7d
func (h *ConversionHandler) GetFunnel(c *gin.Context) {
	period := c.DefaultQuery("period", "7d")

	data, err := h.store.GetFunnelData(period)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, data)
}

// GetOnboarding 获取新手引导状态
// GET /api/v1/conversion/onboarding
func (h *ConversionHandler) GetOnboarding(c *gin.Context) {
	userID := c.GetString("userId")

	status, err := h.store.GetOnboardingStatus(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, status)
}

// CompleteStep 完成新手引导步骤
// POST /api/v1/conversion/onboarding/complete
func (h *ConversionHandler) CompleteStep(c *gin.Context) {
	userID := c.GetString("userId")

	var req model.CompleteOnboardingReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.store.CompleteOnboarding(userID, req.StepKey); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 返回最新状态
	status, _ := h.store.GetOnboardingStatus(userID)
	c.JSON(http.StatusOK, status)
}
