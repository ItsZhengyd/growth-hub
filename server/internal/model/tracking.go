package model

// TrackEvent 埋点事件
type TrackEvent struct {
	Event      string                 `json:"event" binding:"required"`
	Properties map[string]interface{} `json:"properties"`
	Timestamp  int64                  `json:"timestamp" binding:"required"`
	SessionID  string                 `json:"sessionId" binding:"required"`
	UserID     string                 `json:"userId"`
	Page       string                 `json:"page"`
}

type TrackBatchReq struct {
	Events []TrackEvent `json:"events" binding:"required,min=1"`
}

type TrackBatchResp struct {
	Success  bool `json:"success"`
	Received int  `json:"received"`
}

// 实时统计
type RealtimeMetrics struct {
	PV         int64   `json:"pv"`
	UV         int64   `json:"uv"`
	BounceRate float64 `json:"bounceRate"`
	AvgDuration int    `json:"avgDuration"`
	Conversion float64 `json:"conversion"`
}

// 漏斗数据
type FunnelStep struct {
	Step  string  `json:"step"`
	Count int64   `json:"count"`
	Rate  float64 `json:"rate"`
}
