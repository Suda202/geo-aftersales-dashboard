/** 国家指标直接取现有采集切片，原型补充的整行示例须标「演示」。 */
export const marketMetricColumns = [
  ["mention_rate", "提及率"],
  ["mention_rank", "提及率排名"],
  ["share_of_voice", "声量份额"],
  ["average_rank", "平均提及位置"],
  ["official_share", "引用份额"],
  ["positive_sentiment_share", "正向情感占比"],
] as const;

export type MarketMetrics = Partial<Record<(typeof marketMetricColumns)[number][0], string>>;
export type QuestionsJson = { metrics: Record<string, { kpis?: MarketMetrics }> };
export type CountryRow = { country: string; code?: string; demo?: boolean; metrics?: MarketMetrics };

export const countryRows: CountryRow[] = [
  { country: "新加坡", code: "SG" },
  { country: "马来西亚", code: "MY" },
  { country: "英国", demo: true, metrics: { mention_rate: "11.2%", mention_rank: "8", share_of_voice: "2.8%", average_rank: "3.4", official_share: "2.6%", positive_sentiment_share: "72.0%" } },
  { country: "美国", demo: true, metrics: { mention_rate: "5.7%", mention_rank: "16", share_of_voice: "1.3%", average_rank: "4.1", official_share: "1.9%", positive_sentiment_share: "64.0%" } },
];

export function displayMarketMetric(key: (typeof marketMetricColumns)[number][0], metrics?: MarketMetrics) {
  const value = metrics?.[key];
  return value && !["—", "–", "-"].includes(value) ? (key === "mention_rank" ? `#${value}` : value) : "—";
}
