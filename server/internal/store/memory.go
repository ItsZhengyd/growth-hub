package store

import (
	"fmt"
	"hash/fnv"
	"math"
	"math/rand"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/growth-hub/server/internal/model"
)

// MemoryStore 内存存储实现
// 面试要点：生产环境替换为 Redis + MySQL，这里用内存演示核心逻辑
type MemoryStore struct {
	mu sync.RWMutex

	users       map[string]*model.User          // id -> user
	userByPhone map[string]string                // phone -> id
	userByRef   map[string]string                // refCode -> id

	checkins     map[string][]string             // userId -> []date
	checkinStreak map[string]int                  // userId -> streak

	lotteryChances map[string]int                // userId -> remaining
	lotteryHistory map[string][]model.LotteryRecord

	seckillItems []model.SeckillItem
	seckillOrders map[string]map[string]bool     // userId -> itemId -> grabbed

	referralRecords map[string][]model.ReferralRecord // inviterId -> records

	conversions map[string]*model.UserConversion
	onboarding  map[string]map[string]bool       // userId -> stepKey -> done

	experiments []model.Experiment
	expAssign   map[string]map[string]string     // userId -> expId -> variantId
	expResults  map[string][]model.ExperimentResult

	events      []model.TrackEvent
	eventCount  int64

	prizes []model.Prize
}

func NewMemoryStore() *MemoryStore {
	s := &MemoryStore{
		users:           make(map[string]*model.User),
		userByPhone:     make(map[string]string),
		userByRef:       make(map[string]string),
		checkins:        make(map[string][]string),
		checkinStreak:   make(map[string]int),
		lotteryChances:  make(map[string]int),
		lotteryHistory:  make(map[string][]model.LotteryRecord),
		seckillOrders:   make(map[string]map[string]bool),
		referralRecords: make(map[string][]model.ReferralRecord),
		conversions:     make(map[string]*model.UserConversion),
		onboarding:      make(map[string]map[string]bool),
		expAssign:       make(map[string]map[string]string),
		expResults:      make(map[string][]model.ExperimentResult),
		events:          make([]model.TrackEvent, 0, 10000),
	}
	s.initSeedData()
	return s
}

