// Bewinch 演示数据：用于模拟 GA4 报表，未读取真实账号。

export type RangeKey = "7d" | "30d" | "90d";
export const rangeDays: Record<RangeKey, number> = { "7d": 7, "30d": 30, "90d": 90 };
export const rangeLabel: Record<RangeKey, string> = { "7d": "近 7 天", "30d": "近 30 天", "90d": "近 90 天" };

export type Platform = {
  name: string;
  color: string;
  /** 日会话 = base + growth × 天序号，再加扰动 */
  base: number;
  growth: number;
  cvr: number;
  engagement: number;
  /** 每次转化的平均收入（S$），含非购买转化，所以低于客单价 */
  revenuePerConversion: number;
};

export const platforms: Platform[] = [
  { name: "ChatGPT", color: "#257de0", base: 8, growth: 0.046, cvr: 0.036, engagement: 0.48, revenuePerConversion: 172 },
  { name: "Perplexity", color: "#b64c15", base: 1.2, growth: 0.008, cvr: 0.041, engagement: 0.55, revenuePerConversion: 230 },
  { name: "Copilot", color: "#007e65", base: 1, growth: 0.0045, cvr: 0.038, engagement: 0.44, revenuePerConversion: 120 },
  { name: "Gemini", color: "#925f00", base: 0.6, growth: 0.003, cvr: 0.029, engagement: 0.41, revenuePerConversion: 260 },
  { name: "Claude", color: "#6a4ce2", base: 0.2, growth: 0.0015, cvr: 0.02, engagement: 0.5, revenuePerConversion: 150 },
];

/** 180 天日数据（到 2026-12-13），够算 90 天和上一周期 */
const TOTAL_DAYS = 180;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const daily: { date: string; sessions: Record<string, number> }[] = (() => {
  const rand = seeded(20261214);
  const end = Date.UTC(2026, 11, 13);
  return Array.from({ length: TOTAL_DAYS }, (_, i) => {
    const day = new Date(end - (TOTAL_DAYS - 1 - i) * 86400000);
    const weekday = day.getUTCDay();
    const weekendDip = weekday === 0 || weekday === 6 ? 0.8 : 1;
    const sessions: Record<string, number> = {};
    for (const p of platforms) {
      const noise = 0.75 + rand() * 0.5;
      sessions[p.name] = Math.max(0, Math.round((p.base + p.growth * i) * weekendDip * noise));
    }
    return {
      date: `${String(day.getUTCMonth() + 1).padStart(2, "0")}/${String(day.getUTCDate()).padStart(2, "0")}`,
      sessions,
    };
  });
})();

/** GA4 其他渠道（30 天），用于渠道对比；其他天数按比例 */
export const channelBase = [
  { channel: "自然搜索", sessions: 18420, cvr: 1.9, note: "含 Google AI Overviews / AI Mode 带来的点击，GA4 归不到 AI 助手" },
  { channel: "直接访问", sessions: 4960, cvr: 2.6, note: "含没有传来源的 AI 手机 App 访问" },
  { channel: "付费搜索", sessions: 2310, cvr: 2.2, note: "" },
];

/** 落地页：占 AI 来源会话的比例与各自表现（按会话入口页统计） */
export type LandingPage = {
  title: string;
  /** 演示用的入口页路径 */
  path: string;
  kind: "博客" | "产品页";
  share: number;
  engagement: number;
  cvr: number;
  revenuePerConversion: number;
};

export const landingPages: LandingPage[] = [
  { title: "免安装净饮机租房选购指南（G3）", path: "/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide", kind: "博客", share: 0.215, engagement: 0.52, cvr: 0.043, revenuePerConversion: 102 },
  { title: "新马台式净饮机选购指南（G5）", path: "/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained", kind: "博客", share: 0.174, engagement: 0.49, cvr: 0.036, revenuePerConversion: 0 },
  { title: "新加坡小户型净水器推荐（G3）", path: "/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3", kind: "博客", share: 0.134, engagement: 0.5, cvr: 0.035, revenuePerConversion: 204 },
  { title: "G3C 产品页", path: "/products/bewinch-g3c-countertop-instant-heating-household-compact-direct-drink-ro-integrated-water-purifier-with-mineral-ice-making-cold-water-dispensing", kind: "产品页", share: 0.115, engagement: 0.46, cvr: 0.054, revenuePerConversion: 344 },
  { title: "台式与厨下式净水器对比", path: "/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models", kind: "博客", share: 0.079, engagement: 0.43, cvr: 0.02, revenuePerConversion: 0 },
  { title: "N7 产品页", path: "/products/bewinch-n7-reverse-osmosis-water-purifier-weakly-alkaline-instant-hot-drinking-for-tea-tabletop-household-integrated-system-rt702", kind: "产品页", share: 0.065, engagement: 0.47, cvr: 0.048, revenuePerConversion: 372 },
  { title: "G3 冰热款产品页", path: "/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320", kind: "产品页", share: 0.061, engagement: 0.42, cvr: 0.051, revenuePerConversion: 0 },
  { title: "N9S 产品页", path: "/products/bewinch-n9s-hydrogen-infused-alkaline-water-dispenser-instant-hot-direct-drinking-brew-tea-compact-tabletop-ro-purifier-rt801", kind: "产品页", share: 0.028, engagement: 0.38, cvr: 0, revenuePerConversion: 0 },
];
