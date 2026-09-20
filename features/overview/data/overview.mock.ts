// 概览分析 mock 数据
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
    value: "100%",
    delta: "持平",
    deltaType: "neutral",
    note: "上周保持满分",
    badge: "领先",
    badgeType: "success",
  },
  {
    label: "声量份额",
    value: "7.7%",
    delta: "+0.6%",
    deltaType: "positive",
    note: "较上周期小幅提升",
  },
  {
    label: "平均提及位置",
    value: "3.5",
    delta: "↑0.2",
    deltaType: "positive",
    note: "数值越小越好",
  },
  {
    label: "正向情感占比",
    value: "58%",
    delta: "+2.0%",
    deltaType: "positive",
    note: "被评价时的褒贬比例",
  },
];

export const visibilityTrend = [
  { date: "6/29–7/5", value: 87 },
  { date: "7/6–7/12", value: 89 },
  { date: "7/13–7/19", value: 91 },
  { date: "7/20–7/26", value: 93 },
  { date: "7/27–8/2", value: 95 },
  { date: "8/3–8/9", value: 97 },
  { date: "8/10–8/16", value: 100 },
];

/** 多品牌提及率趋势（比较网站打开时展示） */
export const visibilityTrendMulti = [
  { date: "6/29–7/5", CreativeHit: 87, Midjourney: 92, Adobe: 78, Canva: 85, ElevenLabs: 71, Ideogram: 68, Other: 45 },
  { date: "7/6–7/12", CreativeHit: 89, Midjourney: 91, Adobe: 80, Canva: 87, ElevenLabs: 73, Ideogram: 70, Other: 47 },
  { date: "7/13–7/19", CreativeHit: 91, Midjourney: 93, Adobe: 82, Canva: 89, ElevenLabs: 75, Ideogram: 72, Other: 49 },
  { date: "7/20–7/26", CreativeHit: 93, Midjourney: 95, Adobe: 84, Canva: 91, ElevenLabs: 77, Ideogram: 74, Other: 51 },
  { date: "7/27–8/2", CreativeHit: 95, Midjourney: 97, Adobe: 86, Canva: 93, ElevenLabs: 79, Ideogram: 76, Other: 53 },
  { date: "8/3–8/9", CreativeHit: 97, Midjourney: 99, Adobe: 88, Canva: 95, ElevenLabs: 81, Ideogram: 78, Other: 55 },
  { date: "8/10–8/16", CreativeHit: 100, Midjourney: 100, Adobe: 90, Canva: 97, ElevenLabs: 83, Ideogram: 80, Other: 57 },
];

export const averagePositionTrend = [
  { date: "6/29–7/5", value: 3.7 },
  { date: "7/6–7/12", value: 3.68 },
  { date: "7/13–7/19", value: 3.62 },
  { date: "7/20–7/26", value: 3.58 },
  { date: "7/27–8/2", value: 3.54 },
  { date: "8/3–8/9", value: 3.5 },
  { date: "8/10–8/16", value: 3.46 },
];

/** 多品牌平均提及位置趋势 */
export const averagePositionTrendMulti = [
  { date: "6/29–7/5", CreativeHit: 3.7, Midjourney: 2.8, Adobe: 3.2, Canva: 3.5, ElevenLabs: 4.1, Ideogram: 4.5, Other: 5.2 },
  { date: "7/6–7/12", CreativeHit: 3.6, Midjourney: 2.7, Adobe: 3.1, Canva: 3.4, ElevenLabs: 4.0, Ideogram: 4.4, Other: 5.1 },
  { date: "7/13–7/19", CreativeHit: 3.5, Midjourney: 2.6, Adobe: 3.0, Canva: 3.3, ElevenLabs: 3.9, Ideogram: 4.3, Other: 5.0 },
  { date: "7/20–7/26", CreativeHit: 3.4, Midjourney: 2.5, Adobe: 2.9, Canva: 3.2, ElevenLabs: 3.8, Ideogram: 4.2, Other: 4.9 },
  { date: "7/27–8/2", CreativeHit: 3.3, Midjourney: 2.4, Adobe: 2.8, Canva: 3.1, ElevenLabs: 3.7, Ideogram: 4.1, Other: 4.8 },
  { date: "8/3–8/9", CreativeHit: 3.2, Midjourney: 2.3, Adobe: 2.7, Canva: 3.0, ElevenLabs: 3.6, Ideogram: 4.0, Other: 4.7 },
  { date: "8/10–8/16", CreativeHit: 3.1, Midjourney: 2.2, Adobe: 2.6, Canva: 2.9, ElevenLabs: 3.5, Ideogram: 3.9, Other: 4.6 },
];

// 声量份额趋势（本品单线，0-100）
export const shareTrend = [
  { date: "6/29–7/5", value: 6.2 },
  { date: "7/6–7/12", value: 6.5 },
  { date: "7/13–7/19", value: 6.9 },
  { date: "7/20–7/26", value: 7.1 },
  { date: "7/27–8/2", value: 7.3 },
  { date: "8/3–8/9", value: 7.5 },
  { date: "8/10–8/16", value: 7.7 },
];

