package store

import "github.com/growth-hub/server/internal/model"

// Store 定义存储接口，方便替换实现（内存 → Redis → MySQL）
type Store interface {
	// 用户
	CreateUser(user *model.User) error
	GetUser(id string) (*model.User, error)
	GetUserByPhone(phone string) (*model.User, error)
	GetUserByRefCode(code string) (*model.User, error)
	UpdateUserPoints(id string, delta int64) error

	// 签到
	Checkin(userID string) (*model.CheckinResponse, error)
	GetCheckinStatus(userID string) (*model.CheckinStatus, error)

	// 抽奖
	SpinLottery(userID string) (*model.LotteryResult, error)
	GetLotteryStatus(userID string) (*model.LotteryStatus, error)
	AddLotteryChance(userID string, count int) error

	// 秒杀
	GetSeckillItems() []model.SeckillItem
	GrabSeckill(userID string, itemID string) (*model.SeckillGrabResp, error)

	// Referral
	GetReferralStats(userID string) (*model.ReferralStats, error)
	GetReferralRecords(userID string) ([]model.ReferralRecord, error)
	GetLeaderboard(limit int) []model.LeaderboardEntry
	BindReferral(inviterCode string, inviteeID string) error

	// 转化漏斗
	RecordConversion(userID string, step string) error
	GetFunnelData(period string) (*model.ConversionFunnelResp, error)
	GetOnboardingStatus(userID string) (*model.OnboardingStatus, error)
	CompleteOnboarding(userID string, stepKey string) error

	// A/B 实验
	GetExperiments() []model.Experiment
	GetExperiment(id string) (*model.Experiment, error)
	CreateExperiment(exp *model.Experiment) error
	AssignVariant(userID string, experimentID string) (*model.AssignVariantResp, error)
	GetExperimentResults(id string) ([]model.ExperimentResult, error)

	// 埋点
	IngestEvents(events []model.TrackEvent) error
	GetRealtimeMetrics() *model.RealtimeMetrics
	GetEventStream(limit int) []model.TrackEvent
}
