// 概览分析数据（接入 Bewinch 真实采集统计）
// 来源：海外GEO/10-售前诊断报告/评测数据/Bewinch（Scrapeless 4 平台 × MY/SG × 50 题，
// 2026-09-14 采集，stats-engine 统计）。当前周为真实值，前序周/情感为演示模拟。
import type {
  ActionRecommendation,
  BrandMetric,
  OverviewMetric,
  ShareOfVoiceItem,
  SourceCoverageItem,
} from "@/types/analytics";

export const overviewMetrics: OverviewMetric[] = [
  {
    label: "提及率",
    value: "15.9%",
    delta: "+2.1%",
    deltaType: "positive",
    note: "42 条提及 / 264 条有效回答",
    badge: "第 2 名",
    badgeType: "success",
  },
  {
    label: "声量份额",
    value: "25.8%",
    delta: "+2.4%",
    deltaType: "positive",
    note: "按 4 个监测品牌归一",
  },
  {
    label: "平均提及位置",
    value: "1.2",
    delta: "↑0.2",
    deltaType: "positive",
    note: "数值越小越好",
  },
  {
    label: "正向情感占比",
    value: "95.2%",
    delta: "+4.1%",
    deltaType: "positive",
    note: "正向 157 ÷（正向 157 + 负向 8）",
  },
];

export const visibilityTrend = [
  { date: "09/08", value: 13.2 },
  { date: "09/09", value: 11.5 },
  { date: "09/10", value: 15.6 },
  { date: "09/11", value: 12.8 },
  { date: "09/12", value: 16.4 },
  { date: "09/13", value: 13.9 },
  { date: "09/14", value: 15.9 },
];

/** 多品牌提及率趋势（比较网站打开时展示） */
export const visibilityTrendMulti = [
  { date: "09/08", Bewinch: 13.2, Coway: 21.5, Novita: 13.8, Sterra: 12.4 },
  { date: "09/09", Bewinch: 11.5, Coway: 23.0, Novita: 12.1, Sterra: 13.2 },
  { date: "09/10", Bewinch: 15.6, Coway: 20.2, Novita: 14.0, Sterra: 10.8 },
  { date: "09/11", Bewinch: 12.8, Coway: 22.6, Novita: 11.5, Sterra: 12.0 },
  { date: "09/12", Bewinch: 16.4, Coway: 21.0, Novita: 13.5, Sterra: 10.2 },
  { date: "09/13", Bewinch: 13.9, Coway: 23.2, Novita: 12.0, Sterra: 11.5 },
  { date: "09/14", Bewinch: 15.9, Coway: 22.4, Novita: 12.5, Sterra: 11.0 },
];

export const averagePositionTrend = [
  { date: "09/08", value: 1.45 },
  { date: "09/09", value: 1.6 },
  { date: "09/10", value: 1.3 },
  { date: "09/11", value: 1.5 },
  { date: "09/12", value: 1.2 },
  { date: "09/13", value: 1.4 },
  { date: "09/14", value: 1.17 },
];

/** 多品牌平均提及位置趋势 */
export const averagePositionTrendMulti = [
  { date: "09/08", Bewinch: 1.45, Coway: 1.3, Novita: 1.7, Sterra: 1.8 },
  { date: "09/09", Bewinch: 1.6, Coway: 1.15, Novita: 1.5, Sterra: 1.62 },
  { date: "09/10", Bewinch: 1.3, Coway: 1.28, Novita: 1.72, Sterra: 1.5 },
  { date: "09/11", Bewinch: 1.5, Coway: 1.1, Novita: 1.48, Sterra: 1.66 },
  { date: "09/12", Bewinch: 1.2, Coway: 1.25, Novita: 1.68, Sterra: 1.52 },
  { date: "09/13", Bewinch: 1.4, Coway: 1.08, Novita: 1.55, Sterra: 1.6 },
  { date: "09/14", Bewinch: 1.17, Coway: 1.14, Novita: 1.58, Sterra: 1.55 },
];

// 声量份额趋势（本品单线，0-100）
export const shareTrend = [
  { date: "09/08", value: 22.8 },
  { date: "09/09", value: 21.2 },
  { date: "09/10", value: 25.1 },
  { date: "09/11", value: 23.0 },
  { date: "09/12", value: 26.3 },
  { date: "09/13", value: 24.4 },
  { date: "09/14", value: 25.8 },
];

// 声量份额多品牌趋势（比较维度为竞品对比时展示）
export const shareTrendMulti = [
  { date: "09/08", Bewinch: 22.8, Coway: 37.5, Novita: 22.4, Sterra: 18.4 },
  { date: "09/09", Bewinch: 21.2, Coway: 38.6, Novita: 21.0, Sterra: 19.2 },
  { date: "09/10", Bewinch: 25.1, Coway: 35.8, Novita: 22.8, Sterra: 17.0 },
  { date: "09/11", Bewinch: 23.0, Coway: 37.2, Novita: 20.5, Sterra: 18.8 },
  { date: "09/12", Bewinch: 26.3, Coway: 36.0, Novita: 21.8, Sterra: 17.4 },
  { date: "09/13", Bewinch: 24.4, Coway: 37.0, Novita: 20.0, Sterra: 18.6 },
  { date: "09/14", Bewinch: 25.8, Coway: 36.2, Novita: 20.2, Sterra: 17.8 },
];