// 声量份额多品牌趋势（比较维度为竞品对比时展示）
export const shareTrendMulti = [
  { date: "6/29–7/5", CreativeHit: 6.2, Midjourney: 12.1, Adobe: 10.8, Canva: 9.5, ElevenLabs: 5.2, Ideogram: 4.1 },
  { date: "7/6–7/12", CreativeHit: 6.5, Midjourney: 12.3, Adobe: 10.6, Canva: 9.7, ElevenLabs: 5.4, Ideogram: 4.3 },
  { date: "7/13–7/19", CreativeHit: 6.9, Midjourney: 12.5, Adobe: 10.4, Canva: 9.9, ElevenLabs: 5.6, Ideogram: 4.5 },
  { date: "7/20–7/26", CreativeHit: 7.1, Midjourney: 12.7, Adobe: 10.2, Canva: 10.1, ElevenLabs: 5.8, Ideogram: 4.7 },
  { date: "7/27–8/2", CreativeHit: 7.3, Midjourney: 12.9, Adobe: 10.0, Canva: 10.3, ElevenLabs: 6.0, Ideogram: 4.9 },
  { date: "8/3–8/9", CreativeHit: 7.5, Midjourney: 13.1, Adobe: 9.8, Canva: 10.5, ElevenLabs: 6.2, Ideogram: 5.1 },
  { date: "8/10–8/16", CreativeHit: 7.7, Midjourney: 13.3, Adobe: 9.6, Canva: 10.7, ElevenLabs: 6.4, Ideogram: 5.3 },
];

/** 可见度平台×主题热力矩阵（数值为提及率 0-100） */
export const visibilityMatrixPlatforms = ["ChatGPT", "AIO", "AI Mode", "Gemini"];
export const visibilityMatrixTopics = [
  "AI 图像生成工具",
  "品牌对比与替代",
  "创意工作流效率",
  "Midjourney 功能评价",
  "AI 视频生成",
];
/** 行=主题，列=平台，值=提及率 */
export const visibilityMatrixData: number[][] = [
  [100, 96, 92, 88],
  [100, 100, 95, 90],
  [82, 64, 58, 71],
  [96, 90, 84, 79],
  [45, 38, 30, 52],
];

// 正向情感占比趋势（0-100，数值越高代表正面句占比越高）
export const sentimentTrend = [
  { date: "6/29–7/5", value: 52 },
  { date: "7/6–7/12", value: 54 },
  { date: "7/13–7/19", value: 53 },
  { date: "7/20–7/26", value: 56 },
  { date: "7/27–8/2", value: 58 },
  { date: "8/3–8/9", value: 57 },
  { date: "8/10–8/16", value: 58 },
];

// 正向情感占比排名（按 sentiment 降序）
export const sentimentRows: BrandMetric[] = [
  { name: "OpenAI", mentionRate: 96, sov: 6.2, sentiment: 66, position: 1 },
  { name: "CreativeHit", mentionRate: 100, sov: 7.7, sentiment: 62, position: 2.5 },
  { name: "Midjourney", mentionRate: 100, sov: 7.7, sentiment: 58, position: 3.5 },
  { name: "Claude", mentionRate: 82, sov: 5.1, sentiment: 57, position: 2 },
  { name: "Autodraw", mentionRate: 84, sov: 5.4, sentiment: 55, position: 2 },
  { name: "Adobe", mentionRate: 100, sov: 7.7, sentiment: 54, position: 4.8 },
  { name: "Stable Diffusion", mentionRate: 62, sov: 3.2, sentiment: 53, position: 4.5 },
  { name: "Canva", mentionRate: 100, sov: 7.7, sentiment: 52, position: 4.2 },
  { name: "Runway", mentionRate: 70, sov: 4.0, sentiment: 51, position: 3.8 },
  { name: "ElevenLabs", mentionRate: 100, sov: 7.7, sentiment: 49, position: 4 },
  { name: "Pika", mentionRate: 65, sov: 3.5, sentiment: 49, position: 4.2 },
  { name: "Jasper", mentionRate: 74, sov: 4.2, sentiment: 48, position: 3 },
  { name: "Ideogram", mentionRate: 100, sov: 7.7, sentiment: 47, position: 5 },
];

export const shareOfVoice: ShareOfVoiceItem[] = [
  { name: "Midjourney", value: 7.7, color: "#22C55E" },
  { name: "Adobe", value: 7.7, color: "#EF4444" },
  { name: "Canva", value: 7.7, color: "#3366FF" },
  { name: "ElevenLabs", value: 7.7, color: "#F97316" },
  { name: "Ideogram", value: 7.7, color: "#EC4899" },
  { name: "Other", value: 61.5, color: "#8A8F8D" },
];