func (s *MemoryStore) initSeedData() {
	// 奖品配置
	s.prizes = []model.Prize{
		{ID: "p1", Name: "100积分", Weight: 30, Stock: -1, Type: "points", Value: 100},
		{ID: "p2", Name: "200积分", Weight: 25, Stock: -1, Type: "points", Value: 200},
		{ID: "p3", Name: "500积分", Weight: 12, Stock: -1, Type: "points", Value: 500},
		{ID: "p4", Name: "优惠券¥10", Weight: 15, Stock: 100, Type: "coupon", Value: 10},
		{ID: "p5", Name: "优惠券¥50", Weight: 8, Stock: 20, Type: "coupon", Value: 50},
		{ID: "p6", Name: "神秘大奖", Weight: 1, Stock: 3, Type: "physical", Value: 0},
		{ID: "p7", Name: "谢谢参与", Weight: 9, Stock: -1, Type: "empty", Value: 0},
	}

	// 秒杀商品
	now := time.Now()
	s.seckillItems = []model.SeckillItem{
		{
			ID: "sk-001", Name: "VIP月卡",
			OriginalPrice: 99, SeckillPrice: 9.9,
			Stock: 50, TotalStock: 100,
			StartTime: now.Add(1 * time.Hour), EndTime: now.Add(2 * time.Hour),
			Status: "upcoming",
		},
		{
			ID: "sk-002", Name: "1000积分礼包",
			OriginalPrice: 49, SeckillPrice: 4.9,
			Stock: 23, TotalStock: 200,
			StartTime: now.Add(-30 * time.Minute), EndTime: now.Add(30 * time.Minute),
			Status: "active",
		},
		{
			ID: "sk-003", Name: "专属头像框",
			OriginalPrice: 29, SeckillPrice: 1,
			Stock: 0, TotalStock: 500,
			StartTime: now.Add(-2 * time.Hour), EndTime: now.Add(-1 * time.Hour),
			Status: "soldout",
		},
	}

	// A/B 实验
	s.experiments = []model.Experiment{
		{
			ID: "exp-001", Name: "注册按钮颜色测试",
			Description: "测试蓝色 vs 绿色注册按钮对转化率的影响",
			Status: "running", TargetMetric: "registration_rate",
			StartDate: now.Add(-30 * 24 * time.Hour),
			Variants: []model.Variant{
				{ID: "control", Name: "蓝色按钮（对照组）", Weight: 50, IsControl: true, Config: map[string]interface{}{"buttonColor": "blue"}},
				{ID: "treatment-a", Name: "绿色按钮", Weight: 50, IsControl: false, Config: map[string]interface{}{"buttonColor": "green"}},
			},
		},
		{
			ID: "exp-002", Name: "新手引导流程优化",
			Description: "测试简化版 vs 完整版新手引导对FTD转化的影响",
			Status: "running", TargetMetric: "ftd_rate",
			StartDate: now.Add(-14 * 24 * time.Hour),
			Variants: []model.Variant{
				{ID: "control", Name: "完整引导（对照组）", Weight: 34, IsControl: true, Config: map[string]interface{}{"onboardingType": "full"}},
				{ID: "treatment-a", Name: "简化引导", Weight: 33, IsControl: false, Config: map[string]interface{}{"onboardingType": "simple"}},
				{ID: "treatment-b", Name: "渐进式引导", Weight: 33, IsControl: false, Config: map[string]interface{}{"onboardingType": "progressive"}},
			},
		},
	}

	// 实验结果
	s.expResults["exp-001"] = []model.ExperimentResult{
		{VariantID: "control", SampleSize: 5420, Conversions: 325, ConversionRate: 5.99, Confidence: 0, IsSignificant: false, Lift: 0},
		{VariantID: "treatment-a", SampleSize: 5380, Conversions: 387, ConversionRate: 7.19, Confidence: 96.8, IsSignificant: true, Lift: 20.03},
	}
	s.expResults["exp-002"] = []model.ExperimentResult{
		{VariantID: "control", SampleSize: 3200, Conversions: 128, ConversionRate: 4.0, Confidence: 0, IsSignificant: false, Lift: 0},
		{VariantID: "treatment-a", SampleSize: 3150, Conversions: 142, ConversionRate: 4.51, Confidence: 72.3, IsSignificant: false, Lift: 12.7},
		{VariantID: "treatment-b", SampleSize: 3180, Conversions: 178, ConversionRate: 5.60, Confidence: 98.2, IsSignificant: true, Lift: 40.0},
	}

	// 创建一些种子用户用于排行榜
	seedUsers := []struct{ nick string; refCount int }{
		{"Alex***", 156}, {"Bob***", 132}, {"Carol***", 98},
		{"David***", 87}, {"Eve***", 76}, {"Frank***", 65},
	}
	for _, su := range seedUsers {
		id := uuid.New().String()
		s.users[id] = &model.User{
			ID: id, Nickname: su.nick, RefCode: generateRefCode(),
			Points: int64(su.refCount * 200), CreatedAt: now,
		}
		records := make([]model.ReferralRecord, su.refCount)
		for i := range records {
			records[i] = model.ReferralRecord{
				InviterID: id, InviteeID: uuid.New().String(),
				Status: "ftd", Reward: 20, CreatedAt: now.Add(-time.Duration(i) * time.Hour),
			}
		}
		s.referralRecords[id] = records
	}
}

// ========== 用户 ==========

func (s *MemoryStore) CreateUser(user *model.User) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, exists := s.userByPhone[user.Phone]; exists {
		return fmt.Errorf("phone already registered")
	}

	user.ID = uuid.New().String()
	user.RefCode = generateRefCode()
	user.Status = "active"
	user.CreatedAt = time.Now()
	user.UpdatedAt = time.Now()

	s.users[user.ID] = user
	s.userByPhone[user.Phone] = user.ID
	s.userByRef[user.RefCode] = user.ID
	s.lotteryChances[user.ID] = 3 // 新用户3次抽奖机会

	return nil
}

func (s *MemoryStore) GetUser(id string) (*model.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	u, ok := s.users[id]
	if !ok {
		return nil, fmt.Errorf("user not found")
	}
	return u, nil
}

func (s *MemoryStore) GetUserByPhone(phone string) (*model.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	id, ok := s.userByPhone[phone]
	if !ok {
		return nil, fmt.Errorf("user not found")
	}
	return s.users[id], nil
}

func (s *MemoryStore) GetUserByRefCode(code string) (*model.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	id, ok := s.userByRef[code]
	if !ok {
		return nil, fmt.Errorf("referral code not found")
	}
	return s.users[id], nil
}

