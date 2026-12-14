// AI 来源转化（海尔需求第 6 条：业务引流与线索归因）——全部为演示数据（Bewinch 场景）
// 结构参考 Peec AI Referrals（GA4 拆 AI 来源会话 → 平台、落地页、渠道对比）与 Profound 的平台收入分布。
// 平台侧数据：GSC 生成式 AI 报告（展示/点击/点击率）、Bing AI Performance（引用）、ChatGPT Business Hub（提及/点击/话题，7 或 28 天滚动窗口、无导出）。
// 不做订单到提示词的逐条归因。落地页路径是 bewinch.com 上真实存在、且在 2026-09-15 监测中被 AI 引用过的页面，数字为演示。

export type MarketKey = "全部" | "新加坡" | "马来西亚";
export type RangeKey = "7d" | "30d" | "90d";

/** 演示数字按市场与时间范围等比缩放（30 天、全部市场为基准） */
export const marketFactor: Record<MarketKey, number> = { 全部: 1, 新加坡: 0.62, 马来西亚: 0.38 };
export const rangeFactor: Record<RangeKey, number> = { "7d": 0.24, "30d": 1, "90d": 2.8 };
export const rangeLabel: Record<RangeKey, string> = { "7d": "近 7 天", "30d": "近 30 天", "90d": "近 90 天" };

/** GA4：AI 来源会话汇总（30 天、全部市场）与上一周期 */
export const aiSummary = {
  current: { sessions: 642, share: 2.4, keyEvents: 23, cvr: 3.6, revenue: 3880 },
  previous: { sessions: 498, share: 1.9, keyEvents: 18, cvr: 3.2, revenue: 2710 },
};

export const platformColors: Record<string, string> = {
  ChatGPT: "#3366FF",
  Perplexity: "#22C55E",
  Copilot: "#F59E0B",
  Gemini: "#884FE6",
  Claude: "#0F8F8F",
};

/** GA4：按 AI 平台（30 天、全部市场） */
export const platformRows = [
  { platform: "ChatGPT", sessions: 468, keyEvents: 17, revenue: 2930 },
  { platform: "Perplexity", sessions: 74, keyEvents: 3, revenue: 689 },
  { platform: "Copilot", sessions: 52, keyEvents: 2, revenue: 0 },
  { platform: "Gemini", sessions: 34, keyEvents: 1, revenue: 261 },
  { platform: "Claude", sessions: 14, keyEvents: 0, revenue: 0 },
];

/** GA4：按日 AI 来源会话，分平台（近 30 天，演示） */
export const dailyTrend = Array.from({ length: 30 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 10, 14 + i));
  const label = `${String(day.getUTCMonth() + 1).padStart(2, "0")}/${String(day.getUTCDate()).padStart(2, "0")}`;
  const wave = Math.sin(i / 2.3) * 2.2 + (i % 7 === 5 || i % 7 === 6 ? -2.5 : 0);
  const grow = i * 0.18;
  return {
    date: label,
    ChatGPT: Math.max(0, Math.round(12.5 + grow + wave)),
    Perplexity: Math.max(0, Math.round(2 + grow * 0.12 + (i % 4 === 0 ? 1 : 0))),
    Copilot: Math.max(0, Math.round(1.4 + (i % 3 === 0 ? 1 : 0))),
    Gemini: Math.max(0, Math.round(0.8 + (i % 5 === 0 ? 1 : 0) + grow * 0.05)),
  };
});

/** GA4：渠道对比（30 天、全部市场） */
export const channelRows = [
  { channel: "自然搜索", sessions: 18420, cvr: 1.9, note: "含 Google AI Overviews / AI Mode 带来的点击，GA4 无法单拆" },
  { channel: "直接访问", sessions: 4960, cvr: 2.6, note: "含没有传来源的 AI 手机 App 访问" },
  { channel: "付费搜索", sessions: 2310, cvr: 2.2 },
  { channel: "社交媒体", sessions: 1240, cvr: 0.9 },
  { channel: "AI 助手", sessions: 642, cvr: 3.6, highlight: true },
];

