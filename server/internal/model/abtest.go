package model

import "time"

type Experiment struct {
	ID           string    `json:"id"`
	Name         string    `json:"name"`
	Description  string    `json:"description"`
	Status       string    `json:"status"` // running / paused / completed
	Variants     []Variant `json:"variants"`
	TargetMetric string    `json:"targetMetric"`
	StartDate    time.Time `json:"startDate"`
	EndDate      *time.Time `json:"endDate,omitempty"`
}

type Variant struct {
	ID        string                 `json:"id"`
	Name      string                 `json:"name"`
	Weight    int                    `json:"weight"` // 0-100
	IsControl bool                   `json:"isControl"`
	Config    map[string]interface{} `json:"config"`
}

type ExperimentResult struct {
	VariantID      string  `json:"variantId"`
	SampleSize     int     `json:"sampleSize"`
	Conversions    int     `json:"conversions"`
	ConversionRate float64 `json:"conversionRate"`
	Confidence     float64 `json:"confidence"`
	IsSignificant  bool    `json:"isSignificant"`
	Lift           float64 `json:"lift"`
}

type AssignVariantReq struct {
	UserID       string `json:"userId" binding:"required"`
	ExperimentID string `json:"experimentId" binding:"required"`
}

type AssignVariantResp struct {
	ExperimentID string  `json:"experimentId"`
	VariantID    string  `json:"variantId"`
	VariantName  string  `json:"variantName"`
	Config       map[string]interface{} `json:"config"`
}

type CreateExperimentReq struct {
	Name         string    `json:"name" binding:"required"`
	Description  string    `json:"description"`
	Variants     []Variant `json:"variants" binding:"required,min=2"`
	TargetMetric string    `json:"targetMetric" binding:"required"`
}

type SignificanceResult struct {
	PValue        float64 `json:"pValue"`
	Confidence    float64 `json:"confidence"`
	IsSignificant bool    `json:"isSignificant"`
	ZScore        float64 `json:"zScore"`
	Lift          float64 `json:"lift"`
}
