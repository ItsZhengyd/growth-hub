package api

import (
	"math"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/growth-hub/server/internal/model"
	"github.com/growth-hub/server/internal/store"
)

/**
 * A/B 实验 Handler
 *
 * 面试要点：
 * 1. 实验创建：定义变体、流量分配、目标指标
 * 2. 流量分桶：基于 userId 哈希的确定性分配
 * 3. 结果分析：Z-test 统计显著性、最小样本量
 * 4. 实验生命周期：创建 → 运行 → 分析 → 结论 → 全量
 */

type ABTestHandler struct {
	store store.Store
}

func NewABTestHandler(s store.Store) *ABTestHandler {
	return &ABTestHandler{store: s}
}

// ListExperiments 获取实验列表
// GET /api/v1/experiments
func (h *ABTestHandler) ListExperiments(c *gin.Context) {
	experiments := h.store.GetExperiments()
	c.JSON(http.StatusOK, gin.H{"experiments": experiments})
}

// GetExperiment 获取实验详情
// GET /api/v1/experiments/:id
func (h *ABTestHandler) GetExperiment(c *gin.Context) {
	id := c.Param("id")

	exp, err := h.store.GetExperiment(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, exp)
}

// CreateExperiment 创建实验
// POST /api/v1/experiments
func (h *ABTestHandler) CreateExperiment(c *gin.Context) {
	var req model.CreateExperimentReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 验证流量分配总和 = 100
	totalWeight := 0
	hasControl := false
	for _, v := range req.Variants {
		totalWeight += v.Weight
		if v.IsControl {
			hasControl = true
		}
	}
	if totalWeight != 100 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "variant weights must sum to 100"})
		return
	}
	if !hasControl {
		c.JSON(http.StatusBadRequest, gin.H{"error": "must have at least one control variant"})
		return
	}

	exp := &model.Experiment{
		Name:         req.Name,
		Description:  req.Description,
		Variants:     req.Variants,
		TargetMetric: req.TargetMetric,
	}

	if err := h.store.CreateExperiment(exp); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, exp)
}

// AssignVariant 为用户分配实验变体
// POST /api/v1/experiments/assign
func (h *ABTestHandler) AssignVariant(c *gin.Context) {
	var req model.AssignVariantReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result, err := h.store.AssignVariant(req.UserID, req.ExperimentID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

// GetResults 获取实验结果（含统计显著性计算）
// GET /api/v1/experiments/:id/results
func (h *ABTestHandler) GetResults(c *gin.Context) {
	id := c.Param("id")

	results, err := h.store.GetExperimentResults(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}

	// 找到对照组
	var control *model.ExperimentResult
	for i, r := range results {
		if r.Lift == 0 && r.Confidence == 0 {
			control = &results[i]
			break
		}
	}

	// 计算统计显著性
	var analysis []gin.H
	for _, r := range results {
		entry := gin.H{
			"variantId":      r.VariantID,
			"sampleSize":     r.SampleSize,
			"conversions":    r.Conversions,
			"conversionRate": r.ConversionRate,
		}

		if control != nil && r.VariantID != control.VariantID {
			sig := calculateSignificance(
				control.Conversions, control.SampleSize,
				r.Conversions, r.SampleSize,
			)
			entry["significance"] = sig
			entry["lift"] = r.Lift
		}

		analysis = append(analysis, entry)
	}

	// 最小样本量建议
	minSample := calculateMinSampleSize(0.05, 0.1)

	c.JSON(http.StatusOK, gin.H{
		"experimentId":    id,
		"results":         analysis,
		"minSampleSize":   minSample,
		"recommendation":  getRecommendation(results, control),
	})
}

// calculateSignificance Z-test 统计显著性
func calculateSignificance(controlConv, controlTotal, treatmentConv, treatmentTotal int) model.SignificanceResult {
	p1 := float64(controlConv) / float64(controlTotal)
	p2 := float64(treatmentConv) / float64(treatmentTotal)

	pPooled := float64(controlConv+treatmentConv) / float64(controlTotal+treatmentTotal)
	se := math.Sqrt(pPooled * (1 - pPooled) * (1/float64(controlTotal) + 1/float64(treatmentTotal)))

	if se == 0 {
		return model.SignificanceResult{PValue: 1, Confidence: 0, IsSignificant: false}
	}

	zScore := (p2 - p1) / se
	pValue := 2 * (1 - normalCDF(math.Abs(zScore)))
	confidence := (1 - pValue) * 100
	lift := (p2 - p1) / p1 * 100

	return model.SignificanceResult{
		PValue:        math.Round(pValue*10000) / 10000,
		Confidence:    math.Round(confidence*10) / 10,
		IsSignificant: pValue < 0.05,
		ZScore:        math.Round(zScore*1000) / 1000,
		Lift:          math.Round(lift*10) / 10,
	}
}

// normalCDF 标准正态分布 CDF（近似）
func normalCDF(x float64) float64 {
	a1 := 0.254829592
	a2 := -0.284496736
	a3 := 1.421413741
	a4 := -1.453152027
	a5 := 1.061405429
	p := 0.3275911

	sign := 1.0
	if x < 0 {
		sign = -1.0
	}
	x = math.Abs(x) / math.Sqrt(2)

	t := 1.0 / (1.0 + p*x)
	y := 1.0 - (((((a5*t+a4)*t)+a3)*t+a2)*t+a1)*t*math.Exp(-x*x)

	return 0.5 * (1.0 + sign*y)
}

// calculateMinSampleSize 最小样本量
func calculateMinSampleSize(baselineRate, mde float64) int {
	p1 := baselineRate
	p2 := baselineRate * (1 + mde)

	zAlpha := 1.96
	zBeta := 0.842

	numerator := math.Pow(
		zAlpha*math.Sqrt(2*p1*(1-p1))+
			zBeta*math.Sqrt(p1*(1-p1)+p2*(1-p2)),
		2,
	)
	denominator := math.Pow(p2-p1, 2)

	return int(math.Ceil(numerator / denominator))
}

func getRecommendation(results []model.ExperimentResult, control *model.ExperimentResult) string {
	if control == nil {
		return "无法分析：缺少对照组数据"
	}

	bestVariant := ""
	bestLift := 0.0
	allSignificant := true

	for _, r := range results {
		if r.VariantID == control.VariantID {
			continue
		}
		if !r.IsSignificant {
			allSignificant = false
		}
		if r.Lift > bestLift && r.IsSignificant {
			bestLift = r.Lift
			bestVariant = r.VariantID
		}
	}

	if bestVariant != "" {
		return "建议全量上线变体 " + bestVariant + "，提升显著"
	}
	if !allSignificant {
		return "实验尚未达到统计显著性，建议继续运行"
	}
	return "各变体无显著差异，建议保持对照组方案"
}
