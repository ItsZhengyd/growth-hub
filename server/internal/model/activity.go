package model

import "time"

// ========== 签到 ==========

type CheckinRecord struct {
	UserID    string    `json:"userId"`
	Date      string    `json:"date"` // YYYY-MM-DD
	Streak    int       `json:"streak"`
	Points    int       `json:"points"`
	CreatedAt time.Time `json:"createdAt"`
}

type CheckinResponse struct {
	Success bool   `json:"success"`
	Streak  int    `json:"streak"`
	Points  int    `json:"points"`
	Message string `json:"message"`
}

type CheckinStatus struct {
	CheckedToday bool     `json:"checkedToday"`
	Streak       int      `json:"streak"`
	TotalPoints  int64    `json:"totalPoints"`
	History      []string `json:"history"` // 最近7天签到日期
}

// ========== 抽奖 ==========

type Prize struct {
	ID     string  `json:"id"`
	Name   string  `json:"name"`
	Weight float64 `json:"weight"` // 权重
	Stock  int     `json:"stock"`  // -1 表示无限
	Type   string  `json:"type"`   // points / coupon / physical / empty
	Value  int     `json:"value"`  // 积分值或优惠券面额
}

type LotteryResult struct {
	Prize     Prize  `json:"prize"`
	Remaining int    `json:"remaining"` // 剩余次数
	Message   string `json:"message"`
}

type LotteryStatus struct {
	Remaining int              `json:"remaining"`
	History   []LotteryRecord  `json:"history"`
}

type LotteryRecord struct {
	Prize     string    `json:"prize"`
	CreatedAt time.Time `json:"createdAt"`
}

// ========== 秒杀 ==========

type SeckillItem struct {
	ID            string    `json:"id"`
	Name          string    `json:"name"`
	OriginalPrice float64   `json:"originalPrice"`
	SeckillPrice  float64   `json:"seckillPrice"`
	Stock         int       `json:"stock"`
	TotalStock    int       `json:"totalStock"`
	StartTime     time.Time `json:"startTime"`
	EndTime       time.Time `json:"endTime"`
	Status        string    `json:"status"` // upcoming / active / ended / soldout
}

type SeckillGrabReq struct {
	ItemID string `json:"itemId" binding:"required"`
}

type SeckillGrabResp struct {
	Success bool   `json:"success"`
	OrderID string `json:"orderId,omitempty"`
	Message string `json:"message"`
}
