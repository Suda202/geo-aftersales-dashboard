import type { ComparisonPreset, DateRangePreset, GlobalFilterOption, GlobalFilterState, Topic } from "@/types/analytics";

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getSunday(monday: Date): Date {
  const d = new Date(monday);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getWeekRange(weeksAgo: number): { startDate: string; endDate: string } {
  const now = new Date();
  const thisMonday = getMonday(now);
  const targetMonday = new Date(thisMonday);
  targetMonday.setDate(targetMonday.getDate() - weeksAgo * 7);
  const targetSunday = getSunday(targetMonday);
  return { startDate: formatDate(targetMonday), endDate: formatDate(targetSunday) };
}

function getMultiWeekRange(weeks: number): { startDate: string; endDate: string } {
  const end = getWeekRange(1); // last week
  const start = getWeekRange(weeks); // N weeks ago
  return { startDate: start.startDate, endDate: end.endDate };
}

function getDefaultDateRange(): GlobalFilterState["dateRange"] {
  const range = getWeekRange(1); // 上周
  return {
    preset: "lastWeek" as DateRangePreset,
    ...range,
  };
}

export const defaultGlobalFilters: GlobalFilterState = {
  dateRange: getDefaultDateRange(),
  comparison: { preset: "prevPeriod", startDate: "", endDate: "" },
  platforms: [],
  topics: [],
  intents: [],
  tags: [],
  regions: [],
};

/** 对比时段计算方式选项（对齐 Profound Prev. Period） */
export const comparisonPresetOptions: { value: ComparisonPreset; label: string }[] = [
  { label: "上一周期", value: "prevPeriod" },
  { label: "上一周期（上个月）", value: "prevPeriodLastMonth" },
  { label: "自定义", value: "custom" },
];

/** 由所选日期范围推算对比时段的实际起止（用于展示与统计） */
export function resolveComparisonRange(
  dateRange: GlobalFilterState["dateRange"],
  comparison: GlobalFilterState["comparison"]
): { startDate: string; endDate: string } {
  if (comparison.preset === "custom") {
    return { startDate: comparison.startDate, endDate: comparison.endDate };
  }
  const start = new Date(`${dateRange.startDate}T00:00:00`);
  const end = new Date(`${dateRange.endDate || dateRange.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { startDate: "", endDate: "" };
  }

  if (comparison.preset === "prevPeriodLastMonth") {
    const s = new Date(start);
    const e = new Date(end);
    s.setMonth(s.getMonth() - 1);
    e.setMonth(e.getMonth() - 1);
    return { startDate: formatDate(s), endDate: formatDate(e) };
  }

  // prevPeriod：紧邻之前、等长窗口
  const lengthDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (lengthDays - 1));
  return { startDate: formatDate(prevStart), endDate: formatDate(prevEnd) };
}

export const dateRangeOptions: GlobalFilterOption[] = [
  { label: "上周", value: "lastWeek" },
  { label: "近 4 周", value: "last4Weeks" },
  { label: "近 12 周", value: "last12Weeks" },
  { label: "自定义", value: "custom" },
];

export function resolveDateRange(preset: DateRangePreset): { startDate: string; endDate: string } {
  switch (preset) {
    case "lastWeek":
      return getWeekRange(1);
    case "last4Weeks":
      return getMultiWeekRange(4);
    case "last12Weeks":
      return getMultiWeekRange(12);
    case "custom":
      return getWeekRange(1);
  }
}

export const platformFilterOptions: GlobalFilterOption[] = [
  { label: "ChatGPT", value: "ChatGPT" },
  { label: "AIO", value: "AIO" },
  { label: "AI Mode", value: "AI Mode" },
  { label: "Gemini", value: "Gemini" },
];

export const mockTopics: Topic[] = [
  { id: "topic-1", name: "AI 图像生成工具", type: "非品牌", status: "启用", promptCount: 8 },
  { id: "topic-2", name: "品牌对比与替代", type: "品牌", status: "启用", promptCount: 5 },
  { id: "topic-3", name: "创意工作流效率", type: "非品牌", status: "启用", promptCount: 6 },
  { id: "topic-4", name: "Midjourney 功能评价", type: "品牌", status: "启用", promptCount: 4 },
  { id: "topic-5", name: "AI 视频生成", type: "非品牌", status: "停用", promptCount: 3 },
];

export const topicFilterOptions: GlobalFilterOption[] = mockTopics.map((t) => ({
  label: t.status === "停用" ? `${t.name}（已停用）` : t.name,
  value: t.id,
}));

/** 诊断意图选项（独立业务字段，PRD 3.2） */
export const intentFilterOptions: GlobalFilterOption[] = [
  { label: "发现型", value: "discovery" },
  { label: "竞品型", value: "competitor" },
  { label: "评价型", value: "evaluation" },
  { label: "验证型", value: "verification" },
  { label: "品类认知", value: "category-awareness" },
  { label: "能力验证", value: "capability-check" },
];

/** Tags 选项：项目级、运营级可扩展分类（PRD 3.3） */
export const tagFilterOptions: GlobalFilterOption[] = [
  { label: "核心问题", value: "core-question" },
  { label: "普通问题", value: "normal-question" },
  { label: "新品专项", value: "new-product" },
  { label: "价格", value: "price" },
  { label: "产品质量", value: "product-quality" },
  { label: "售前", value: "presale" },
  { label: "售后", value: "aftersale" },
];

/** 地区筛选选项 */
export const regionFilterOptions: GlobalFilterOption[] = [
  { label: "美国", value: "US" },
  { label: "英国", value: "UK" },
  { label: "加拿大", value: "CA" },
  { label: "澳大利亚", value: "AU" },
  { label: "德国", value: "DE" },
  { label: "法国", value: "FR" },
  { label: "日本", value: "JP" },
  { label: "新加坡", value: "SG" },
  { label: "全球", value: "global" },
];
