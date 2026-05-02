/**
 * A/B 实验引擎
 *
 * 面试要点：
 * 1. 流量分桶：基于 userId 的哈希取模，保证同一用户始终进入同一组
 * 2. 多层实验：正交实验设计，不同实验层互不干扰
 * 3. 统计显著性：使用 Z-test 计算 p-value，判断实验结果是否可信
 * 4. 最小样本量：基于 MDE(最小可检测效应) 和统计功效计算
 * 5. 灰度发布：可以将实验作为灰度发布的基础设施
 */

export interface Experiment {
  id: string;
  name: string;
  description: string;
  status: 'running' | 'paused' | 'completed';
  variants: Variant[];
  startDate: string;
  endDate?: string;
  targetMetric: string;
}

export interface Variant {
  id: string;
  name: string;
  weight: number; // 流量权重 0-100
  isControl: boolean;
  config: Record<string, any>;
}

export interface ExperimentResult {
  variantId: string;
  sampleSize: number;
  conversions: number;
  conversionRate: number;
  confidence: number;
  isSignificant: boolean;
  lift: number; // 相对于对照组的提升
}

/**
 * 基于 userId 的确定性哈希分桶
 * 保证同一用户始终被分配到同一变体
 */
function hashBucket(userId: string, experimentId: string): number {
  const str = `${userId}-${experimentId}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash) % 100;
}

/**
 * 根据用户ID和实验配置，确定用户应该看到哪个变体
 */
export function assignVariant(
  userId: string,
  experiment: Experiment
): Variant | null {
  if (experiment.status !== 'running') return null;

  const bucket = hashBucket(userId, experiment.id);

  let cumulative = 0;
  for (const variant of experiment.variants) {
    cumulative += variant.weight;
    if (bucket < cumulative) {
      return variant;
    }
  }

  return experiment.variants[0];
}

/**
 * Z-test 计算统计显著性
 * 用于比较两个比例（转化率）是否有显著差异
 */
export function calculateSignificance(
  controlConversions: number,
  controlTotal: number,
  treatmentConversions: number,
  treatmentTotal: number
): { pValue: number; confidence: number; isSignificant: boolean; zScore: number } {
  const p1 = controlConversions / controlTotal;
  const p2 = treatmentConversions / treatmentTotal;

  // 合并比例
  const pPooled = (controlConversions + treatmentConversions) / (controlTotal + treatmentTotal);

  // 标准误差
  const se = Math.sqrt(pPooled * (1 - pPooled) * (1 / controlTotal + 1 / treatmentTotal));

  if (se === 0) {
    return { pValue: 1, confidence: 0, isSignificant: false, zScore: 0 };
  }

  // Z 分数
  const zScore = (p2 - p1) / se;

  // 近似 p-value（双尾检验）
  const pValue = 2 * (1 - normalCDF(Math.abs(zScore)));

  const confidence = (1 - pValue) * 100;
  const isSignificant = pValue < 0.05; // 95% 置信水平

  return { pValue, confidence, isSignificant, zScore };
}

/**
 * 标准正态分布的累积分布函数（近似）
 */
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

/**
 * 计算最小样本量
 * 基于期望的最小可检测效应(MDE)、基准转化率和统计功效
 */
export function calculateMinSampleSize(
  baselineRate: number,
  mde: number, // 最小可检测效应（相对提升比例）
  power: number = 0.8,
  alpha: number = 0.05
): number {
  const p1 = baselineRate;
  const p2 = baselineRate * (1 + mde);

  const zAlpha = 1.96; // 95% 置信水平
  const zBeta = 0.842; // 80% 统计功效

  const numerator = Math.pow(
    zAlpha * Math.sqrt(2 * p1 * (1 - p1)) +
    zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)),
    2
  );
  const denominator = Math.pow(p2 - p1, 2);

  return Math.ceil(numerator / denominator);
}

// 模拟实验数据
export const mockExperiments: Experiment[] = [
  {
    id: 'exp-001',
    name: '注册按钮颜色测试',
    description: '测试蓝色 vs 绿色注册按钮对转化率的影响',
    status: 'running',
    targetMetric: 'registration_rate',
    startDate: '2024-01-15',
    variants: [
      { id: 'control', name: '蓝色按钮（对照组）', weight: 50, isControl: true, config: { buttonColor: 'blue' } },
      { id: 'treatment-a', name: '绿色按钮', weight: 50, isControl: false, config: { buttonColor: 'green' } },
    ],
  },
  {
    id: 'exp-002',
    name: '新手引导流程优化',
    description: '测试简化版 vs 完整版新手引导对FTD转化的影响',
    status: 'running',
    targetMetric: 'ftd_rate',
    startDate: '2024-02-01',
    variants: [
      { id: 'control', name: '完整引导（对照组）', weight: 34, isControl: true, config: { onboardingType: 'full' } },
      { id: 'treatment-a', name: '简化引导', weight: 33, isControl: false, config: { onboardingType: 'simple' } },
      { id: 'treatment-b', name: '渐进式引导', weight: 33, isControl: false, config: { onboardingType: 'progressive' } },
    ],
  },
  {
    id: 'exp-003',
    name: '邀请奖励金额测试',
    description: '测试不同邀请奖励金额对裂变效果的影响',
    status: 'completed',
    targetMetric: 'referral_conversion',
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    variants: [
      { id: 'control', name: '10元奖励（对照组）', weight: 50, isControl: true, config: { reward: 10 } },
      { id: 'treatment-a', name: '20元奖励', weight: 50, isControl: false, config: { reward: 20 } },
    ],
  },
];

// 模拟实验结果
export const mockResults: Record<string, ExperimentResult[]> = {
  'exp-001': [
    { variantId: 'control', sampleSize: 5420, conversions: 325, conversionRate: 5.99, confidence: 0, isSignificant: false, lift: 0 },
    { variantId: 'treatment-a', sampleSize: 5380, conversions: 387, conversionRate: 7.19, confidence: 96.8, isSignificant: true, lift: 20.03 },
  ],
  'exp-002': [
    { variantId: 'control', sampleSize: 3200, conversions: 128, conversionRate: 4.0, confidence: 0, isSignificant: false, lift: 0 },
    { variantId: 'treatment-a', sampleSize: 3150, conversions: 142, conversionRate: 4.51, confidence: 72.3, isSignificant: false, lift: 12.7 },
    { variantId: 'treatment-b', sampleSize: 3180, conversions: 178, conversionRate: 5.60, confidence: 98.2, isSignificant: true, lift: 40.0 },
  ],
  'exp-003': [
    { variantId: 'control', sampleSize: 8900, conversions: 445, conversionRate: 5.0, confidence: 0, isSignificant: false, lift: 0 },
    { variantId: 'treatment-a', sampleSize: 8850, conversions: 531, conversionRate: 6.0, confidence: 99.1, isSignificant: true, lift: 20.0 },
  ],
};