export const visibilityRows: BrandMetric[] = [
  { name: "Midjourney", mentionRate: 100, sov: 7.7, sentiment: 58, position: 3.5 },
  { name: "Adobe", mentionRate: 100, sov: 7.7, sentiment: 54, position: 4.8 },
  { name: "Canva", mentionRate: 100, sov: 7.7, sentiment: 52, position: 4.2 },
  { name: "ElevenLabs", mentionRate: 100, sov: 7.7, sentiment: 49, position: 4 },
  { name: "Ideogram", mentionRate: 100, sov: 7.7, sentiment: 47, position: 5 },
  { name: "OpenAI", mentionRate: 96, sov: 6.2, sentiment: 66, position: 1 },
  { name: "Autodraw", mentionRate: 84, sov: 5.4, sentiment: 55, position: 2 },
  { name: "Claude", mentionRate: 82, sov: 5.1, sentiment: 57, position: 2 },
  { name: "Jasper", mentionRate: 74, sov: 4.2, sentiment: 48, position: 3 },
  { name: "Runway", mentionRate: 70, sov: 4.0, sentiment: 51, position: 3.8 },
  { name: "Pika", mentionRate: 65, sov: 3.5, sentiment: 49, position: 4.2 },
  { name: "Stable Diffusion", mentionRate: 62, sov: 3.2, sentiment: 53, position: 4.5 },
];

export const shareRows: BrandMetric[] = [
  { name: "Midjourney", mentionRate: 100, sov: 13.3, sentiment: 58, position: 3.5 },
  { name: "Canva", mentionRate: 100, sov: 10.7, sentiment: 52, position: 4.2 },
  { name: "Adobe", mentionRate: 100, sov: 9.6, sentiment: 54, position: 4.8 },
  { name: "CreativeHit", mentionRate: 100, sov: 7.7, sentiment: 62, position: 2.5 },
  { name: "ElevenLabs", mentionRate: 100, sov: 6.4, sentiment: 49, position: 4 },
  { name: "OpenAI", mentionRate: 96, sov: 6.2, sentiment: 66, position: 1 },
  { name: "Ideogram", mentionRate: 100, sov: 5.3, sentiment: 47, position: 5 },
  { name: "Autodraw", mentionRate: 84, sov: 5.4, sentiment: 55, position: 2 },
  { name: "Claude", mentionRate: 82, sov: 5.1, sentiment: 57, position: 2 },
  { name: "Jasper", mentionRate: 74, sov: 4.2, sentiment: 48, position: 3 },
  { name: "Runway", mentionRate: 70, sov: 3.8, sentiment: 51, position: 3.8 },
  { name: "Other", mentionRate: 100, sov: 22.9, sentiment: 50, position: 5.5 },
];

export const rankingRows: BrandMetric[] = [
  { name: "OpenAI", mentionRate: 96, sov: 6.2, sentiment: 66, position: 1 },
  { name: "Autodraw", mentionRate: 84, sov: 5.4, sentiment: 55, position: 2 },
  { name: "Claude", mentionRate: 82, sov: 5.1, sentiment: 57, position: 2 },
  { name: "CreativeHit", mentionRate: 100, sov: 7.7, sentiment: 62, position: 2.5 },
  { name: "Jasper", mentionRate: 74, sov: 4.2, sentiment: 48, position: 3 },
  { name: "Midjourney", mentionRate: 100, sov: 7.7, sentiment: 58, position: 3.5 },
  { name: "Runway", mentionRate: 70, sov: 4.0, sentiment: 51, position: 3.8 },
  { name: "ElevenLabs", mentionRate: 100, sov: 7.7, sentiment: 49, position: 4 },
  { name: "Canva", mentionRate: 100, sov: 7.7, sentiment: 52, position: 4.2 },
  { name: "Pika", mentionRate: 65, sov: 3.5, sentiment: 49, position: 4.2 },
  { name: "Stable Diffusion", mentionRate: 62, sov: 3.2, sentiment: 53, position: 4.5 },
  { name: "Adobe", mentionRate: 100, sov: 7.7, sentiment: 54, position: 4.8 },
  { name: "Ideogram", mentionRate: 100, sov: 7.7, sentiment: 47, position: 5 },
];

export const sourceCoverage: SourceCoverageItem[] = [
  { name: "ChatGPT", value: 100 },
  { name: "Gemini", value: 100 },
  { name: "AIO", value: 82 },
  { name: "AI Mode", value: 74 },
];

export const actionRecommendations: ActionRecommendation[] = [
  {
    icon: "1",
    title: "扩展 AIO 可引用来源",
    description: "补齐 3 篇对比评测与 2 个产品文档入口。",
    priority: "高优先",
  },
  {
    icon: "2",
    title: "更新 Midjourney 替代方案页面",
    description: "强化价格、商用授权和中文工作流内容。",
    priority: "中优先",
  },
  {
    icon: "3",
    title: "建立周度竞品排名监控",
    description: "跟踪 OpenAI、Canva、Adobe 的排名变化。",
    priority: "中优先",
  },
];