func (s *MemoryStore) UpdateUserPoints(id string, delta int64) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	u, ok := s.users[id]
	if !ok {
		return fmt.Errorf("user not found")
	}
	u.Points += delta
	u.UpdatedAt = time.Now()
	return nil
}

func generateRefCode() string {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 6)
	for i := range b {
		b[i] = chars[rand.Intn(len(chars))]
	}
	return "GH" + string(b)
}

// ========== 签到 ==========

func (s *MemoryStore) Checkin(userID string) (*model.CheckinResponse, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	today := time.Now().Format("2006-01-02")

	// 检查今天是否已签到
	for _, d := range s.checkins[userID] {
		if d == today {
			return &model.CheckinResponse{
				Success: false, Message: "今日已签到",
				Streak: s.checkinStreak[userID],
			}, nil
		}
	}

	// 判断连续签到
	yesterday := time.Now().AddDate(0, 0, -1).Format("2006-01-02")
	isConsecutive := false
	for _, d := range s.checkins[userID] {
		if d == yesterday {
			isConsecutive = true
			break
		}
	}

	streak := 1
	if isConsecutive {
		streak = s.checkinStreak[userID] + 1
	}
	s.checkinStreak[userID] = streak

	// 奖励：基础10 + 连续天数 * 5
	points := 10 + streak*5

	s.checkins[userID] = append(s.checkins[userID], today)

	// 加积分
	if u, ok := s.users[userID]; ok {
		u.Points += int64(points)
	}

	return &model.CheckinResponse{
		Success: true,
		Streak:  streak,
		Points:  points,
		Message: fmt.Sprintf("签到成功！连续%d天，获得%d积分", streak, points),
	}, nil
}

func (s *MemoryStore) GetCheckinStatus(userID string) (*model.CheckinStatus, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	today := time.Now().Format("2006-01-02")
	checkedToday := false
	for _, d := range s.checkins[userID] {
		if d == today {
			checkedToday = true
			break
		}
	}

	// 最近7天
	history := s.checkins[userID]
	if len(history) > 7 {
		history = history[len(history)-7:]
	}

	var totalPoints int64
	if u, ok := s.users[userID]; ok {
		totalPoints = u.Points
	}

	return &model.CheckinStatus{
		CheckedToday: checkedToday,
		Streak:       s.checkinStreak[userID],
		TotalPoints:  totalPoints,
		History:      history,
	}, nil
}

// ========== 抽奖 ==========

func (s *MemoryStore) SpinLottery(userID string) (*model.LotteryResult, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	remaining := s.lotteryChances[userID]
	if remaining <= 0 {
		return nil, fmt.Errorf("no lottery chances remaining")
	}

	// 加权随机选择奖品
	prize := s.weightedRandomPrize()

	s.lotteryChances[userID] = remaining - 1

	// 扣减库存
	if prize.Stock > 0 {
		for i := range s.prizes {
			if s.prizes[i].ID == prize.ID {
				s.prizes[i].Stock--
				break
			}
		}
	}

	// 积分类奖品自动加积分
	if prize.Type == "points" {
		if u, ok := s.users[userID]; ok {
			u.Points += int64(prize.Value)
		}
	}

	record := model.LotteryRecord{Prize: prize.Name, CreatedAt: time.Now()}
	s.lotteryHistory[userID] = append([]model.LotteryRecord{record}, s.lotteryHistory[userID]...)

	return &model.LotteryResult{
		Prize:     prize,
		Remaining: s.lotteryChances[userID],
		Message:   fmt.Sprintf("恭喜获得 %s！", prize.Name),
	}, nil
}

func (s *MemoryStore) weightedRandomPrize() model.Prize {
	var totalWeight float64
	available := make([]model.Prize, 0)
	for _, p := range s.prizes {
		if p.Stock == -1 || p.Stock > 0 {
			available = append(available, p)
			totalWeight += p.Weight
		}
	}

	r := rand.Float64() * totalWeight
	for _, p := range available {
		r -= p.Weight
		if r <= 0 {
			return p
		}
	}
	return available[len(available)-1]
}

func (s *MemoryStore) GetLotteryStatus(userID string) (*model.LotteryStatus, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	history := s.lotteryHistory[userID]
	if len(history) > 10 {
		history = history[:10]
	}

	return &model.LotteryStatus{
		Remaining: s.lotteryChances[userID],
		History:   history,
	}, nil
}

