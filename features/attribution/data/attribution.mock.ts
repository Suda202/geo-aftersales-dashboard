// AI 来源转化（海尔需求第 6 条：业务引流与线索归因）
// 全部为演示数据（Bewinch 场景）：GSC / Bing / GA4 / Shopify 的数字、数据接入状态。
// 落地页路径是 bewinch.com 上真实存在、且在 2026-09-15 监测中被 AI 引用过的页面；页面上的数字是演示。
// 口径边界：只展示各平台自己能报的数；不把单个订单归到某个提示词或某条 AI 回答（拿不到用户问了什么）。

export type MarketKey = "全部" | "新加坡" | "马来西亚";
export type RangeKey = "7d" | "30d" | "90d";

/** 演示数字按市场与时间范围等比缩放（30 天、全部市场为基准） */
export const marketFactor: Record<MarketKey, number> = { 全部: 1, 新加坡: 0.62, 马来西亚: 0.38 };
export const rangeFactor: Record<RangeKey, number> = { "7d": 0.24, "30d": 1, "90d": 2.8 };
export const rangeLabel: Record<RangeKey, string> = { "7d": "近 7 天", "30d": "近 30 天", "90d": "近 90 天" };

/** 按 AI 平台的进站与转化（30 天、全部市场） */
export type PlatformRow = {
  platform: string;
  /** 平台侧数据；null = 平台不提供 */
  platformSide: { label: string; value: number; source: "GSC" | "Bing" }[] | null;
  /** GA4 识别到的 AI 来源会话；null = GA4 计入自然搜索，单拆不出来 */
  sessions: number | null;
  leads: number | null;
  orders: number | null;
  detect: string;
};

export const platformRows: PlatformRow[] = [
  { platform: "ChatGPT", platformSide: null, sessions: 468, leads: 17, orders: 5, detect: "referrer chatgpt.com；utm_source=chatgpt.com" },
  { platform: "Perplexity", platformSide: null, sessions: 74, leads: 3, orders: 1, detect: "referrer perplexity.ai" },
  { platform: "Copilot", platformSide: [{ label: "引用", value: 1120, source: "Bing" }], sessions: 52, leads: 2, orders: 0, detect: "referrer copilot.microsoft.com；Bing AI Performance" },
  { platform: "Gemini", platformSide: null, sessions: 48, leads: 1, orders: 0, detect: "referrer gemini.google.com" },
  {
    platform: "Google AI Overviews / AI Mode",
    platformSide: [
      { label: "展示", value: 18400, source: "GSC" },
      { label: "点击", value: 236, source: "GSC" },
    ],
    sessions: null,
    leads: null,
    orders: null,
    detect: "GSC 生成式 AI 报告；GA4 里计入自然搜索",
  },
];

/** 转化漏斗基准（30 天、全部市场）：AI 来源为 GA4 能识别来源的会话；对照组为 GA4 自然搜索 */
export const funnelBase = {
  ai: { sessions: 642, engaged: 281, leads: 23, orders: 6, revenue: 3880 },
  organic: { sessions: 4860, engaged: 1650, leads: 58, orders: 19, revenue: 11920 },
};

/** GA4 未单列但可能来自 AI 的流量（30 天、全部市场，演示） */
export const hiddenAiTraffic = [
  { label: "Google AI 点击（GSC 自报）", value: 236, note: "GA4 记在自然搜索里，只能用 GSC 点击数旁证" },
  { label: "直接访问到深层博客页", value: 310, note: "无 referrer、无 UTM，多见于 AI 手机 App；不计入任何口径" },
];

/** 周趋势（演示）：GA4 AI 来源会话与 GSC AI 点击 */
export const weeklyTrend = [
  { date: "09-21", sessions: 88, gscClicks: 31 },
  { date: "09-28", sessions: 96, gscClicks: 34 },
  { date: "10-05", sessions: 104, gscClicks: 33 },
  { date: "10-12", sessions: 118, gscClicks: 41 },
  { date: "10-19", sessions: 112, gscClicks: 44 },
  { date: "10-26", sessions: 129, gscClicks: 47 },
  { date: "11-02", sessions: 137, gscClicks: 49 },
  { date: "11-09", sessions: 141, gscClicks: 52 },
  { date: "11-16", sessions: 150, gscClicks: 55 },
  { date: "11-23", sessions: 146, gscClicks: 53 },
  { date: "11-30", sessions: 158, gscClicks: 58 },
  { date: "12-07", sessions: 166, gscClicks: 61 },
];

export type LandingPage = {
  id: string;
  title: string;
  /** 去掉语言前缀后的路径：同一页面的不同语言版本按它合并 */
  path: string;
  kind: "博客" | "产品页";
  /** 30 天、全部市场 */
  gsc: { impressions: number; clicks: number };
  bingCitations: number;
  ga4: { sessions: number; leads: number; orders: number };
};

