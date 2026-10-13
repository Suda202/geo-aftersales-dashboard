// 分析数据相关类型

export type FilterChip = {
  label: string;
  value: string;
};

// ── 全局筛选 ──

export type DateRangePreset = "last7Days" | "last30Days" | "last60Days" | "last90Days" | "last180Days" | "last365Days" | "custom";

/** 对比时段计算方式（对齐 Profound Prev. Period 逻辑） */
export type ComparisonPreset = "prevPeriod" | "prevPeriodLastMonth" | "custom";

export type GlobalDateRange = {
  preset: DateRangePreset;
  /** ISO date string, 周一开始 */
  startDate: string;
  /** ISO date string, 周日结束 */
  endDate: string;
};

/** 对比时段：默认取所选日期范围紧邻之前、等长的窗口 */
export type ComparisonRange = {
  preset: ComparisonPreset;
  /** ISO date string，自定义时生效 */
  startDate: string;
  endDate: string;
};

export type TopicType = "品牌" | "非品牌";

export type GlobalFilterState = {
  dateRange: GlobalDateRange;
  /** 对比时段 */
  comparison: ComparisonRange;
  platforms: string[];
  topics: string[];
  /** 标签（含诊断意图） */
  tags: string[];
  regions: string[];
  /** 用户画像 id；含 NO_PERSONA_VALUE 表示「无画像」 */
  personas: string[];
};

export type GlobalFilterOption = {
  label: string;
  value: string;
};

// ── 数据模型（对齐 PRD 1.1.4.1 数据层级） ──

/** 监测主题 */
export type Topic = {
  id: string;
  name: string;
  type: TopicType;
  status: "启用" | "停用";
  promptCount: number;
};

/** 监测问题 */
export type Prompt = {
  id: string;
  topicId: string;
  topicName: string;
  text: string;
  translation: string;
  analysisTypes: ("可见度" | "情感")[];
  /** 情感对象，analysisTypes 含"情感"时必填 */
  sentimentTarget?: string;
  tags: string[];
  status: "启用" | "停用";
  createdAt: string;
  updatedAt: string;
};

/** 有效回答 */
export type Answer = {
  id: string;
  promptId: string;
  platform: string;
  content: string;
  completedAt: string;
  status: "有效" | "未获取";
};

/** 原始引用记录 */
export type CitationRecord = {
  answerId: string;
  url: string;
  domain: string;
  /** 该回答中此 URL 的实际引用次数 */
  count: number;
};

/** 品牌提及 */
export type BrandMention = {
  answerId: string;
  brand: string;
  firstPosition: number;
  isMonitored: boolean;
  isCompetitor: boolean;
};

/** 情感句子 */
export type SentimentSentence = {
  answerId: string;
  brand: string;
  type: "正面" | "负面";
  text: string;
};

// ── 看板指标（对齐 PRD 1.2/1.3） ──

export type BrandMetric = {
  name: string;
  /** 提及率 (0-100) */
  mentionRate: number;
  /** 声量份额 (0-100) */
  sov: number;
  /** 正向情感占比 (0-100) */
  sentiment: number;
  /** 平均提及位置 */
  position: number;
};

/** @deprecated 使用 BrandMetric.mentionRate */
export type LegacyBrandMetric = {
  name: string;
  score: number;
  sov: number;
  sentiment: number;
  position: number;
};

export type CitationSourceRow = {
  level: "domain" | "host" | "url";
  source: string;
  retrieved: string;
  citation: string;
  type: string;
};

export type ChatRow = {
  model: string;
  prompt: string;
  answer: string;
  mentions: number;
  position: number;
  sentiment: number;
  topic: string;
};

export type TopicGroup = {
  name: string;
  count: number;
};

export type OverviewMetric = {
  label: string;
  value: string;
  delta: string;
  deltaType: "positive" | "negative" | "neutral";
  note: string;
  badge?: string;
  badgeType?: "success" | "warning" | "neutral";
};

export type ShareOfVoiceItem = {
  name: string;
  value: number;
  color: string;
};

export type SourceCoverageItem = {
  name: string;
  value: number;
};

export type ActionRecommendation = {
  icon: string;
  title: string;
  description: string;
  priority: "高优先" | "中优先" | "低优先";
};

export type BrandInsightGroup = {
  title: string;
  items: readonly string[];
};

export type SettingsSection = {
  title: string;
  rows: readonly (readonly string[])[];
};

export type SourceDetail = {
  title: string;
  domain: string;
  rate: string;
  level: string;
};