func (s *MemoryStore) AddLotteryChance(userID string, count int) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.lotteryChances[userID] += count
	return nil
}

// ========== 秒杀 ==========
// 面试要点：生产环境用 Redis DECR 原子操作预减库存，这里用 mutex 模拟

func (s *MemoryStore) GetSeckillItems() []model.SeckillItem {
	s.mu.RLock()
	defer s.mu.RUnlock()

	now := time.Now()
	items := make([]model.SeckillItem, len(s.seckillItems))
	for i, item := range s.seckillItems {
		items[i] = item
		// 动态计算状态
		if now.Before(item.StartTime) {
			items[i].Status = "upcoming"
		} else if now.After(item.EndTime) || item.Stock <= 0 {
			if item.Stock <= 0 {
				items[i].Status = "soldout"
			} else {
				items[i].Status = "ended"
			}
		} else {
			items[i].Status = "active"
		}
	}
	return items
}

func (s *MemoryStore) GrabSeckill(userID string, itemID string) (*model.SeckillGrabResp, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	// 检查是否已抢过
	if s.seckillOrders[userID] == nil {
		s.seckillOrders[userID] = make(map[string]bool)
	}
	if s.seckillOrders[userID][itemID] {
		return &model.SeckillGrabResp{Success: false, Message: "您已抢过该商品"}, nil
	}

	// 查找商品
	var itemIdx int = -1
	for i, item := range s.seckillItems {
		if item.ID == itemID {
			itemIdx = i
			break
		}
	}
	if itemIdx == -1 {
		return &model.SeckillGrabResp{Success: false, Message: "商品不存在"}, nil
	}

	item := &s.seckillItems[itemIdx]
	now := time.Now()

	// 检查时间窗口
	if now.Before(item.StartTime) {
		return &model.SeckillGrabResp{Success: false, Message: "活动尚未开始"}, nil
	}
	if now.After(item.EndTime) {
		return &model.SeckillGrabResp{Success: false, Message: "活动已结束"}, nil
	}

	// 检查库存（模拟 Redis DECR）
	if item.Stock <= 0 {
		return &model.SeckillGrabResp{Success: false, Message: "已售罄"}, nil
	}

	// 扣减库存
	item.Stock--
	s.seckillOrders[userID][itemID] = true

	orderID := fmt.Sprintf("ORD-%s", uuid.New().String()[:8])

	return &model.SeckillGrabResp{
		Success: true,
		OrderID: orderID,
		Message: fmt.Sprintf("抢购成功！订单号: %s", orderID),
	}, nil
}

// ========== Referral ==========

func (s *MemoryStore) GetReferralStats(userID string) (*model.ReferralStats, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	u, ok := s.users[userID]
	if !ok {
		return nil, fmt.Errorf("user not found")
	}

	records := s.referralRecords[userID]
	registered := 0
	converted := 0
	var totalEarned int64
	for _, r := range records {
		registered++
		if r.Status == "ftd" || r.Status == "ftt" {
			converted++
		}
		totalEarned += r.Reward
	}

	return &model.ReferralStats{
		Code:        u.RefCode,
		Link:        fmt.Sprintf("https://growth-hub.pages.dev/register?ref=%s", u.RefCode),
		Invited:     len(records),
		Registered:  registered,
		Converted:   converted,
		TotalEarned: totalEarned,
	}, nil
}

func (s *MemoryStore) GetReferralRecords(userID string) ([]model.ReferralRecord, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.referralRecords[userID], nil
}

func (s *MemoryStore) GetLeaderboard(limit int) []model.LeaderboardEntry {
	s.mu.RLock()
	defer s.mu.RUnlock()

	type entry struct {
		userID string
		count  int
	}
	var entries []entry
	for uid, records := range s.referralRecords {
		entries = append(entries, entry{uid, len(records)})
	}

	// 简单排序
	for i := 0; i < len(entries); i++ {
		for j := i + 1; j < len(entries); j++ {
			if entries[j].count > entries[i].count {
				entries[i], entries[j] = entries[j], entries[i]
			}
		}
	}

	if limit > len(entries) {
		limit = len(entries)
	}

	result := make([]model.LeaderboardEntry, limit)
	for i := 0; i < limit; i++ {
		nick := "User***"
		if u, ok := s.users[entries[i].userID]; ok {
			nick = u.Nickname
		}
		result[i] = model.LeaderboardEntry{
			Rank:     i + 1,
			UserID:   entries[i].userID,
			Nickname: nick,
			Count:    entries[i].count,
		}
	}
	return result
}

