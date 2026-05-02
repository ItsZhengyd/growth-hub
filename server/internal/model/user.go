package model

import "time"

type User struct {
	ID        string    `json:"id"`
	Phone     string    `json:"phone"`
	Nickname  string    `json:"nickname"`
	Points    int64     `json:"points"`
	RefCode   string    `json:"refCode"`   // 自己的邀请码
	RefBy     string    `json:"refBy"`     // 被谁邀请的邀请码
	Level     int       `json:"level"`     // VIP 等级
	Status    string    `json:"status"`    // active / banned
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type RegisterReq struct {
	Phone    string `json:"phone" binding:"required"`
	Code     string `json:"code" binding:"required"`     // 短信验证码
	Nickname string `json:"nickname"`
	RefCode  string `json:"refCode"`                     // 邀请码（可选）
}

type LoginReq struct {
	Phone string `json:"phone" binding:"required"`
	Code  string `json:"code" binding:"required"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}
