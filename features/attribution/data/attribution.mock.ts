// Bewinch 演示数据：用于模拟 GA4 报表，未读取真实账号。

export type RangeKey = "7d" | "30d" | "90d";
export const rangeDays: Record<RangeKey, number> = { "7d": 7, "30d": 30, "90d": 90 };
export const rangeLabel: Record<RangeKey, string> = { "7d": "近 7 天", "30d": "近 30 天", "90d": "近 90 天" };

export type Platform = {
  name: string;
  color: string;
  /** 日会话期望 = base + growth × 天序号，按泊松分布抽样 */
  base: number;
  growth: number;
  cvr: number;
  engagement: number;
  /** 样例中，每个转化会话首次触发后平均多出的关键事件次数。 */
  repeatKeyEvents: number;
  /** 每次转化的平均收入（S$），含非购买转化，所以低于客单价 */
  revenuePerConversion: number;
};

export const platforms: Platform[] = [
  { name: "ChatGPT", color: "#257de0", base: 8, growth: 0.046, cvr: 0.036, engagement: 0.48, repeatKeyEvents: 0.35, revenuePerConversion: 172 },
  { name: "Perplexity", color: "#b64c15", base: 1.8, growth: 0.012, cvr: 0.041, engagement: 0.55, repeatKeyEvents: 0.25, revenuePerConversion: 230 },
  { name: "Copilot", color: "#007e65", base: 1.3, growth: 0.008, cvr: 0.038, engagement: 0.44, repeatKeyEvents: 0.2, revenuePerConversion: 120 },
  { name: "Gemini", color: "#925f00", base: 1, growth: 0.006, cvr: 0.029, engagement: 0.41, repeatKeyEvents: 0.3, revenuePerConversion: 260 },
  { name: "Claude", color: "#6a4ce2", base: 0.4, growth: 0.004, cvr: 0.02, engagement: 0.5, repeatKeyEvents: 0.15, revenuePerConversion: 150 },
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

/** 小流量按整数计数会很规则，用泊松抽样让低量平台也有自然起伏 */
function poisson(mean: number, rand: () => number) {
  const limit = Math.exp(-mean);
  let k = 0;
  let p = rand();
  while (p > limit) {
    k += 1;
    p *= rand();
  }
  return k;
}

export const daily: { date: string; sessions: Record<string, number> }[] = (() => {
  const rand = seeded(20261214);
  const end = Date.UTC(2026, 11, 13);
  return Array.from({ length: TOTAL_DAYS }, (_, i) => {
    const day = new Date(end - (TOTAL_DAYS - 1 - i) * 86400000);
    const weekday = day.getUTCDay();
    const weekendDip = weekday === 0 || weekday === 6 ? 0.8 : 1;
    const sessions: Record<string, number> = {};
    const dayFactor = 0.85 + rand() * 0.3;
    for (const p of platforms) {
      sessions[p.name] = poisson((p.base + p.growth * i) * weekendDip * dayFactor, rand);
    }
    return {
      date: `${String(day.getUTCMonth() + 1).padStart(2, "0")}/${String(day.getUTCDate()).padStart(2, "0")}`,
      sessions,
    };
  });
})();

/** 落地页：占 AI 来源会话的比例与各自表现（按会话入口页统计） */
export type LandingPage = {
  title: string;
  /** 演示用的入口页路径 */
  path: string;
  share: number;
  cvr: number;
};

export const landingPages: LandingPage[] = [
  { title: "免安装净饮机租房选购指南（G3）", path: "/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier-for-a-singapore-rental-or-compact-kitchen-a-practical-bewinch-g3-guide", share: 0.215, cvr: 0.043 },
  { title: "新马台式净饮机选购指南（G5）", path: "/blogs/news/how-to-choose-a-countertop-water-purifier-in-singapore-and-malaysia-bewinch-g5-explained", share: 0.174, cvr: 0.036 },
  { title: "新加坡小户型净水器推荐（G3）", path: "/blogs/news/best-water-purifier-in-singapore-for-small-homes-a-practical-guide-to-the-bewinch-g3", share: 0.134, cvr: 0.035 },
  { title: "G3C 产品页", path: "/products/bewinch-g3c-countertop-instant-heating-household-compact-direct-drink-ro-integrated-water-purifier-with-mineral-ice-making-cold-water-dispensing", share: 0.115, cvr: 0.054 },
  { title: "台式与厨下式净水器对比", path: "/blogs/news/bewinch-countertop-water-purifier-redefine-home-drinking-water-surpass-traditional-under-sink-models", share: 0.079, cvr: 0.02 },
  { title: "N7 产品页", path: "/products/bewinch-n7-reverse-osmosis-water-purifier-weakly-alkaline-instant-hot-drinking-for-tea-tabletop-household-integrated-system-rt702", share: 0.065, cvr: 0.048 },
  { title: "G3 冰热款产品页", path: "/products/bewinch-g3-ice-hot-water-dispenser-ro-mineral-infused-cooling-heating-compact-tabletop-all-in-one-for-family-r320", share: 0.061, cvr: 0.051 },
  { title: "N9S 产品页", path: "/products/bewinch-n9s-hydrogen-infused-alkaline-water-dispenser-instant-hot-direct-drinking-brew-tea-compact-tabletop-ro-purifier-rt801", share: 0.028, cvr: 0 },
];
