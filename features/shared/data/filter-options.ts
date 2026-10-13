import { NO_PERSONA_VALUE, personas } from "@/features/shared/data/personas";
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
  // 按本地日期格式化；toISOString 会转成 UTC，东八区零点会落到前一天
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 原型数据的最新采集日。「近 N 天」以它为终点，而不是系统今天，
 * 否则默认筛选落在没有数据的日期上，图表和回答记录对不上。
 */
export const DATA_LATEST_DATE = "2026-09-14";

function getDaysAgoRange(days: number): { startDate: string; endDate: string } {
  const now = new Date(`${DATA_LATEST_DATE}T00:00:00`);
  const end = new Date(now);
  const start = new Date(now);
  start.setDate(start.getDate() - days + 1);
  return { startDate: formatDate(start), endDate: formatDate(end) };
}

function getDefaultDateRange(): GlobalFilterState["dateRange"] {
  const range = getDaysAgoRange(7); // 近 7 天
  return {
    preset: "last7Days" as DateRangePreset,
    ...range,
  };
}

export const defaultGlobalFilters: GlobalFilterState = {
  dateRange: getDefaultDateRange(),
  comparison: { preset: "prevPeriod", startDate: "", endDate: "" },
  platforms: [],
  topics: [],
  tags: [],
  regions: [],
  personas: [],
};

/** 对比时段计算方式选项（对齐 Profound Prev. Period） */
export const comparisonPresetOptions: { value: ComparisonPreset; label: string }[] = [
  { label: "上一周期", value: "prevPeriod" },
  { label: "上月同期", value: "prevPeriodLastMonth" },
  { label: "自定义范围", value: "custom" },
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
  { label: "近 7 天", value: "last7Days" },
  { label: "近 30 天", value: "last30Days" },
  { label: "近 60 天", value: "last60Days" },
  { label: "近 90 天", value: "last90Days" },
  { label: "近 180 天", value: "last180Days" },
  { label: "近 365 天", value: "last365Days" },
  { label: "自定义", value: "custom" },
];

export function resolveDateRange(preset: DateRangePreset): { startDate: string; endDate: string } {
  switch (preset) {
    case "last7Days":
      return getDaysAgoRange(7);
    case "last30Days":
      return getDaysAgoRange(30);
    case "last60Days":
      return getDaysAgoRange(60);
    case "last90Days":
      return getDaysAgoRange(90);
    case "last180Days":
      return getDaysAgoRange(180);
    case "last365Days":
      return getDaysAgoRange(365);
    case "custom":
      return getDaysAgoRange(7);
  }
}

export const platformFilterOptions: GlobalFilterOption[] = [
  { label: "ChatGPT", value: "ChatGPT" },
  { label: "AIO", value: "AIO" },
  { label: "AI Mode", value: "AI Mode" },
  { label: "Gemini", value: "Gemini" },
  { label: "Perplexity", value: "Perplexity" },
];

export const mockTopics: Topic[] = [
  { id: "topic-1", name: "台式净饮机", type: "非品牌", status: "启用", promptCount: 25 },
  { id: "topic-2", name: "小户型净饮机", type: "非品牌", status: "启用", promptCount: 25 },
];

export const topicFilterOptions: GlobalFilterOption[] = mockTopics.map((t) => ({
  label: t.status === "停用" ? `${t.name}（已停用）` : t.name,
  value: t.id,
}));

/** Tags 选项：项目级、运营级可扩展分类（PRD 3.3），诊断意图并入标签 */
export const tagFilterOptions: GlobalFilterOption[] = [
  { label: "发现型", value: "discovery" },
  { label: "竞品型", value: "competitor" },
  { label: "评价型", value: "evaluation" },
  { label: "验证型", value: "verification" },
  { label: "品类认知", value: "category-awareness" },
  { label: "能力验证", value: "capability-check" },
  { label: "核心问题", value: "core-question" },
  { label: "普通问题", value: "normal-question" },
  { label: "新品专项", value: "new-product" },
  { label: "价格", value: "price" },
  { label: "产品质量", value: "product-quality" },
  { label: "售前", value: "presale" },
  { label: "售后", value: "aftersale" },
];

/** 用户画像筛选选项：第一项为「无画像」（没有挂画像的监测问题） */
export const personaFilterOptions: GlobalFilterOption[] = [
  { label: "无画像", value: NO_PERSONA_VALUE },
  ...personas.map((p) => ({ label: p.name, value: p.id })),
];

/** 地区筛选选项 */
export const regionFilterOptions: GlobalFilterOption[] = [
  { label: "马来西亚", value: "MY" },
  { label: "新加坡", value: "SG" },
];
