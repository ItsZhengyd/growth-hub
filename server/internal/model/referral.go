package model

import "time"

type ReferralStats struct {
	Code       string `json:"code"`
	Link       string `json:"link"`
	Invited    int    `json:"invited"`    // 已邀请
	Registered int    `json:"registered"` // 已注册
	Converted  int    `json:"converted"`  // 已转化（完成FTD）
	TotalEarned int64 `json:"totalEarned"` // 累计奖励
}

type ReferralRecord struct {
	InviterID   string    `json:"inviterId"`
	InviteeID   string    `json:"inviteeId"`
	InviteeName string    `json:"inviteeName"`
	Status      string    `json:"status"` // registered / ftd / ftt
	Reward      int64     `json:"reward"`
	CreatedAt   time.Time `json:"createdAt"`
}

type ReferralRewardTier struct {
	Count    int    `json:"count"`
	Reward   string `json:"reward"`
	Unlocked bool   `json:"unlocked"`
}

type LeaderboardEntry struct {
	Rank     int    `json:"rank"`
	UserID   string `json:"userId"`
	Nickname string `json:"nickname"`
	Count    int    `json:"count"`
}
