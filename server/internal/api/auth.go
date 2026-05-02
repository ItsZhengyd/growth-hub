package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/config"
	"github.com/growth-hub/server/internal/middleware"
	"github.com/growth-hub/server/internal/model"
	"github.com/growth-hub/server/internal/store"
)

type AuthHandler struct {
	cfg   *config.Config
	store store.Store
}

func NewAuthHandler(cfg *config.Config, s store.Store) *AuthHandler {
	return &AuthHandler{cfg: cfg, store: s}
}

// Register 用户注册
// POST /api/v1/auth/register
func (h *AuthHandler) Register(c *gin.Context) {
	var req model.RegisterReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 实际生产中这里验证短信验证码
	// if !verifySMSCode(req.Phone, req.Code) { ... }

	user := &model.User{
		Phone:    req.Phone,
		Nickname: req.Nickname,
	}

	if err := h.store.CreateUser(user); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
		return
	}

	// 处理邀请关系
	if req.RefCode != "" {
		_ = h.store.BindReferral(req.RefCode, user.ID)
	}

	// 记录转化漏斗
	_ = h.store.RecordConversion(user.ID, model.FunnelRegister)

	// 生成 token
	token, err := middleware.GenerateToken(user.ID, h.cfg.JWTSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusCreated, model.AuthResponse{
		Token: token,
		User:  *user,
	})
}

// Login 用户登录
// POST /api/v1/auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var req model.LoginReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.store.GetUserByPhone(req.Phone)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "用户不存在"})
		return
	}

	// 实际生产中验证短信验证码
	// if !verifySMSCode(req.Phone, req.Code) { ... }

	token, err := middleware.GenerateToken(user.ID, h.cfg.JWTSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, model.AuthResponse{
		Token: token,
		User:  *user,
	})
}
