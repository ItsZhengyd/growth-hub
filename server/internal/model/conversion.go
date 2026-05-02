package model

import "time"

// 转化漏斗阶段
const (
	FunnelVisit      = "visit"
	FunnelRegister   = "register"
	FunnelFTD        = "ftd"
	FunnelFTT        = "ftt"
	FunnelRepurchase = "repurchase"
)

type UserConversion struct {
	UserID       string     `json:"userId"`
	VisitAt      *time.Time `json:"visitAt,omitempty"`
	RegisterAt   *time.Time `json:"registerAt,omitempty"`
	FTDAt        *time.Time `json:"ftdAt,omitempty"`
	FTTAt        *time.Time `json:"fttAt,omitempty"`
	RepurchaseAt *time.Time `json:"repurchaseAt,omitempty"`
}

type ConversionFunnelResp struct {
	Steps      []FunnelStep `json:"steps"`
	OverallRate float64     `json:"overallRate"`
	Period     string       `json:"period"` // 统计周期
}

type RecordConversionReq struct {
	UserID string `json:"userId" binding:"required"`
	Step   string `json:"step" binding:"required"` // visit/register/ftd/ftt/repurchase
}

// 新手引导
type OnboardingStatus struct {
	UserID    string           `json:"userId"`
	Steps     []OnboardingStep `json:"steps"`
	Progress  float64          `json:"progress"`
	Completed bool             `json:"completed"`
}

type OnboardingStep struct {
	Key       string `json:"key"`
	Name      string `json:"name"`
	Completed bool   `json:"completed"`
}

type CompleteOnboardingReq struct {
	StepKey string `json:"stepKey" binding:"required"`
}