/** 平台自报数据（各平台原值，不和 GA4 相加） */
export const platformReported = {
  gsc: { impressions: 18400, clicks: 236, label: "Google AI Overviews 与 AI Mode", window: "按所选时间范围", source: "Google Search Console · 生成式 AI 报告" },
  bing: { citations: 1120, citedPages: 34, label: "Copilot 与 Bing", window: "按所选时间范围", source: "Bing Webmaster Tools · AI Performance" },
  chatgpt: {
    mentions: 1380,
    clicks: 118,
    window: "近 28 天",
    capturedAt: "12-12",
    source: "ChatGPT Business Hub · Insights",
    topics: [
      { name: "Home water purifiers and filtration", share: 46 },
      { name: "Small apartment kitchen appliances", share: 21 },
      { name: "Hot water dispensers for tea and coffee", share: 15 },
      { name: "Filter replacement and maintenance", share: 11 },
      { name: "Product comparisons and reviews", share: 7 },
    ],
  },
};

export type LandingPage = {
  id: string;
  title: string;
  /** 去掉语言前缀后的路径：同一页面的不同语言版本按它合并 */
  path: string;
  kind: "博客" | "产品页";
  ga4: { sessions: number; keyEvents: number; revenue: number };
  gsc: { impressions: number; clicks: number };
  bingCitations: number;
};

export const landingPages: LandingPage[] = [
  { id: "lp-2", title: "免安装净饮机租房选购指南（G3）", path: "/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide", kind: "博客", ga4: { sessions: 138, keyEvents: 6, revenue: 612 }, gsc: { impressions: 3380, clicks: 41 }, bingCitations: 228 },
  { id: "lp-1", title: "新马台式净饮机选购指南（G5）", path: "/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained", kind: "博客", ga4: { sessions: 112, keyEvents: 4, revenue: 0 }, gsc: { impressions: 4120, clicks: 58 }, bingCitations: 196 },
  { id: "lp-3", title: "新加坡小户型净水器推荐（G3）", path: "/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3", kind: "博客", ga4: { sessions: 86, keyEvents: 3, revenue: 612 }, gsc: { impressions: 5060, clicks: 72 }, bingCitations: 154 },
  { id: "lp-4", title: "G3C 产品页", path: "/products/bewinch-g3c-countertop-instant-heating-household-compact-direct-drink-ro-integrated-water-purifier-with-mineral-ice-making-cold-water-dispensing", kind: "产品页", ga4: { sessions: 74, keyEvents: 4, revenue: 1378 }, gsc: { impressions: 1240, clicks: 18 }, bingCitations: 88 },
  { id: "lp-5", title: "台式与厨下式净水器对比", path: "/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models", kind: "博客", ga4: { sessions: 51, keyEvents: 1, revenue: 0 }, gsc: { impressions: 1920, clicks: 22 }, bingCitations: 132 },
  { id: "lp-6", title: "N7 产品页", path: "/products/bewinch-n7-reverse-osmosis-water-purifier-weakly-alkaline-instant-hot-drinking-for-tea-tabletop-household-integrated-system-rt702", kind: "产品页", ga4: { sessions: 42, keyEvents: 2, revenue: 745 }, gsc: { impressions: 610, clicks: 7 }, bingCitations: 64 },
  { id: "lp-7", title: "G3 冰热款产品页", path: "/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320", kind: "产品页", ga4: { sessions: 39, keyEvents: 2, revenue: 0 }, gsc: { impressions: 880, clicks: 9 }, bingCitations: 71 },
  { id: "lp-8", title: "N9S 产品页", path: "/products/bewinch-n9s-hydrogen-infused-alkaline-water-dispenser-instant-hot-direct-drinking-brew-tea-compact-tabletop-ro-purifier-rt801", kind: "产品页", ga4: { sessions: 18, keyEvents: 0, revenue: 0 }, gsc: { impressions: 290, clicks: 3 }, bingCitations: 22 },
];