/** 可见度平台×主题热力矩阵（数值为提及率 0-100） */
/** 有采集数据的平台才进图表；AI Mode 目前只是筛选项 */
export const visibilityMatrixPlatforms = ["ChatGPT", "AIO", "Gemini", "Perplexity"];
export const visibilityMatrixTopics = [
  "台式净饮机",
  "小户型净饮机",
];
/** 行=主题，列=平台，值=提及率（Bewinch 2026-09-14 采集，全部问题口径） */
export const visibilityMatrixData: number[][] = [
  [26, 50, 16, 16],
  [32, 53.7, 16, 16],
];

// 正向情感占比趋势（0-100）；末点为 2026-09-14 真实判读，前序日期为演示模拟
export const sentimentTrend = [
  { date: "09/08", value: 91.2 },
  { date: "09/09", value: 89.4 },
  { date: "09/10", value: 93.6 },
  { date: "09/11", value: 90.1 },
  { date: "09/12", value: 94.8 },
  { date: "09/13", value: 92.6 },
  { date: "09/14", value: 95.2 },
];

// 正向情感占比排名（按 sentiment 降序）
// 正向情感占比按 Bewinch 售前诊断的 Claim 口径：正向 ÷（正向 + 负向）
export const sentimentRows: BrandMetric[] = [
  { name: "Bewinch", mentionRate: 15.9, sov: 25.8, sentiment: 95.2, position: 1.2 },
  { name: "Coway", mentionRate: 22.4, sov: 36.2, sentiment: 81.7, position: 1.1 },
  { name: "Novita", mentionRate: 12.5, sov: 20.2, sentiment: 69.7, position: 1.6 },
  { name: "Sterra", mentionRate: 11.0, sov: 17.8, sentiment: 58.7, position: 1.6 },
];

export const shareOfVoice: ShareOfVoiceItem[] = [
  { name: "Coway", value: 36.2, color: "#2769d8" },
  { name: "Bewinch", value: 25.8, color: "#4bb62f" },
  { name: "Novita", value: 20.2, color: "#d9822b" },
  { name: "Sterra", value: 17.8, color: "#884fe6" },
];

export const visibilityRows: BrandMetric[] = [
  { name: "Coway", mentionRate: 22.4, sov: 36.2, sentiment: 58, position: 1.1 },
  { name: "Bewinch", mentionRate: 15.9, sov: 25.8, sentiment: 64, position: 1.2 },
  { name: "Novita", mentionRate: 12.5, sov: 20.2, sentiment: 52, position: 1.6 },
  { name: "Sterra", mentionRate: 11.0, sov: 17.8, sentiment: 48, position: 1.6 },
];

export const shareRows: BrandMetric[] = [
  { name: "Coway", mentionRate: 22.4, sov: 36.2, sentiment: 58, position: 1.1 },
  { name: "Bewinch", mentionRate: 15.9, sov: 25.8, sentiment: 64, position: 1.2 },
  { name: "Novita", mentionRate: 12.5, sov: 20.2, sentiment: 52, position: 1.6 },
  { name: "Sterra", mentionRate: 11.0, sov: 17.8, sentiment: 48, position: 1.6 },
];

export const rankingRows: BrandMetric[] = [
  { name: "Coway", mentionRate: 22.4, sov: 36.2, sentiment: 58, position: 1.1 },
  { name: "Bewinch", mentionRate: 15.9, sov: 25.8, sentiment: 64, position: 1.2 },
  { name: "Novita", mentionRate: 12.5, sov: 20.2, sentiment: 52, position: 1.6 },
  { name: "Sterra", mentionRate: 11.0, sov: 17.8, sentiment: 48, position: 1.6 },
];

export const sourceCoverage: SourceCoverageItem[] = [
  { name: "AIO", value: 100 },
  { name: "ChatGPT", value: 100 },
  { name: "Gemini", value: 100 },
  { name: "Perplexity", value: 100 },
];

export const actionRecommendations: ActionRecommendation[] = [
  {
    icon: "1",
    title: "补强 Perplexity 与 Gemini 的发现类提及",
    description: "Bewinch 在 Perplexity 与 Gemini 的提及率为 16%，且只出现在点名对比和评价问题里；品类推荐问题中尚未被提及，优先投放对比评测与选购指南内容。",
    priority: "高优先",
  },
  {
    icon: "2",
    title: "把官网引用份额做上两位数",
    description: "bewinch.com 引用份额 6.55%，低于 Coway 的内容资产覆盖；补齐「免安装台式净饮机选购」「小户型净饮机对比」两类中长尾页面。",
    priority: "高优先",
  },
  {
    icon: "3",
    title: "守住 AIO 优势并放大",
    description: "AIO 提及率 50%（第一），把已有的 G3 免安装评测结构化，争取在 AI Mode 同步占位。",
    priority: "中优先",
  },
];