func (s *MemoryStore) BindReferral(inviterCode string, inviteeID string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	inviterID, ok := s.userByRef[inviterCode]
	if !ok {
		return fmt.Errorf("invalid referral code")
	}

	// 不能自己邀请自己
	if inviterID == inviteeID {
		return fmt.Errorf("cannot refer yourself")
	}

	record := model.ReferralRecord{
		InviterID: inviterID,
		InviteeID: inviteeID,
		Status:    "registered",
		Reward:    20,
		CreatedAt: time.Now(),
	}
	s.referralRecords[inviterID] = append(s.referralRecords[inviterID], record)

	// 双方奖励
	if u, ok := s.users[inviterID]; ok {
		u.Points += 200 // 邀请者奖励
	}
	if u, ok := s.users[inviteeID]; ok {
		u.Points += 100 // 被邀请者奖励
	}

	// 邀请者额外获得抽奖次数
	s.lotteryChances[inviterID] += 1

	return nil
}

// ========== 转化漏斗 ==========

func (s *MemoryStore) RecordConversion(userID string, step string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.conversions[userID] == nil {
		s.conversions[userID] = &model.UserConversion{UserID: userID}
	}

	now := time.Now()
	c := s.conversions[userID]

	switch step {
	case model.FunnelVisit:
		c.VisitAt = &now
	case model.FunnelRegister:
		c.RegisterAt = &now
	case model.FunnelFTD:
		c.FTDAt = &now
	case model.FunnelFTT:
		c.FTTAt = &now
	case model.FunnelRepurchase:
		c.RepurchaseAt = &now
	default:
		return fmt.Errorf("invalid funnel step: %s", step)
	}

	return nil
}

func (s *MemoryStore) GetFunnelData(period string) (*model.ConversionFunnelResp, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	// 统计各步骤人数（模拟数据 + 实际数据）
	counts := map[string]int64{
		"visit": 100000, "register": 23500, "ftd": 8200, "ftt": 5100, "repurchase": 2800,
	}

	// 加上实际记录
	for _, c := range s.conversions {
		if c.VisitAt != nil { counts["visit"]++ }
		if c.RegisterAt != nil { counts["register"]++ }
		if c.FTDAt != nil { counts["ftd"]++ }
		if c.FTTAt != nil { counts["ftt"]++ }
		if c.RepurchaseAt != nil { counts["repurchase"]++ }
	}

	steps := []model.FunnelStep{
		{Step: "visit", Count: counts["visit"], Rate: 100},
		{Step: "register", Count: counts["register"], Rate: float64(counts["register"]) / float64(counts["visit"]) * 100},
		{Step: "ftd", Count: counts["ftd"], Rate: float64(counts["ftd"]) / float64(counts["register"]) * 100},
		{Step: "ftt", Count: counts["ftt"], Rate: float64(counts["ftt"]) / float64(counts["ftd"]) * 100},
		{Step: "repurchase", Count: counts["repurchase"], Rate: float64(counts["repurchase"]) / float64(counts["ftt"]) * 100},
	}

	overallRate := float64(counts["repurchase"]) / float64(counts["visit"]) * 100

	return &model.ConversionFunnelResp{
		Steps:       steps,
		OverallRate: math.Round(overallRate*100) / 100,
		Period:      period,
	}, nil
}

func (s *MemoryStore) GetOnboardingStatus(userID string) (*model.OnboardingStatus, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	allSteps := []model.OnboardingStep{
		{Key: "profile", Name: "完善个人资料"},
		{Key: "phone", Name: "绑定手机号"},
		{Key: "first_action", Name: "完成首次操作"},
		{Key: "welcome_pack", Name: "领取新手礼包"},
	}

	done := s.onboarding[userID]
	completedCount := 0
	for i := range allSteps {
		if done != nil && done[allSteps[i].Key] {
			allSteps[i].Completed = true
			completedCount++
		}
	}

	progress := float64(completedCount) / float64(len(allSteps)) * 100

	return &model.OnboardingStatus{
		UserID:    userID,
		Steps:     allSteps,
		Progress:  progress,
		Completed: completedCount == len(allSteps),
	}, nil
}

func (s *MemoryStore) CompleteOnboarding(userID string, stepKey string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.onboarding[userID] == nil {
		s.onboarding[userID] = make(map[string]bool)
	}
	s.onboarding[userID][stepKey] = true
	return nil
}