export const landingPages: LandingPage[] = [
  { id: "lp-1", title: "新马台式净饮机选购指南（G5）", path: "/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained", kind: "博客", gsc: { impressions: 4120, clicks: 58 }, bingCitations: 196, ga4: { sessions: 112, leads: 4, orders: 1 } },
  { id: "lp-2", title: "免安装净饮机租房选购指南（G3）", path: "/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide", kind: "博客", gsc: { impressions: 3380, clicks: 41 }, bingCitations: 228, ga4: { sessions: 138, leads: 6, orders: 1 } },
  { id: "lp-3", title: "新加坡小户型净水器推荐（G3）", path: "/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3", kind: "博客", gsc: { impressions: 5060, clicks: 72 }, bingCitations: 154, ga4: { sessions: 86, leads: 3, orders: 1 } },
  { id: "lp-4", title: "G3C 产品页", path: "/products/bewinch-g3c-countertop-instant-heating-household-compact-direct-drink-ro-integrated-water-purifier-with-mineral-ice-making-cold-water-dispensing", kind: "产品页", gsc: { impressions: 1240, clicks: 18 }, bingCitations: 88, ga4: { sessions: 74, leads: 4, orders: 2 } },
  { id: "lp-5", title: "台式与厨下式净水器对比", path: "/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models", kind: "博客", gsc: { impressions: 1920, clicks: 22 }, bingCitations: 132, ga4: { sessions: 51, leads: 1, orders: 0 } },
  { id: "lp-6", title: "N7 产品页", path: "/products/bewinch-n7-reverse-osmosis-water-purifier-weakly-alkaline-instant-hot-drinking-for-tea-tabletop-household-integrated-system-rt702", kind: "产品页", gsc: { impressions: 610, clicks: 7 }, bingCitations: 64, ga4: { sessions: 42, leads: 2, orders: 1 } },
  { id: "lp-7", title: "G3 冰热款产品页", path: "/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320", kind: "产品页", gsc: { impressions: 880, clicks: 9 }, bingCitations: 71, ga4: { sessions: 39, leads: 2, orders: 0 } },
  { id: "lp-8", title: "N9S 产品页", path: "/products/bewinch-n9s-hydrogen-infused-alkaline-water-dispenser-instant-hot-direct-drinking-brew-tea-compact-tabletop-ro-purifier-rt801", kind: "产品页", gsc: { impressions: 290, clicks: 3 }, bingCitations: 22, ga4: { sessions: 18, leads: 0, orders: 0 } },
];

/** 数据接入（演示状态） */
export type DataSource = {
  name: string;
  provides: string;
  method: "授权连接" | "手动上传";
  status: "已连接" | "已上传" | "未接入";
  lastSync?: string;
  coverage?: string;
  note?: string;
};

export const dataSources: DataSource[] = [
  { name: "Google Analytics 4", provides: "AI 来源会话、落地页、停留与事件、表单与 WhatsApp 点击", method: "授权连接", status: "已连接", lastSync: "12-14 08:00", coverage: "每日同步" },
  { name: "Shopify", provides: "订单数与金额（按 GA4 会话来源汇总）", method: "授权连接", status: "已连接", lastSync: "12-14 08:05", coverage: "每日同步" },
  { name: "Google Search Console · 生成式 AI 报告", provides: "AI Overviews 与 AI Mode 的展示、点击、点击率，按页面、国家、日期", method: "手动上传", status: "已上传", lastSync: "12-08", coverage: "11-08 至 12-07", note: "没有公开 API；导出 zip 整包上传。报告不含查询词" },
  { name: "Bing Webmaster Tools · AI Performance", provides: "Copilot 与 Bing 的引用次数、被引用页面", method: "手动上传", status: "已上传", lastSync: "12-08", coverage: "11-08 至 12-07", note: "没有公开 API；公开预览阶段" },
];

export const aiReferrerRules = [
  { platform: "ChatGPT", referrer: "chatgpt.com、chat.openai.com", utm: "utm_source=chatgpt.com" },
  { platform: "Perplexity", referrer: "perplexity.ai", utm: "utm_source=perplexity" },
  { platform: "Gemini", referrer: "gemini.google.com", utm: "utm_source=gemini" },
  { platform: "Copilot", referrer: "copilot.microsoft.com、bing.com/chat", utm: "utm_source=copilot" },
  { platform: "Claude", referrer: "claude.ai", utm: "—" },
];

export const metricDefinitions = [
  { metric: "AI 来源会话", definition: "GA4 会话的来源（referrer）或 UTM 命中下方识别规则", source: "GA4" },
  { metric: "有效访问", definition: "停留 ≥ 30 秒或浏览 ≥ 2 页", source: "GA4" },
  { metric: "咨询 / 留资", definition: "提交表单或点击 WhatsApp 按钮，同一会话只计一次", source: "GA4" },
  { metric: "下单", definition: "GA4 记到 AI 来源会话上的购买事件（最终点击归因）", source: "GA4 + Shopify" },
  { metric: "Google AI 展示 / 点击", definition: "GSC 生成式 AI 报告原值，不和 GA4 会话相加", source: "GSC" },
  { metric: "Bing AI 引用", definition: "Bing AI Performance 原值；只说明被引用，不代表有点击", source: "Bing" },
];

/** 归因能说明什么、不能说明什么（对客口径） */
export const attributionLimits = {
  can: [
    "AI 平台带来了多少访问，落在哪些页面，其中多少留资或下单（GA4 按会话来源统计）",
    "Google AI 和 Bing 里，官网哪些页面被展示或引用了多少次（平台自报）",
    "AI 来源访客和自然搜索访客的转化率差异",
  ],
  cannot: [
    "用户在 AI 里问了什么：GA4 只记来源平台，GSC 不给查询词",
    "某个订单是哪条提示词、哪条 AI 回答带来的",
    "Google AI 带来的会话和转化：GA4 记在自然搜索里，只能用 GSC 点击数旁证",
    "没有来源信息的访问（多见于 AI 手机 App）：记作直接访问，不计入",
  ],
};