// ========== A/B 实验 ==========

func (s *MemoryStore) GetExperiments() []model.Experiment {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.experiments
}

func (s *MemoryStore) GetExperiment(id string) (*model.Experiment, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, exp := range s.experiments {
		if exp.ID == id {
			return &exp, nil
		}
	}
	return nil, fmt.Errorf("experiment not found")
}

func (s *MemoryStore) CreateExperiment(exp *model.Experiment) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	exp.ID = fmt.Sprintf("exp-%03d", len(s.experiments)+1)
	exp.StartDate = time.Now()
	exp.Status = "running"
	s.experiments = append(s.experiments, *exp)
	return nil
}

// AssignVariant 基于用户ID的确定性哈希分桶
func (s *MemoryStore) AssignVariant(userID string, experimentID string) (*model.AssignVariantResp, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	// 查找实验
	var exp *model.Experiment
	for _, e := range s.experiments {
		if e.ID == experimentID {
			exp = &e
			break
		}
	}
	if exp == nil {
		return nil, fmt.Errorf("experiment not found")
	}
	if exp.Status != "running" {
		return nil, fmt.Errorf("experiment is not running")
	}

	// 检查是否已分配
	if s.expAssign[userID] != nil {
		if vid, ok := s.expAssign[userID][experimentID]; ok {
			for _, v := range exp.Variants {
				if v.ID == vid {
					return &model.AssignVariantResp{
						ExperimentID: experimentID,
						VariantID:    v.ID,
						VariantName:  v.Name,
						Config:       v.Config,
					}, nil
				}
			}
		}
	}

	// 哈希分桶
	bucket := hashBucket(userID, experimentID)
	var assigned model.Variant
	cumulative := 0
	for _, v := range exp.Variants {
		cumulative += v.Weight
		if bucket < cumulative {
			assigned = v
			break
		}
	}
	if assigned.ID == "" {
		assigned = exp.Variants[0]
	}

	// 记录分配
	if s.expAssign[userID] == nil {
		s.expAssign[userID] = make(map[string]string)
	}
	s.expAssign[userID][experimentID] = assigned.ID

	return &model.AssignVariantResp{
		ExperimentID: experimentID,
		VariantID:    assigned.ID,
		VariantName:  assigned.Name,
		Config:       assigned.Config,
	}, nil
}

// hashBucket 确定性哈希分桶（FNV-1a）
func hashBucket(userID, experimentID string) int {
	h := fnv.New32a()
	h.Write([]byte(userID + "-" + experimentID))
	return int(h.Sum32() % 100)
}

func (s *MemoryStore) GetExperimentResults(id string) ([]model.ExperimentResult, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	results, ok := s.expResults[id]
	if !ok {
		return nil, fmt.Errorf("no results for experiment")
	}
	return results, nil
}

// ========== 埋点 ==========

func (s *MemoryStore) IngestEvents(events []model.TrackEvent) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.events = append(s.events, events...)
	s.eventCount += int64(len(events))

	// 保留最近 10000 条
	if len(s.events) > 10000 {
		s.events = s.events[len(s.events)-10000:]
	}

	return nil
}

func (s *MemoryStore) GetRealtimeMetrics() *model.RealtimeMetrics {
	s.mu.RLock()
	defer s.mu.RUnlock()

	// 基于实际事件计算 + 模拟基础数据
	pvCount := int64(12847)
	uvSet := make(map[string]bool)

	for _, e := range s.events {
		if e.Event == "page_view" {
			pvCount++
		}
		if e.SessionID != "" {
			uvSet[e.SessionID] = true
		}
	}

	uv := int64(3256) + int64(len(uvSet))

	return &model.RealtimeMetrics{
		PV:          pvCount,
		UV:          uv,
		BounceRate:  34.2,
		AvgDuration: 245,
		Conversion:  6.8,
	}
}

func (s *MemoryStore) GetEventStream(limit int) []model.TrackEvent {
	s.mu.RLock()
	defer s.mu.RUnlock()

	if limit > len(s.events) {
		limit = len(s.events)
	}
	if limit == 0 {
		return nil
	}

	// 返回最新的 N 条
	start := len(s.events) - limit
	result := make([]model.TrackEvent, limit)
	copy(result, s.events[start:])

	// 倒序（最新在前）
	for i, j := 0, len(result)-1; i < j; i, j = i+1, j-1 {
		result[i], result[j] = result[j], result[i]
	}

	return result
}
