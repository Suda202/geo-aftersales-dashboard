"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  Download,
  HelpCircle,
  MoreHorizontal,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Button, Card } from "@/ui";
import {
  averagePositionTrend,
  averagePositionTrendMulti,
  rankingRows,
  sentimentRows,
  sentimentTrend,
  shareRows,
  shareTrend,
  shareTrendMulti,
  visibilityMatrixPlatforms,
  visibilityMatrixTopics,
  visibilityRows,
  visibilityTrend,
  visibilityTrendMulti,
} from "@/features/overview/data/overview.mock";
import { BaseEChart, HorizontalBarChart, MultiLineTrendChart } from "@/features/shared/components/charts";
import { DimensionMatrix } from "@/features/overview/components/DimensionMatrix";
import { DeltaText, mockDelta } from "@/features/shared/components/DeltaText";
import type { MultiTrendPoint } from "@/features/shared/components/charts";
import type { BrandMetric, GlobalFilterState } from "@/types/analytics";
import type { NavId } from "@/types";
import { cn } from "@/lib/utils";
import { personas } from "@/features/shared/data/personas";

type PageProps = {
  filters: GlobalFilterState;
  activeTab?: OverviewTab;
  onTabChange?: (tab: OverviewTab) => void;
  navigate?: (page: NavId) => void;
  notify?: (message: string) => void;
};

export type OverviewTab = "visibility" | "citation" | "sentiment";

type CompareDimension = "overall" | "topic" | "platform" | "region" | "persona" | "competitor";
type DimensionKey = "topic" | "platform" | "region" | "persona";

const compareDimensionOptions: { value: CompareDimension; label: string }[] = [
  { value: "overall", label: "总体" },
  { value: "topic", label: "主题" },
  { value: "platform", label: "平台" },
  { value: "region", label: "地区" },
  { value: "persona", label: "用户画像" },
  { value: "competitor", label: "竞品" },
];

type ChartLegendItem = {
  label: string;
  color: string;
  active?: boolean;
};

type CitationKind =
  | "自有网站"
  | "竞品网站"
  | "企业网站"
  | "社交平台"
  | "媒体网站"
  | "新闻稿平台"
  | "机构网站"
  | "其他";

type CitationDomainRow = {
  rank: number;
  domain: string;
  kind: CitationKind;
  share: number;
  rate: number;
  owned?: boolean;
  color: string;
  subdomains?: { host: string; share: number; rate: number }[];
};

type CitationPageRow = {
  rank: number;
  page: string;
  kind: CitationKind;
  mentioned: "未提及" | "已提及" | "未检查";
  firstCitation: string;
  share: number;
  rate: number;
  owned?: boolean;
  color: string;
};

type WatchedPage = {
  url: string;
  firstCitation: string | null;
  citationCount: number;
  lastChecked: string;
};

type CitationDecayRow = {
  source: string;
  type: "domain" | "page";
  sparkline: number[];
  firstCited: string;
  riseDays: number;
  peakShare: number;
  peakDate: string;
  halfLifeDays: number;
  lastCited: string;
};

// ── Tabs ──

const overviewTabs: { id: OverviewTab; label: string }[] = [
  { id: "visibility", label: "可见度" },
  { id: "citation", label: "引用" },
  { id: "sentiment", label: "情感" },
];

// ── 品牌 / 平台 / 主题 ──

const brandColors: Record<string, string> = {
  Coway: "#2769d8",
  Bewinch: "#4bb62f",
  Novita: "#d9822b",
  Sterra: "#884fe6",
  Other: "#8A8F8D",
};

const platformColors: Record<string, string> = {
  ChatGPT: "#10A37F",
  AIO: "#4285F4",
  "AI Mode": "#9AA0A6",
  Gemini: "#8E75FF",
  Perplexity: "#10B981",
};

const topicColors: Record<string, string> = {
  "台式净饮机": "#3366FF",
  "小户型净饮机": "#22C55E",
};

const NO_PERSONA_LABEL = "无画像";

const regionColors: Record<string, string> = {
  马来西亚: "#3366FF",
  新加坡: "#F59E0B",
};

const personaPalette = ["#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#0EA5E9"];
const personaColors: Record<string, string> = {
  [NO_PERSONA_LABEL]: "#94A3B8",
  ...Object.fromEntries(personas.map((p, i) => [p.name, personaPalette[i % personaPalette.length]])),
};

/** 趋势图与右侧排名共用的「对比维度」成员；用户画像尚无数据打标，只有「无画像」有值 */
const DIMENSIONS: Record<DimensionKey, { suffix: string; label: string; items: string[]; colors: Record<string, string> }> = {
  topic: { suffix: "Topic", label: "主题", items: visibilityMatrixTopics, colors: topicColors },
  platform: { suffix: "Platform", label: "平台", items: visibilityMatrixPlatforms, colors: platformColors },
  region: { suffix: "Region", label: "地区", items: ["马来西亚", "新加坡"], colors: regionColors },
  persona: { suffix: "Persona", label: "用户画像", items: [NO_PERSONA_LABEL, ...personas.map((p) => p.name)], colors: personaColors },
};

const competitorBrands = ["Coway", "Novita", "Sterra"];

// ── 引用 mock 数据 ──

const citationShareTrend = [
  { date: "09/08", Bewinch: 5.4, Coway: 8.8, Novita: 3.8, Sterra: 4.9 },
  { date: "09/09", Bewinch: 6.3, Coway: 9.4, Novita: 3.1, Sterra: 4.2 },
  { date: "09/10", Bewinch: 5.8, Coway: 8.2, Novita: 4.4, Sterra: 5.3 },
  { date: "09/11", Bewinch: 7.1, Coway: 9.8, Novita: 3.6, Sterra: 4.5 },
  { date: "09/12", Bewinch: 6.4, Coway: 8.7, Novita: 4.8, Sterra: 5.7 },
  { date: "09/13", Bewinch: 7.4, Coway: 10.1, Novita: 4.1, Sterra: 5.0 },
  { date: "09/14", Bewinch: 6.8, Coway: 9.2, Novita: 4.2, Sterra: 5.4 },
];

const citationRateTrend = [
  { date: "09/08", Bewinch: 27, Coway: 42, Novita: 20, Sterra: 24 },
  { date: "09/09", Bewinch: 34, Coway: 48, Novita: 18, Sterra: 22 },
  { date: "09/10", Bewinch: 29, Coway: 39, Novita: 25, Sterra: 27 },
  { date: "09/11", Bewinch: 41, Coway: 53, Novita: 22, Sterra: 26 },
  { date: "09/12", Bewinch: 36, Coway: 46, Novita: 28, Sterra: 31 },
  { date: "09/13", Bewinch: 44, Coway: 56, Novita: 24, Sterra: 29 },
  { date: "09/14", Bewinch: 38, Coway: 50, Novita: 26, Sterra: 32 },
];

const citationDomainRows: CitationDomainRow[] = [
  {
    rank: 1, domain: "forbes.com", kind: "媒体网站", share: 8.6, rate: 63, color: "#2769d8",
    subdomains: [{ host: "www.forbes.com", share: 8.6, rate: 63 }],
  },
  {
    rank: 2, domain: "bewinch.com", kind: "自有网站", share: 6.8, rate: 50, owned: true, color: "#4bb62f",
    subdomains: [{ host: "www.bewinch.com", share: 6.0, rate: 44 }, { host: "bewinch.com", share: 0.8, rate: 6 }],
  },
  { rank: 3, domain: "vritimes.com", kind: "媒体网站", share: 3.8, rate: 28, color: "#111827" },
  { rank: 4, domain: "waterpurifier.sg", kind: "媒体网站", share: 3.1, rate: 23, color: "#0F8F8F" },
  { rank: 5, domain: "voiceofasean.com", kind: "媒体网站", share: 2.9, rate: 21, color: "#2769d8" },
  { rank: 6, domain: "sterra.sg", kind: "竞品网站", share: 2.5, rate: 18, color: "#884fe6" },
  { rank: 7, domain: "velta.my", kind: "企业网站", share: 2.3, rate: 17, color: "#0F8F8F" },
  { rank: 8, domain: "velta.sg", kind: "企业网站", share: 2.2, rate: 16, color: "#0F8F8F" },
  { rank: 9, domain: "coway.com.my", kind: "竞品网站", share: 2.0, rate: 15, color: "#2769d8" },
  { rank: 10, domain: "waterfilterguru.com", kind: "媒体网站", share: 2.0, rate: 15, color: "#1D4ED8" },
  { rank: 11, domain: "youtube.com", kind: "社交平台", share: 2.0, rate: 15, color: "#FF0033" },
  { rank: 12, domain: "novita.com.sg", kind: "竞品网站", share: 1.6, rate: 12, color: "#d9822b" },
];

const citationPageRows: CitationPageRow[] = [
  { rank: 1, page: "youtube.com/watch（6 Best Countertop RO Systems 2026）", kind: "社交平台", mentioned: "已提及", firstCitation: "2026-09-08", share: 6.9, rate: 15, color: "#FF0033" },
  { rank: 2, page: "forbes.com/.../best-countertop-water-filters", kind: "媒体网站", mentioned: "未提及", firstCitation: "2026-09-08", share: 5.5, rate: 12, color: "#2769d8" },
  { rank: 3, page: "velta.my/product/hydrofirst", kind: "企业网站", mentioned: "未提及", firstCitation: "2026-09-09", share: 5.0, rate: 11, color: "#0F8F8F" },
  { rank: 4, page: "misslobang.com/article/best-water-purifiers-singapore-2026", kind: "媒体网站", mentioned: "未提及", firstCitation: "2026-09-09", share: 4.6, rate: 10, color: "#2769d8" },
  { rank: 5, page: "bewinch.com/.../installation-free-countertop-water-purifier", kind: "自有网站", mentioned: "已提及", firstCitation: "2026-09-10", share: 4.1, rate: 9, owned: true, color: "#4bb62f" },
  { rank: 6, page: "waterpurifier.sg/compare/sterra-vs-novita", kind: "媒体网站", mentioned: "已提及", firstCitation: "2026-09-10", share: 2.3, rate: 5, color: "#0F8F8F" },
  { rank: 7, page: "velta.sg/products/hydroform", kind: "企业网站", mentioned: "未提及", firstCitation: "2026-09-11", share: 2.8, rate: 6, color: "#0F8F8F" },
  { rank: 8, page: "voiceofasean.com/.../bewinchs-three-flagship-models", kind: "媒体网站", mentioned: "已提及", firstCitation: "2026-09-12", share: 2.3, rate: 5, color: "#2769d8" },
  { rank: 9, page: "coway.com.my/water-purifier", kind: "竞品网站", mentioned: "未提及", firstCitation: "2026-09-12", share: 2.0, rate: 5, color: "#2769d8" },
  { rank: 10, page: "novita.com.sg/water-purifiers", kind: "竞品网站", mentioned: "未提及", firstCitation: "2026-09-13", share: 1.6, rate: 4, color: "#d9822b" },
];

// ── 引用分类统计 mock ──

const citationCategoryStats = [
  { label: "媒体网站", value: 38, color: "#3B82F6" },
  { label: "企业网站", value: 25, color: "#F59E0B" },
  { label: "社交平台", value: 18, color: "#8B5CF6" },
  { label: "自有网站", value: 7, color: "#10B981" },
  { label: "竞品网站", value: 5, color: "#EF4444" },
  { label: "其他", value: 7, color: "#6B7280" },
];

function CitationCategoryBlock() {
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="引用分类"
        tooltip="按网站属性将所有被引用来源归入标准类别，展示各分类在全部引用中的结构占比。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
        <HorizontalBarChart data={citationCategoryStats} height={260} unit="%" />
      </Card>
    </section>
  );
}

const watchedPagesSeed: WatchedPage[] = [
  { url: "bewinch.com/en-au/blogs/news/how-to-choose-an-installation-free-countertop-water-purifier", firstCitation: "2026-09-10", citationCount: 9, lastChecked: "今天" },
  { url: "bewinch.com/products/bewinch-g3", firstCitation: null, citationCount: 0, lastChecked: "今天" },
  { url: "bewinch.com/blogs/news/ro-water-purifier-for-small-homes", firstCitation: "2026-09-12", citationCount: 5, lastChecked: "今天" },
  { url: "bewinch.com/pages/filter-replacement", firstCitation: null, citationCount: 0, lastChecked: "—" },
];

const citationDecayRows: CitationDecayRow[] = [
  { source: "bewinch.com", type: "domain", sparkline: [0, 1, 3, 2, 6, 8, 5, 9, 7, 6, 8, 7], firstCited: "2026-08-21", riseDays: 8, peakShare: 9.0, peakDate: "2026-08-29", halfLifeDays: 18, lastCited: "2026-09-14" },
  { source: "forbes.com", type: "domain", sparkline: [0, 2, 4, 3, 7, 10, 8, 6, 9, 5, 4, 3], firstCited: "2026-08-18", riseDays: 5, peakShare: 10.2, peakDate: "2026-08-23", halfLifeDays: 13, lastCited: "2026-09-14" },
  { source: "waterpurifier.sg", type: "domain", sparkline: [0, 1, 5, 3, 7, 6, 9, 5, 4, 3, 2, 1], firstCited: "2026-08-25", riseDays: 4, peakShare: 6.1, peakDate: "2026-08-29", halfLifeDays: 10, lastCited: "2026-09-13" },
  { source: "bewinch.com/.../installation-free-countertop-water-purifier", type: "page", sparkline: [0, 0, 2, 1, 5, 8, 6, 9, 7, 5, 6, 4], firstCited: "2026-08-28", riseDays: 10, peakShare: 5.3, peakDate: "2026-09-07", halfLifeDays: 22, lastCited: "2026-09-14" },
  { source: "youtube.com/watch", type: "page", sparkline: [0, 2, 5, 4, 8, 10, 7, 5, 3, 4, 2, 1], firstCited: "2026-08-30", riseDays: 3, peakShare: 7.4, peakDate: "2026-09-02", halfLifeDays: 8, lastCited: "2026-09-11" },
];

/** 域名的引用标签（演示）：运营自定义，用来给来源归类跟踪 */
const citationDomainTags: Record<string, string[]> = {
  "bewinch.com": ["官网"],
  "forbes.com": ["选购指南"],
  "waterpurifier.sg": ["对比评测"],
  "youtube.com": ["视频评测"],
};

// ── 工具函数 ──

function brandInitial(name: string) {
  return name.slice(0, 1).toUpperCase();
}

function toggleLabel(labels: string[], label: string) {
  return labels.includes(label) ? labels.filter((item) => item !== label) : [...labels, label];
}

/**
 * 按主题 / 按平台对比时的趋势线（演示模拟）：每条线围绕右侧排名里该项的数值小幅波动，
 * 不再共用一条基线，避免几条线被压成同一个值叠在一起。没有数据的项不画线。
 */
const TREND_BASES: Record<string, Record<string, number>> = {
  mentionTopic: { 小户型净饮机: 20, 台式净饮机: 18 },
  mentionPlatform: { ChatGPT: 17.6, AIO: 50, Gemini: 0, Perplexity: 0 },
  shareTopic: { 小户型净饮机: 12.4, 台式净饮机: 9.8 },
  sharePlatform: { ChatGPT: 8.1, AIO: 14.4, Gemini: 5.7, Perplexity: 0.6 },
  positionTopic: { 台式净饮机: 1.1, 小户型净饮机: 1.3 },
  positionPlatform: { ChatGPT: 1.2, AIO: 1.1 },
  citationShareTopic: { 小户型净饮机: 7.4, 台式净饮机: 6.1 },
  citationSharePlatform: { ChatGPT: 8.1, AIO: 14.4, Gemini: 5.7, Perplexity: 0.6 },
  citationRateTopic: { 小户型净饮机: 42, 台式净饮机: 35 },
  citationRatePlatform: { ChatGPT: 38, AIO: 50, Gemini: 26, Perplexity: 6 },
  // 地区取自售前报告 MY / SG 切片的相对高低（提及率 8.5% / 16.4%、声量份额 1.8% / 3.4%…），按本页数值量级折算
  mentionRegion: { 马来西亚: 10.8, 新加坡: 20.9 },
  shareRegion: { 马来西亚: 7.7, 新加坡: 14.5 },
  positionRegion: { 马来西亚: 1.4, 新加坡: 1.1 },
  citationShareRegion: { 马来西亚: 5.6, 新加坡: 7.7 },
  citationRateRegion: { 马来西亚: 34, 新加坡: 43 },
  // 用户画像：现有采集没有给回答打画像标签，全部算「无画像」，其余画像没有数据不画线
  mentionPersona: { [NO_PERSONA_LABEL]: 19 },
  sharePersona: { [NO_PERSONA_LABEL]: 11.1 },
  positionPersona: { [NO_PERSONA_LABEL]: 1.2 },
  citationSharePersona: { [NO_PERSONA_LABEL]: 6.8 },
  citationRatePersona: { [NO_PERSONA_LABEL]: 38 },
};

function isDimension(v: CompareDimension): v is DimensionKey {
  return v !== "overall" && v !== "competitor";
}

function dimensionLabels(dim: DimensionKey): string[] {
  return DIMENSIONS[dim].items;
}

function dimensionChart(dim: DimensionKey, prefix: string, base: { date: string }[]) {
  const meta = DIMENSIONS[dim];
  const basesKey = `${prefix}${meta.suffix}`;
  return {
    data: base.map((d, i) => {
      const point: MultiTrendPoint = { date: d.date };
      meta.items.forEach((item, k) => setTrendPoint(point, item, basesKey, i, k));
      return point;
    }),
    series: meta.items.map((item) => ({ key: item, label: item, color: meta.colors[item] ?? "#3366FF", area: false })),
    legendLabels: meta.items,
  };
}

const RANK_FORMAT = {
  pct1: (v: number) => `${v.toFixed(1)}%`,
  pct0: (v: number) => `${v.toFixed(0)}%`,
  num1: (v: number) => v.toFixed(1),
};

/** 右侧排名：数值与趋势线基线同源；没有数据的项显示「—」排在最后 */
function dimensionRank(
  dim: DimensionKey,
  prefix: string,
  format: keyof typeof RANK_FORMAT,
  ascending = false,
): { label: string; rows: GenericRankItem[] } {
  const meta = DIMENSIONS[dim];
  const bases = TREND_BASES[`${prefix}${meta.suffix}`];
  const missing = ascending ? 99 : -1;
  const rows: GenericRankItem[] = meta.items
    .map((name) => {
      const v = bases[name];
      return {
        name,
        value: v === undefined ? "—" : RANK_FORMAT[format](v),
        numericValue: v ?? missing,
        color: meta.colors[name],
      };
    })
    .sort((a, b) => (ascending ? a.numericValue - b.numericValue : b.numericValue - a.numericValue));
  return { label: meta.label, rows };
}

function setTrendPoint(point: MultiTrendPoint, key: string, basesKey: string, i: number, k: number) {
  const base = TREND_BASES[basesKey][key];
  if (base === undefined) return;
  point[key] = base === 0 ? 0 : Number((base + Math.sin(i * 0.9 + k * 1.7) * base * 0.08).toFixed(2));
}

/** 按竞品对比时的引用排名（演示）：Bewinch 取大数字，其余品牌按趋势里与 Bewinch 的比例折算 */
const citationBrandShare: Record<string, number> = { Coway: 10.9, Bewinch: 7.7, Sterra: 6.0, Novita: 4.8 };
const citationBrandRate: Record<string, number> = { Coway: 48, Bewinch: 35, Sterra: 27, Novita: 23 };

function brandRankRows(values: Record<string, number>, decimals = 1): GenericRankItem[] {
  return Object.entries(values)
    .sort((a, b) => b[1] - a[1])
    .map(([name, v]) => ({
      name,
      value: `${v.toFixed(decimals)}%`,
      numericValue: v,
      color: brandColors[name] ?? "hsl(var(--muted-foreground))",
      isSelected: name === "Bewinch",
    }));
}

/** 引用排名卡片的大数字：自有域名在热门引用域名里的实际名次 */
function ownedDomainRank(pick: (row: (typeof citationDomainRows)[number]) => number) {
  const sorted = [...citationDomainRows].sort((a, b) => pick(b) - pick(a));
  const index = sorted.findIndex((row) => row.owned);
  return index >= 0 ? `#${index + 1}` : "—";
}

function filterTrendByDate<T extends { date: string }>(items: T[], dateRange: GlobalFilterState["dateRange"]) {
  if (!dateRange.startDate || !dateRange.endDate) return items;
  // 趋势数据的日期是「MM/DD」，按结束日的年份补全（晚于结束日则算上一年）后逐条比对，单日只留一个点
  const endYear = Number(dateRange.endDate.slice(0, 4));
  return items.filter((item) => {
    const monthDay = item.date.replace("/", "-");
    let iso = `${endYear}-${monthDay}`;
    if (iso > dateRange.endDate) iso = `${endYear - 1}-${monthDay}`;
    return iso >= dateRange.startDate && iso <= dateRange.endDate;
  });
}

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ── 通用组件 ──

function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <HelpCircle
        className="cursor-help text-muted-foreground/60 transition-colors hover:text-muted-foreground"
        size={13}
      />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden w-max max-w-xs -translate-x-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] font-normal leading-4 text-popover-foreground shadow-lg group-hover:block">
        {text}
      </span>
    </span>
  );
}

function SectionIntro({
  title,
  tooltip,
  description,
  right,
}: {
  title: string;
  tooltip?: string;
  description?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-1.5">
          <h2 className="m-0 text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>
          {tooltip ? <InfoTooltip text={tooltip} /> : null}
        </div>
        {description ? <p className="m-0 mt-1 text-xs leading-5 text-muted-foreground">{description}</p> : null}
      </div>
      {right}
    </div>
  );
}

function CompareDimensionSelect({ value, onChange }: { value: CompareDimension; onChange: (v: CompareDimension) => void }) {
  return (
    <label className="relative inline-flex items-center">
      <select
        className="h-8 appearance-none rounded-md border border-border bg-card pl-3 pr-7 text-xs font-medium outline-none transition-colors hover:border-primary/50 focus:border-primary/60"
        onChange={(e) => onChange(e.target.value as CompareDimension)}
        value={value}
      >
        {compareDimensionOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            按{opt.label}对比
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 text-muted-foreground" size={12} />
    </label>
  );
}

function ChartPanel({
  title,
  value,
  delta,
  deltaUnit = "%",
  deltaLowerIsBetter = false,
  children,
  legend,
  onLegendToggle,
  right,
}: {
  title: string;
  value: string;
  /** 较上一周期的变化 */
  delta?: number;
  deltaUnit?: string;
  deltaLowerIsBetter?: boolean;
  children: React.ReactNode;
  legend: readonly ChartLegendItem[];
  onLegendToggle?: (label: string) => void;
  height?: number;
  right?: React.ReactNode;
}) {
  return (
    <Card className="flex min-h-[320px] flex-col rounded-lg border border-border/70 bg-card p-0 shadow-none">
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="m-0 text-xs font-medium text-muted-foreground">{title}</p>
            {right}
          </div>
          <p className="m-0 mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {value}
            {delta !== undefined ? (
              <span className="ml-2 text-sm">
                <DeltaText delta={delta} lowerIsBetter={deltaLowerIsBetter} unit={deltaUnit} />
              </span>
            ) : null}
          </p>
        </div>
      </div>
      <div className="flex-1 px-4 pb-3 pt-2">{children}</div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-border/50 px-5 py-3.5">
        {legend.map((item) => {
          const active = item.active ?? true;
          const interactive = Boolean(onLegendToggle);
          return (
            <button
              aria-pressed={interactive ? active : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] transition-colors",
                active ? "text-muted-foreground" : "text-muted-foreground/45",
                interactive ? "cursor-pointer hover:text-foreground" : "cursor-default"
              )}
              disabled={!interactive}
              key={item.label}
              onClick={() => onLegendToggle?.(item.label)}
              type="button"
            >
              <span
                className={cn("h-2 w-2 rounded-[2px] transition-opacity", active ? "opacity-100" : "opacity-30")}
                style={{ background: item.color }}
              />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

type GenericRankItem = {
  name: string;
  value: string;
  numericValue: number;
  color: string;
  owned?: boolean;
  isSelected?: boolean;
};

type RankingTableProps = {
  title: string;
  value: string;
  valueLabel: string;
  /** 环比：metric 用于生成演示值；已选品牌 / 自有域名那一行用 headlineDelta，和大数字保持一致 */
  deltaMetric: string;
  deltaUnit?: string;
  headlineDelta?: number;
  dimensionLabel?: string;
  rows: GenericRankItem[];
  onExpand?: () => void;
};

function RankingTable({
  title,
  value,
  valueLabel,
  dimensionLabel = "品牌",
  rows,
  onExpand,
  deltaMetric,
  deltaUnit = "%",
  headlineDelta,
}: RankingTableProps) {
  return (
    <Card className="flex min-h-[320px] flex-col rounded-lg border border-border/70 bg-card p-0 shadow-none">
      <div className="px-5 pt-4">
        <p className="m-0 text-xs font-medium text-muted-foreground">{title}</p>
        <p className="m-0 mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      </div>
      <div className="mt-4 grid grid-cols-[36px_minmax(0,1fr)_80px_64px] border-b border-border/60 px-5 pb-2 text-[11px] font-medium text-muted-foreground">
        <span>序号</span>
        <span>{dimensionLabel}</span>
        <span className="text-right">{valueLabel}</span>
        <span className="text-right">环比</span>
      </div>
      <div className="flex-1 px-5">
        {rows.slice(0, 5).map((row, index) => {
          return (
            <div
              className="grid grid-cols-[36px_minmax(0,1fr)_80px_64px] items-center border-b border-border/50 py-2.5 text-xs last:border-b-0"
              key={row.name}
            >
              <span className="text-muted-foreground">{index + 1}.</span>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="grid h-4 w-4 shrink-0 place-items-center rounded-[4px] text-[9px] font-semibold text-white"
                  style={{ background: row.color }}
                >
                  {brandInitial(row.name)}
                </span>
                <span className="truncate font-medium">{row.name}</span>
                {row.owned ? <OwnedBadge /> : null}
                {row.isSelected ? (
                  <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    已选
                  </span>
                ) : null}
              </span>
              <span className="text-right font-semibold tabular-nums">{row.value}</span>
              <span className="text-right">
                <DeltaText
                  delta={
                    (row.isSelected || row.owned) && headlineDelta !== undefined
                      ? headlineDelta
                      : mockDelta(row.name, deltaMetric, row.numericValue, deltaUnit)
                  }
                  lowerIsBetter={deltaMetric === "position"}
                  unit={deltaUnit}
                />
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex justify-end px-5 py-3">
        <Button
          className="h-7 gap-1 rounded-md px-2.5 text-[11px]"
          onClick={onExpand}
          size="sm"
          type="button"
          variant="ghost"
        >
          展开
          <MoreHorizontal size={13} />
        </Button>
      </div>
    </Card>
  );
}

function AnalysisBlock({
  title,
  tooltip,
  description,
  right,
  children,
}: {
  title: string;
  tooltip?: string;
  description?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <SectionIntro description={description} right={right} title={title} tooltip={tooltip} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.06fr)_minmax(360px,0.94fr)]">{children}</div>
    </section>
  );
}

// ── 通用表格弹窗（10条/页） ──

type PagedModalColumn<T> = {
  key: string;
  label: string;
  align?: "left" | "right";
  width?: string;
  render: (row: T, index: number) => React.ReactNode;
};

function PagedModal<T>({
  title,
  rows,
  columns,
  onClose,
  pageSize = 10,
  searchKey,
}: {
  title: string;
  rows: T[];
  columns: PagedModalColumn<T>[];
  onClose: () => void;
  pageSize?: number;
  searchKey?: (row: T) => string;
}) {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");

  const filteredRows = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (searchKey) {
        return searchKey(r).toLowerCase().includes(q);
      }
      return (r as any)?.name?.toLowerCase?.().includes(q) || (r as any)?.domain?.toLowerCase?.().includes(q) || (r as any)?.page?.toLowerCase?.().includes(q);
    });
  }, [rows, query, searchKey]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const current = filteredRows.slice(start, start + pageSize);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h3 className="m-0 text-sm font-semibold">{title}</h3>
          <div className="flex items-center gap-3">
            <SearchInput
              onChange={(val) => {
                setQuery(val);
                setPage(1);
              }}
              placeholder="搜索..."
              value={query}
            />
            <button
              aria-label="关闭"
              className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              onClick={onClose}
              type="button"
            >
              <X size={14} />
            </button>
          </div>
        </div>
        <div className="scrollbar-none flex-1 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border/60 text-left text-[11px] font-medium text-muted-foreground">
                {columns.map((col) => (
                  <th
                    className={cn("px-5 py-3", col.align === "right" ? "text-right" : "text-left")}
                    key={col.key}
                    style={col.width ? { width: col.width } : undefined}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {current.map((row, index) => (
                <tr className="border-b border-border/50 last:border-b-0" key={index}>
                  {columns.map((col) => (
                    <td className={cn("px-5 py-3", col.align === "right" ? "text-right" : "text-left")} key={col.key}>
                      {col.render(row, start + index)}
                    </td>
                  ))}
                </tr>
              ))}
              {current.length === 0 ? (
                <tr>
                  <td className="px-5 py-8 text-center text-xs text-muted-foreground" colSpan={columns.length}>
                    没有匹配的数据
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
          <span>
            显示 {filteredRows.length === 0 ? 0 : start + 1}-{Math.min(start + pageSize, filteredRows.length)} / 共 {filteredRows.length} 条
          </span>
          <div className="flex items-center gap-1">
            <Button
              className="h-7 px-2 text-[11px]"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              size="sm"
              type="button"
              variant="ghost"
            >
              上一页
            </Button>
            <span className="px-2 tabular-nums">
              {safePage} / {totalPages}
            </span>
            <Button
              className="h-7 px-2 text-[11px]"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              size="sm"
              type="button"
              variant="ghost"
            >
              下一页
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 搜索框 ──

function SearchInput({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative block w-full sm:w-56">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={13} />
      <input
        className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60"
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </label>
  );
}

// ── 通用徽标 ──

function KindBadge({ kind }: { kind: CitationKind }) {
  const tone: Record<CitationKind, string> = {
    自有网站: "bg-emerald-100 text-emerald-700",
    竞品网站: "bg-rose-100 text-rose-700",
    企业网站: "bg-orange-100 text-orange-700",
    社交平台: "bg-purple-100 text-purple-700",
    媒体网站: "bg-blue-100 text-blue-700",
    新闻稿平台: "bg-cyan-100 text-cyan-700",
    机构网站: "bg-amber-100 text-amber-700",
    其他: "bg-muted text-muted-foreground",
  };
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", tone[kind])}>{kind}</span>;
}

function OwnedBadge() {
  return (
    <span className="inline-flex rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
      自有
    </span>
  );
}

function DomainIcon({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="grid h-4 w-4 shrink-0 place-items-center rounded-[4px] text-[9px] font-semibold text-white"
      style={{ background: color }}
    >
      {label.slice(0, 1).toUpperCase()}
    </span>
  );
}

// ── 可见度 Tab ──

function VisibilityContent({ filters }: { filters: GlobalFilterState }) {
  const [mentionCompare, setMentionCompare] = useState<CompareDimension>("overall");
  const [shareCompare, setShareCompare] = useState<CompareDimension>("overall");
  const [positionCompare, setPositionCompare] = useState<CompareDimension>("overall");
  const [mentionActiveLegend, setMentionActiveLegend] = useState<string[]>(["当前周期"]);
  // 默认「按总体对比」，图例要和它匹配，否则一条线都不画
  const [shareActiveLegend, setShareActiveLegend] = useState<string[]>(["当前周期"]);
  const [positionActiveLegend, setPositionActiveLegend] = useState<string[]>(["当前周期"]);
  const [expandModal, setExpandModal] = useState<null | "mention" | "share" | "position">(null);

  const trendData = filterTrendByDate(visibilityTrend, filters.dateRange);
  const mentionTrendMultiData = filterTrendByDate(visibilityTrendMulti, filters.dateRange);
  const shareTrendData = filterTrendByDate(shareTrend, filters.dateRange);
  const shareTrendMultiData = filterTrendByDate(shareTrendMulti, filters.dateRange);
  const averageTrendData = filterTrendByDate(averagePositionTrend, filters.dateRange);
  const averageTrendMultiData = filterTrendByDate(averagePositionTrendMulti, filters.dateRange);

  // 提及率图表：根据 compare 切换
  const mentionChartConfig = useMemo(() => {
    if (mentionCompare === "overall") {
      return {
        data: trendData.map((d, i) => ({
          date: d.date,
          current: d.value,
          comparison: Math.max(0, d.value - 8 - i * 0.5),
        })),
        series: [
          { key: "current", label: "当前周期", color: "#3366FF", area: true },
          { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
        ],
        legendLabels: ["当前周期", "上一周期"],
      };
    }
    if (isDimension(mentionCompare)) return dimensionChart(mentionCompare, "mention", trendData);
    // competitor
    return {
      data: mentionTrendMultiData,
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Bewinch" })),
      legendLabels: competitorBrands,
    };
  }, [mentionCompare, trendData, mentionTrendMultiData]);

  // 声量份额图表
  const shareChartConfig = useMemo(() => {
    if (shareCompare === "overall") {
      return {
        data: shareTrendData.map((d, i) => ({
          date: d.date,
          current: d.value,
          comparison: Math.max(0, d.value - 1.2 - i * 0.1),
        })),
        series: [
          { key: "current", label: "当前周期", color: "#3366FF", area: true },
          { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
        ],
        legendLabels: ["当前周期", "上一周期"],
      };
    }
    if (isDimension(shareCompare)) return dimensionChart(shareCompare, "share", shareTrendData);
    // competitor
    return {
      data: shareTrendMultiData,
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Bewinch" })),
      legendLabels: competitorBrands,
    };
  }, [shareCompare, shareTrendData, shareTrendMultiData]);

  // 平均提及位置图表
  const positionChartConfig = useMemo(() => {
    if (positionCompare === "overall") {
      return {
        data: averageTrendData.map((d, i) => ({
          date: d.date,
          current: d.value,
          comparison: Number((d.value + 0.3 + i * 0.02).toFixed(2)),
        })),
        series: [
          { key: "current", label: "当前周期", color: "#3366FF", area: true },
          { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
        ],
        legendLabels: ["当前周期", "上一周期"],
      };
    }
    if (isDimension(positionCompare)) return dimensionChart(positionCompare, "position", averageTrendData);
    // competitor
    return {
      data: averageTrendMultiData,
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Bewinch" })),
      legendLabels: competitorBrands,
    };
  }, [positionCompare, averageTrendData, averageTrendMultiData]);

  // 切换 compare 时同步 legend
  function handleMentionCompareChange(v: CompareDimension) {
    setMentionCompare(v);
    if (v === "overall") setMentionActiveLegend(["当前周期", "上一周期"]);
    else if (isDimension(v)) setMentionActiveLegend(dimensionLabels(v));
    else setMentionActiveLegend(competitorBrands);
  }
  function handleShareCompareChange(v: CompareDimension) {
    setShareCompare(v);
    if (v === "overall") setShareActiveLegend(["当前周期", "上一周期"]);
    else if (isDimension(v)) setShareActiveLegend(dimensionLabels(v));
    else setShareActiveLegend(competitorBrands);
  }
  function handlePositionCompareChange(v: CompareDimension) {
    setPositionCompare(v);
    if (v === "overall") setPositionActiveLegend(["当前周期", "上一周期"]);
    else if (isDimension(v)) setPositionActiveLegend(dimensionLabels(v));
    else setPositionActiveLegend(competitorBrands);
  }

  const mentionLegend = mentionChartConfig.series.map((s) => ({
    color: s.color,
    label: s.label,
    active: mentionActiveLegend.includes(s.label),
  }));
  const shareLegend = shareChartConfig.series.map((s) => ({
    color: s.color,
    label: s.label,
    active: shareActiveLegend.includes(s.label),
  }));
  const positionLegend = positionChartConfig.series.map((s) => ({
    color: s.color,
    label: s.label,
    active: positionActiveLegend.includes(s.label),
  }));

  // 当前选中的品牌（用于排名"已选"标记）
  const selectedBrand = "Bewinch";

  // 排名卡片的大数字：取选中品牌在各指标品牌排名中的实际名次，不写死
  const brandRankLabel = (rows: BrandMetric[], pick: (r: BrandMetric) => number, ascending = false) => {
    const sorted = [...rows].sort((a, b) => (ascending ? pick(a) - pick(b) : pick(b) - pick(a)));
    const index = sorted.findIndex((r) => r.name === selectedBrand);
    return index >= 0 ? `#${index + 1}` : "—";
  };

  // 提及率排名数据根据 compare 维度动态生成
  const mentionRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (isDimension(mentionCompare)) return dimensionRank(mentionCompare, "mention", "pct1");
    // overall 或 competitor：按竞品品牌
    const rows: GenericRankItem[] = visibilityRows.map((r) => ({
      name: r.name,
      value: `${r.mentionRate}%`,
      numericValue: r.mentionRate,
      color: brandColors[r.name] ?? "hsl(var(--muted-foreground))",
      isSelected: r.name === selectedBrand,
    }));
    return { label: "品牌", rows };
  }, [mentionCompare, selectedBrand]);

  // 声量份额排名数据根据 compare 维度动态生成
  const shareRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (isDimension(shareCompare)) return dimensionRank(shareCompare, "share", "pct1");
    const rows: GenericRankItem[] = shareRows.map((r) => ({
      name: r.name,
      value: `${r.sov}%`,
      numericValue: r.sov,
      color: brandColors[r.name] ?? "hsl(var(--muted-foreground))",
      isSelected: r.name === selectedBrand,
    }));
    return { label: "品牌", rows };
  }, [shareCompare, selectedBrand]);

  // 平均提及位置排名数据根据 compare 维度动态生成
  const positionRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (isDimension(positionCompare)) return dimensionRank(positionCompare, "position", "num1", true);
    const rows: GenericRankItem[] = rankingRows.map((r) => ({
      name: r.name,
      value: r.position.toFixed(1),
      numericValue: r.position,
      color: brandColors[r.name] ?? "hsl(var(--muted-foreground))",
      isSelected: r.name === selectedBrand,
    }));
    return { label: "品牌", rows };
  }, [positionCompare, selectedBrand]);

  return (
    <>
      {/* 提及率 */}
      <AnalysisBlock
        right={<CompareDimensionSelect onChange={handleMentionCompareChange} value={mentionCompare} />}
        title="提及率"
        tooltip="品牌在 AI 回答中被提及的频率。"
      >
        <ChartPanel
          delta={2.1}
          legend={mentionLegend}
          onLegendToggle={(label) => setMentionActiveLegend((cur) => toggleLabel(cur, label))}
          title="提及率"
          value="15.9%"
        >
          <MultiLineTrendChart
            data={mentionChartConfig.data}
            height={220}
            max={100}
            min={0}
            series={mentionChartConfig.series.filter((s) => mentionActiveLegend.includes(s.label))}
            showLegend={false}
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="mention"
          headlineDelta={2.1}
          dimensionLabel={mentionRankData.label}
          onExpand={() => setExpandModal("mention")}
          rows={mentionRankData.rows}
          title="提及率排名"
          value={brandRankLabel(visibilityRows, (r) => r.mentionRate)}
          valueLabel="提及率"
        />
      </AnalysisBlock>

      {/* 声量份额 */}
      <AnalysisBlock
        right={<CompareDimensionSelect onChange={handleShareCompareChange} value={shareCompare} />}
        title="声量份额"
        tooltip="品牌在 AI 回答中的提及量相对竞品的占比。"
      >
        <ChartPanel
          delta={2.4}
          legend={shareLegend}
          onLegendToggle={(label) => setShareActiveLegend((cur) => toggleLabel(cur, label))}
          title="声量份额"
          value="25.8%"
        >
          <MultiLineTrendChart
            data={shareChartConfig.data}
            height={220}
            max={shareCompare === "competitor" ? 14 : 12}
            min={0}
            series={shareChartConfig.series.filter((s) => shareActiveLegend.includes(s.label))}
            showLegend={false}
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="share"
          headlineDelta={2.4}
          dimensionLabel={shareRankData.label}
          onExpand={() => setExpandModal("share")}
          rows={shareRankData.rows}
          title="声量份额排名"
          value={brandRankLabel(shareRows, (r) => r.sov)}
          valueLabel="声量份额"
        />
      </AnalysisBlock>

      {/* 平均提及位置 */}
      <AnalysisBlock
        right={<CompareDimensionSelect onChange={handlePositionCompareChange} value={positionCompare} />}
        title="平均提及位置"
        tooltip="品牌在 AI 回答中的平均出现位置，数值越小越好。"
      >
        <ChartPanel
          delta={-0.2}
          deltaLowerIsBetter
          deltaUnit=""
          legend={positionLegend}
          onLegendToggle={(label) => setPositionActiveLegend((cur) => toggleLabel(cur, label))}
          title="平均提及位置"
          value="1.2"
        >
          <MultiLineTrendChart
            data={positionChartConfig.data}
            height={220}
            invert
            max={5.5}
            min={2.0}
            series={positionChartConfig.series.filter((s) => positionActiveLegend.includes(s.label))}
            showLegend={false}
            unit=""
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="position"
          headlineDelta={-0.2}
          deltaUnit=""
          dimensionLabel={positionRankData.label}
          onExpand={() => setExpandModal("position")}
          rows={positionRankData.rows}
          title="平均提及位置排名"
          value={brandRankLabel(rankingRows, (r) => r.position, true)}
          valueLabel="平均提及位置"
        />
      </AnalysisBlock>

      {/* 提及率趋势 */}
      <MentionRateTrends />

      {/* 提及率矩阵 */}
      <DimensionMatrix
        colDims={["brand", "platform", "topic", "tag", "region", "persona"]}
        defaultCol="platform"
        defaultRow="topic"
        metric="mention"
        rowDims={["brand", "platform", "topic", "tag", "region", "persona"]}
        title="提及率矩阵"
        valueOptions={[
          { value: "value", label: "提及率" },
          { value: "rank", label: "提及率排名" },
        ]}
      />

      {/* 主题优先级 */}
      <TopicPrioritization />

      {/* 排名弹窗 */}
      {expandModal === "mention" ? (
        <GenericRankingModal
          deltaMetric="mention"
          headlineDelta={2.1}
          dimensionLabel={mentionRankData.label}
          onClose={() => setExpandModal(null)}
          rows={mentionRankData.rows}
          title="提及率排名"
          valueLabel="提及率"
        />
      ) : null}
      {expandModal === "share" ? (
        <GenericRankingModal
          deltaMetric="share"
          headlineDelta={2.4}
          dimensionLabel={shareRankData.label}
          onClose={() => setExpandModal(null)}
          rows={shareRankData.rows}
          title="声量份额排名"
          valueLabel="声量份额"
        />
      ) : null}
      {expandModal === "position" ? (
        <GenericRankingModal
          deltaMetric="position"
          headlineDelta={-0.2}
          deltaUnit=""
          dimensionLabel={positionRankData.label}
          onClose={() => setExpandModal(null)}
          rows={positionRankData.rows}
          title="平均提及位置排名"
          valueLabel="平均提及位置"
        />
      ) : null}
    </>
  );
}

function GenericRankingModal({
  rows,
  title,
  dimensionLabel,
  valueLabel,
  onClose,
  deltaMetric,
  deltaUnit = "%",
  headlineDelta,
}: {
  rows: GenericRankItem[];
  title: string;
  dimensionLabel: string;
  valueLabel: string;
  onClose: () => void;
  deltaMetric: string;
  deltaUnit?: string;
  headlineDelta?: number;
}) {
  return (
    <PagedModal
      columns={[
        {
          key: "rank",
          label: "序号",
          width: "64px",
          render: (_r, i) => <span className="text-muted-foreground">{i + 1}.</span>,
        },
        {
          key: "name",
          label: dimensionLabel,
          render: (row) => (
            <span className="flex items-center gap-2">
              <span
                className="grid h-4 w-4 place-items-center rounded-[4px] text-[9px] font-semibold text-white"
                style={{ background: row.color }}
              >
                {brandInitial(row.name)}
              </span>
              <span className="font-medium">{row.name}</span>
              {row.owned ? <OwnedBadge /> : null}
              {row.isSelected ? (
                <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  已选
                </span>
              ) : null}
            </span>
          ),
        },
        {
          key: "value",
          label: valueLabel,
          align: "right",
          render: (row) => <span className="font-semibold tabular-nums">{row.value}</span>,
        },
        {
          key: "delta",
          label: "环比",
          align: "right",
          render: (row) => (
            <DeltaText
              delta={
                (row.isSelected || row.owned) && headlineDelta !== undefined
                  ? headlineDelta
                  : mockDelta(row.name, deltaMetric, row.numericValue, deltaUnit)
              }
              lowerIsBetter={deltaMetric === "position"}
              unit={deltaUnit}
            />
          ),
        },
      ]}
      onClose={onClose}
      rows={rows}
      title={title}
    />
  );
}

// ── 提及率趋势（Biggest Spikes / Biggest Drops） ──

type TrendItem = {
  name: string;
  value: string;
  delta: string;
  sparkline: number[];
};

const spikeTopics: TrendItem[] = [
  { name: "小户型净饮机", value: "20.0%", delta: "+4.2%", sparkline: [12, 16, 13, 18, 15, 20] },
  { name: "台式净饮机", value: "18.0%", delta: "+2.6%", sparkline: [13, 11, 16, 13, 17, 18] },
];

const dropTopics: TrendItem[] = [
  { name: "台式净饮机·滤芯成本", value: "8.0%", delta: "-3.2%", sparkline: [14, 12, 13, 10, 11, 8] },
  { name: "小户型净饮机·维护便利", value: "11.0%", delta: "-1.8%", sparkline: [16, 15, 13, 14, 12, 11] },
];

function MentionRateTrends() {
  const [compare, setCompare] = useState<"topic" | "platform">("topic");

  return (
    <section className="grid gap-3">
      <SectionIntro
        right={
          <div className="flex items-center gap-2">
            <label className="relative inline-flex items-center">
              <select
                className="h-8 appearance-none rounded-md border border-border bg-card pl-3 pr-7 text-xs font-medium outline-none transition-colors hover:border-primary/50 focus:border-primary/60"
                onChange={(e) => setCompare(e.target.value as any)}
                value={compare}
              >
                <option value="topic">按主题对比</option>
                <option value="platform">按平台对比</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 text-muted-foreground" size={12} />
            </label>
            <button
              aria-label="下载数据"
              className="grid h-8 w-8 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
              type="button"
            >
              <Download size={13} />
            </button>
          </div>
        }
        title="提及率趋势"
        tooltip="展示当前周期内提及率上升与下降幅度最大的细分维度。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid divide-y divide-border/60 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Biggest Spikes */}
          <div className="p-5">
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">最大上升</h3>
            <div className="mt-4 divide-y divide-border/40">
              {spikeTopics.map((item) => (
                <div className="flex items-center justify-between py-2.5 text-xs" key={item.name}>
                  <span className="min-w-0 truncate font-medium text-foreground">{item.name}</span>
                  <div className="flex shrink-0 items-center gap-4">
                    <div className="w-16">
                      <Sparkline color="#22C55E" data={item.sparkline} />
                    </div>
                    <span className="w-12 text-right font-medium tabular-nums text-foreground">{item.value}</span>
                    <span className="w-12 text-right font-semibold tabular-nums text-emerald-600">{item.delta}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Biggest Drops */}
          <div className="p-5">
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">最大下降</h3>
            <div className="mt-4 divide-y divide-border/40">
              {dropTopics.map((item) => (
                <div className="flex items-center justify-between py-2.5 text-xs" key={item.name}>
                  <span className="min-w-0 truncate font-medium text-foreground">{item.name}</span>
                  <div className="flex shrink-0 items-center gap-4">
                    <div className="w-16">
                      <Sparkline color="#EF4444" data={item.sparkline} />
                    </div>
                    <span className="w-12 text-right font-medium tabular-nums text-foreground">{item.value}</span>
                    <span className="w-12 text-right font-semibold tabular-nums text-rose-600">{item.delta}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

// ── 主题优先级矩阵（4 象限散点图：横轴 Visibility / 提及率，纵轴 Citation Share / 引用份额） ──

type PrioritizationTopic = {
  name: string;
  visibility: number; // 0-100 (横轴)
  citationShare: number; // 0-30 (纵轴)
  quadrant: "needsAttention" | "citedNotVisible" | "visibleNotCited" | "strongholds";
};

const prioritizationTopics: PrioritizationTopic[] = [
  // 优势主题 (高可见 + 高引用)
  { name: "免安装台式净饮机", visibility: 50, citationShare: 14.4, quadrant: "strongholds" },
  { name: "RO 反渗透矿化", visibility: 42, citationShare: 9.6, quadrant: "strongholds" },

  // 有曝光但缺乏引用 (高可见 + 低引用)
  { name: "多档即热冲泡", visibility: 45, citationShare: 5.2, quadrant: "visibleNotCited" },
  { name: "小户型浅机身", visibility: 40, citationShare: 4.5, quadrant: "visibleNotCited" },
  { name: "租房免改水路", visibility: 38, citationShare: 3.8, quadrant: "visibleNotCited" },

  // 有引用但缺乏曝光 (低可见 + 高引用)
  { name: "滤芯成本与售后", visibility: 18, citationShare: 8.2, quadrant: "citedNotVisible" },
  { name: "水质与滤芯状态显示", visibility: 22, citationShare: 6.6, quadrant: "citedNotVisible" },

  // 需关注优化 (低可见 + 低引用)
  { name: "儿童锁家庭安全", visibility: 12, citationShare: 3.1, quadrant: "needsAttention" },
  { name: "UV 抑菌净水壶", visibility: 15, citationShare: 2.8, quadrant: "needsAttention" },
  { name: "5 升侧置水箱", visibility: 10, citationShare: 2.1, quadrant: "needsAttention" },
  { name: "老人取水便利", visibility: 8, citationShare: 1.5, quadrant: "needsAttention" },
];

const quadrantConfig = {
  needsAttention: { label: "需关注优化", color: "#EF4444" },
  citedNotVisible: { label: "有引用缺曝光", color: "#F59E0B" },
  visibleNotCited: { label: "有曝光缺引用", color: "#3B82F6" },
  strongholds: { label: "优势主题", color: "#22C55E" },
};

function TopicPrioritization() {
  const [viewMode, setViewMode] = useState<"matrix" | "table">("matrix");

  const counts = useMemo(() => {
    return {
      needsAttention: prioritizationTopics.filter((t) => t.quadrant === "needsAttention").length,
      citedNotVisible: prioritizationTopics.filter((t) => t.quadrant === "citedNotVisible").length,
      visibleNotCited: prioritizationTopics.filter((t) => t.quadrant === "visibleNotCited").length,
      strongholds: prioritizationTopics.filter((t) => t.quadrant === "strongholds").length,
    };
  }, []);

  const option: any = useMemo(() => {
    return {
      grid: { left: 60, right: 40, top: 40, bottom: 50, containLabel: false },
      tooltip: {
        formatter: (p: any) => {
          const t = prioritizationTopics[p.dataIndex];
          const q = quadrantConfig[t.quadrant];
          return `<div style="font-size:12px;"><strong>${t.name}</strong><br/>
<span style="display:inline-block;margin-right:4px;width:8px;height:8px;border-radius:50%;background:${q.color};"></span>${q.label}<br/>
可见度 (Visibility): ${t.visibility}%<br/>
引用份额 (Citation Share): ${t.citationShare}%</div>`;
        },
      },
      xAxis: {
        name: "可见度",
        nameLocation: "middle" as const,
        nameGap: 30,
        type: "value" as const,
        min: 0,
        max: 100,
        interval: 20,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 10, color: "#6B7280", formatter: "{value}%" },
        splitLine: { lineStyle: { color: "#F3F4F6", type: "dotted" as const } },
      },
      yAxis: {
        name: "引用份额",
        nameLocation: "middle" as const,
        nameGap: 40,
        type: "value" as const,
        min: 0,
        max: 30,
        interval: 5,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 10, color: "#6B7280", formatter: "{value}%" },
        splitLine: { lineStyle: { color: "#F3F4F6", type: "dotted" as const } },
      },
      series: [
        {
          type: "scatter" as const,
          symbolSize: 8,
          labelLayout: { moveOverlap: "shiftY" as const, hideOverlap: true },
          labelLine: { show: true, lineStyle: { color: "#CBD5E1" } },
          data: prioritizationTopics.map((t) => ({
            value: [t.visibility, t.citationShare],
            itemStyle: { color: quadrantConfig[t.quadrant].color },
            label: {
              show: true,
              position: "right" as const,
              fontSize: 10,
              color: "#111827",
              backgroundColor: "#FFFFFF",
              borderColor: "#E5E7EB",
              borderWidth: 1,
              borderRadius: 12,
              padding: [3, 8],
              formatter: t.name,
            },
          })),
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: "#D1D5DB", type: "dashed" as const },
            data: [{ xAxis: 63 }, { yAxis: 7 }],
            label: { show: false },
          },
          markArea: {
            silent: true,
            itemStyle: { color: "transparent" },
            data: [
              [
                {
                  coord: [0, 30],
                  label: {
                    show: true,
                    position: "insideTopLeft",
                    offset: [10, 10],
                    fontSize: 11,
                    color: "#6B7280",
                    formatter: "有引用缺曝光",
                  },
                },
                { coord: [63, 7] },
              ],
              [
                {
                  coord: [63, 30],
                  label: {
                    show: true,
                    position: "insideTopRight",
                    offset: [-10, 10],
                    fontSize: 11,
                    color: "#6B7280",
                    formatter: "优势主题",
                  },
                },
                { coord: [100, 7] },
              ],
              [
                {
                  coord: [0, 7],
                  label: {
                    show: true,
                    position: "insideBottomLeft",
                    offset: [10, -10],
                    fontSize: 11,
                    color: "#6B7280",
                    formatter: "需关注优化",
                  },
                },
                { coord: [63, 0] },
              ],
              [
                {
                  coord: [63, 7],
                  label: {
                    show: true,
                    position: "insideBottomRight",
                    offset: [-10, -10],
                    fontSize: 11,
                    color: "#6B7280",
                    formatter: "有曝光缺引用",
                  },
                },
                { coord: [100, 0] },
              ],
            ],
          },
        },
      ],
    };
  }, []);

  return (
    <section className="grid gap-3">
      <SectionIntro
        right={
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            <button
              className={cn(
                "h-7 rounded px-3 text-xs font-medium transition-colors",
                viewMode === "matrix" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setViewMode("matrix")}
              type="button"
            >
              矩阵
            </button>
            <button
              className={cn(
                "h-7 rounded px-3 text-xs font-medium transition-colors",
                viewMode === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setViewMode("table")}
              type="button"
            >
              列表
            </button>
          </div>
        }
        title="主题优先级"
        tooltip="横轴 = 可见度 (提及率)，纵轴 = 引用份额。右上角为高可见高引用的优势主题。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        {/* 顶部 4 象限统计标签 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border/60 px-5 py-3.5 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#EF4444]" />
            <span className="font-medium text-foreground">需关注优化</span>
            <span className="text-muted-foreground">{counts.needsAttention}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#F59E0B]" />
            <span className="font-medium text-foreground">有引用缺曝光</span>
            <span className="text-muted-foreground">{counts.citedNotVisible}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#3B82F6]" />
            <span className="font-medium text-foreground">有曝光缺引用</span>
            <span className="text-muted-foreground">{counts.visibleNotCited}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#22C55E]" />
            <span className="font-medium text-foreground">优势主题</span>
            <span className="text-muted-foreground">{counts.strongholds}</span>
          </div>
        </div>

        {viewMode === "matrix" ? (
          <div className="px-5 py-4">
            <BaseEChart height={420} option={option} />
          </div>
        ) : (
          <div className="scrollbar-none overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[minmax(280px,1fr)_160px_120px_120px] border-b border-border/60 bg-muted/20 px-5 py-3 text-[11px] font-medium text-muted-foreground">
                <span>主题</span>
                <span>象限分类</span>
                <span className="text-right">可见度</span>
                <span className="text-right">引用份额</span>
              </div>
              {prioritizationTopics.map((row) => {
                const q = quadrantConfig[row.quadrant];
                return (
                  <div
                    className="grid grid-cols-[minmax(280px,1fr)_160px_120px_120px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0"
                    key={row.name}
                  >
                    <span className="truncate font-medium">{row.name}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: q.color }} />
                      <span className="text-muted-foreground">{q.label}</span>
                    </span>
                    <span className="text-right font-medium tabular-nums">{row.visibility}%</span>
                    <span className="text-right font-medium tabular-nums">{row.citationShare}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}

// ── 引用 Tab ──

function CitationContent({ filters }: { filters: GlobalFilterState }) {
  const [shareCompare, setShareCompare] = useState<CompareDimension>("overall");
  const [rateCompare, setRateCompare] = useState<CompareDimension>("overall");
  const [shareActiveLegend, setShareActiveLegend] = useState<string[]>(["当前周期"]);
  const [rateActiveLegend, setRateActiveLegend] = useState<string[]>(["当前周期"]);

  const shareTrendData = filterTrendByDate(citationShareTrend, filters.dateRange);
  const rateTrendData = filterTrendByDate(citationRateTrend, filters.dateRange);

  function handleShareCompareChange(v: CompareDimension) {
    setShareCompare(v);
    if (v === "overall") setShareActiveLegend(["当前周期", "上一周期"]);
    else if (isDimension(v)) setShareActiveLegend(dimensionLabels(v));
    else setShareActiveLegend(["Bewinch", "Coway", "Novita", "Sterra"]);
  }
  function handleRateCompareChange(v: CompareDimension) {
    setRateCompare(v);
    if (v === "overall") setRateActiveLegend(["当前周期", "上一周期"]);
    else if (isDimension(v)) setRateActiveLegend(dimensionLabels(v));
    else setRateActiveLegend(["Bewinch", "Coway", "Novita", "Sterra"]);
  }

  // 引用份额图表
  const shareChartConfig = useMemo(() => {
    if (shareCompare === "overall") {
      const base = shareTrendData.map((d) => ({ date: d.date, current: (d as any).Bewinch }));
      return {
        data: base.map((d, i) => ({ date: d.date, current: d.current, comparison: Math.max(0, d.current - 1.2 - i * 0.1) })),
        series: [
          { key: "current", label: "当前周期", color: "#3366FF", area: true },
          { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
        ],
      };
    }
    if (isDimension(shareCompare)) return dimensionChart(shareCompare, "citationShare", shareTrendData);
    return {
      data: shareTrendData,
      series: [
        { key: "Bewinch", label: "Bewinch", color: brandColors.Bewinch, area: true },
        { key: "Coway", label: "Coway", color: brandColors.Coway, area: false },
        { key: "Novita", label: "Novita", color: brandColors.Novita, area: false },
        { key: "Sterra", label: "Sterra", color: brandColors.Sterra, area: false },
      ],
    };
  }, [shareCompare, shareTrendData]);

  // 引用率图表
  const rateChartConfig = useMemo(() => {
    if (rateCompare === "overall") {
      const base = rateTrendData.map((d) => ({ date: d.date, current: (d as any).Bewinch }));
      return {
        data: base.map((d, i) => ({ date: d.date, current: d.current, comparison: Math.max(0, d.current - 3 - i * 0.4) })),
        series: [
          { key: "current", label: "当前周期", color: "#3366FF", area: true },
          { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
        ],
      };
    }
    if (isDimension(rateCompare)) return dimensionChart(rateCompare, "citationRate", rateTrendData);
    return {
      data: rateTrendData,
      series: [
        { key: "Bewinch", label: "Bewinch", color: brandColors.Bewinch, area: true },
        { key: "Coway", label: "Coway", color: brandColors.Coway, area: false },
        { key: "Novita", label: "Novita", color: brandColors.Novita, area: false },
        { key: "Sterra", label: "Sterra", color: brandColors.Sterra, area: false },
      ],
    };
  }, [rateCompare, rateTrendData]);

  const shareLegend = shareChartConfig.series.map((s) => ({
    color: s.color,
    label: s.label,
    active: shareActiveLegend.includes(s.label),
  }));
  const rateLegend = rateChartConfig.series.map((s) => ({
    color: s.color,
    label: s.label,
    active: rateActiveLegend.includes(s.label),
  }));

  // 引用份额排名根据 shareCompare 切换
  const citationShareRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (isDimension(shareCompare)) return dimensionRank(shareCompare, "citationShare", "pct1");
    if (shareCompare === "competitor") return { label: "品牌", rows: brandRankRows(citationBrandShare) };
    // 总体：按域名
    const rows: GenericRankItem[] = citationDomainRows.map((d) => ({
      name: d.domain,
      value: `${d.share.toFixed(1)}%`,
      numericValue: d.share,
      color: d.color,
      owned: d.owned,
    }));
    return { label: "域名", rows };
  }, [shareCompare]);

  // 引用率排名根据 rateCompare 切换
  const citationRateRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (isDimension(rateCompare)) return dimensionRank(rateCompare, "citationRate", "pct0");
    if (rateCompare === "competitor") return { label: "品牌", rows: brandRankRows(citationBrandRate, 0) };
    // 总体：按域名
    const sorted = [...citationDomainRows].sort((a, b) => b.rate - a.rate);
    const rows: GenericRankItem[] = sorted.map((d) => ({
      name: d.domain,
      value: `${d.rate}%`,
      numericValue: d.rate,
      color: d.color,
      owned: d.owned,
    }));
    return { label: "域名", rows };
  }, [rateCompare]);

  const [citationShareModal, setCitationShareModal] = useState(false);
  const [citationRateModal, setCitationRateModal] = useState(false);

  return (
    <>
      {/* 引用份额 */}
      <AnalysisBlock
        right={<CompareDimensionSelect onChange={handleShareCompareChange} value={shareCompare} />}
        title="引用份额"
        tooltip="域名/URL 在 AI 回答中实际被引用的次数占比（多次引用会重复计入）。"
      >
        <ChartPanel
          delta={0.6}
          legend={shareLegend}
          onLegendToggle={(label) => setShareActiveLegend((cur) => toggleLabel(cur, label))}
          title="引用份额"
          value="7.7%"
        >
          <MultiLineTrendChart
            data={shareChartConfig.data}
            height={220}
            max={shareCompare === "competitor" ? 14 : 12}
            min={0}
            series={shareChartConfig.series.filter((s) => shareActiveLegend.includes(s.label))}
            showLegend={false}
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="citationShare"
          headlineDelta={0.6}
          dimensionLabel={citationShareRankData.label}
          onExpand={() => setCitationShareModal(true)}
          rows={citationShareRankData.rows}
          title="引用份额排名"
          value={
            shareCompare === "competitor"
              ? `#${brandRankRows(citationBrandShare).findIndex((r) => r.isSelected) + 1}`
              : ownedDomainRank((d) => d.share)
          }
          valueLabel="引用份额"
        />
      </AnalysisBlock>

      {/* 引用率 */}
      <AnalysisBlock
        right={<CompareDimensionSelect onChange={handleRateCompareChange} value={rateCompare} />}
        title="引用率"
        tooltip="域名/URL 在去重回答中的覆盖比例（同一回答多次引用只算一次）。"
      >
        <ChartPanel
          delta={-1.2}
          legend={rateLegend}
          onLegendToggle={(label) => setRateActiveLegend((cur) => toggleLabel(cur, label))}
          title="引用率"
          value="35%"
        >
          <MultiLineTrendChart
            data={rateChartConfig.data}
            height={220}
            max={rateCompare === "competitor" ? 60 : 50}
            min={0}
            series={rateChartConfig.series.filter((s) => rateActiveLegend.includes(s.label))}
            showLegend={false}
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="citationRate"
          headlineDelta={-1.2}
          dimensionLabel={citationRateRankData.label}
          onExpand={() => setCitationRateModal(true)}
          rows={citationRateRankData.rows}
          title="引用率排名"
          value={
            rateCompare === "competitor"
              ? `#${brandRankRows(citationBrandRate, 0).findIndex((r) => r.isSelected) + 1}`
              : ownedDomainRank((d) => d.rate)
          }
          valueLabel="引用率"
        />
      </AnalysisBlock>

      {/* 引用分类 */}
      <CitationCategoryBlock />

      {/* 所有引用：域名 / 页面 / 关注列表 */}
      <AllCitations />

      {/* 引用衰减 */}
      <CitationDecay />

      {/* 引用份额矩阵 */}
      <DimensionMatrix
        colDims={["website", "platform", "topic", "tag", "region", "persona"]}
        defaultCol="website"
        defaultRow="topic"
        metric="citation"
        rowDims={["platform", "topic", "tag", "region", "persona", "website"]}
        title="引用份额矩阵"
        valueOptions={[
          { value: "value", label: "引用份额" },
          { value: "rank", label: "引用份额排名" },
        ]}
      />

      {/* 弹窗 */}
      {citationShareModal ? (
        <GenericRankingModal
          deltaMetric="citationShare"
          headlineDelta={0.6}
          dimensionLabel={citationShareRankData.label}
          onClose={() => setCitationShareModal(false)}
          rows={citationShareRankData.rows}
          title="引用份额排名"
          valueLabel="引用份额"
        />
      ) : null}
      {citationRateModal ? (
        <GenericRankingModal
          deltaMetric="citationRate"
          headlineDelta={-1.2}
          dimensionLabel={citationRateRankData.label}
          onClose={() => setCitationRateModal(false)}
          rows={citationRateRankData.rows}
          title="引用率排名"
          valueLabel="引用率"
        />
      ) : null}
    </>
  );
}

// ── 热门引用域名（含子域名展开 + 搜索） ──

function PopularCitationDomains({ tabs }: { tabs?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [expandedModal, setExpandedModal] = useState(false);

  const filtered = citationDomainRows.filter((row) => row.domain.toLowerCase().includes(query.toLowerCase()));

  function toggleRow(domain: string) {
    setExpandedRows((cur) => {
      const next = new Set(cur);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return next;
    });
  }

  return (
    <section className="grid gap-3">
      {tabs ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {tabs}
          <SearchInput onChange={setQuery} placeholder="搜索域名" value={query} />
        </div>
      ) : (
        <SectionIntro right={<SearchInput onChange={setQuery} placeholder="搜索域名" value={query} />} title="热门引用域名" />
      )}
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[56px_minmax(280px,1fr)_120px_140px_140px_120px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>排名</span>
              <span>域名</span>
              <span>类别</span>
              <span className="text-right">引用份额</span>
              <span className="text-right">引用率</span>
              <span className="pl-6">标签</span>
            </div>
            {filtered.map((row) => {
              const isExpanded = expandedRows.has(row.domain);
              return (
                <div key={row.domain}>
                  <div className="grid grid-cols-[56px_minmax(280px,1fr)_120px_140px_140px_120px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0">
                    <span className="font-medium tabular-nums text-muted-foreground">#{row.rank}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      {row.subdomains ? (
                        <button
                          aria-label={isExpanded ? "收起" : "展开"}
                          className="grid h-4 w-4 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                          onClick={() => toggleRow(row.domain)}
                          type="button"
                        >
                          <ChevronDown className={cn("transition-transform", isExpanded ? "rotate-0" : "-rotate-90")} size={11} />
                        </button>
                      ) : (
                        <span className="w-4 shrink-0" />
                      )}
                      <DomainIcon color={row.color} label={row.domain} />
                      <span className="truncate font-medium">{row.domain}</span>
                      {row.subdomains ? (
                        <span className="shrink-0 text-[11px] text-muted-foreground">{row.subdomains.length} 个子域名</span>
                      ) : null}
                      {row.owned ? <OwnedBadge /> : null}
                    </span>
                    <span><KindBadge kind={row.kind} /></span>
                    <span className="flex items-center justify-end gap-2 tabular-nums">
                      <span className="font-medium">{row.share.toFixed(1)}%</span>
                      <DeltaText delta={mockDelta(row.domain, "domainShare", row.share, "%")} />
                    </span>
                    <span className="flex items-center justify-end gap-2 tabular-nums">
                      <span className="font-medium">{row.rate}%</span>
                      <DeltaText delta={mockDelta(row.domain, "domainRate", row.rate, "%")} />
                    </span>
                    <span className="flex flex-wrap gap-1 pl-6">
                      {(citationDomainTags[row.domain] ?? []).length > 0
                        ? citationDomainTags[row.domain].map((tag) => (
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground" key={tag}>
                              {tag}
                            </span>
                          ))
                        : <span className="text-muted-foreground">—</span>}
                    </span>
                  </div>
                  {isExpanded && row.subdomains
                    ? row.subdomains.map((sub) => (
                        <div
                          className="grid grid-cols-[56px_minmax(280px,1fr)_120px_140px_140px_120px] items-center border-b border-border/40 bg-muted/20 px-5 py-2.5 text-xs last:border-b-0"
                          key={sub.host}
                        >
                          <span />
                          <span className="flex min-w-0 items-center gap-2 pl-6">
                            <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
                            <span className="truncate text-muted-foreground">{sub.host}</span>
                          </span>
                          <span />
                          <span className="text-right tabular-nums text-muted-foreground">{sub.share.toFixed(1)}%</span>
                          <span className="text-right tabular-nums text-muted-foreground">{sub.rate}%</span>
                          <span />
                        </div>
                      ))
                    : null}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
          <span>显示 {filtered.length} / {citationDomainRows.length} 项</span>
          <Button className="h-7 gap-1 rounded-md px-2.5 text-[11px]" onClick={() => setExpandedModal(true)} size="sm" type="button" variant="ghost">
            展开全部
            <MoreHorizontal size={13} />
          </Button>
        </div>
      </Card>
      {expandedModal ? (
        <PagedModal
          columns={[
            { key: "rank", label: "排名", width: "64px", render: (row: CitationDomainRow) => <span className="text-muted-foreground">{row.rank}.</span> },
            {
              key: "domain", label: "域名", render: (row) => (
                <span className="flex items-center gap-2">
                  <DomainIcon color={row.color} label={row.domain} />
                  <span className="font-medium">{row.domain}</span>
                  {row.owned ? <OwnedBadge /> : null}
                </span>
              ),
            },
            { key: "kind", label: "类别", render: (row) => <KindBadge kind={row.kind} /> },
            { key: "share", label: "引用份额", align: "right", render: (row) => <span className="tabular-nums">{row.share.toFixed(1)}%</span> },
            { key: "rate", label: "引用率", align: "right", render: (row) => <span className="tabular-nums">{row.rate}%</span> },
          ]}
          onClose={() => setExpandedModal(false)}
          rows={citationDomainRows}
          title="热门引用域名"
        />
      ) : null}
    </section>
  );
}

// ── 热门引用页面 ──

function PopularCitationPages({ tabs }: { tabs?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [expandedModal, setExpandedModal] = useState(false);

  const filtered = citationPageRows.filter((row) => row.page.toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="grid gap-3">
      {tabs ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {tabs}
          <SearchInput onChange={setQuery} placeholder="搜索页面" value={query} />
        </div>
      ) : (
        <SectionIntro right={<SearchInput onChange={setQuery} placeholder="搜索页面" value={query} />} title="热门引用页面" />
      )}
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[1120px]">
            <div className="grid grid-cols-[56px_minmax(360px,1fr)_120px_104px_128px_96px_96px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>排名</span>
              <span>页面</span>
              <span>类别</span>
              <span>页面中提及</span>
              <span>首次被引用</span>
              <span className="text-right">引用份额</span>
              <span className="text-right">引用率</span>
            </div>
            {filtered.map((row) => (
              <div
                className="grid grid-cols-[56px_minmax(360px,1fr)_120px_104px_128px_96px_96px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0"
                key={row.page}
              >
                <span className="text-muted-foreground">{row.rank}.</span>
                <span className="flex min-w-0 items-center gap-2">
                  <DomainIcon color={row.color} label={row.page} />
                  <span className="truncate font-medium">{row.page}</span>
                  {row.owned ? <OwnedBadge /> : null}
                </span>
                <span><KindBadge kind={row.kind} /></span>
                <span className={cn("font-medium", row.mentioned === "未检查" ? "text-muted-foreground" : row.mentioned === "未提及" ? "text-destructive" : "text-success")}>
                  {row.mentioned}
                </span>
                <span className="text-muted-foreground">{row.firstCitation}</span>
                <span className="text-right font-medium tabular-nums">{row.share.toFixed(1)}%</span>
                <span className="text-right font-medium tabular-nums">{row.rate}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
          <span>显示 {filtered.length} / {citationPageRows.length} 项</span>
          <Button className="h-7 gap-1 rounded-md px-2.5 text-[11px]" onClick={() => setExpandedModal(true)} size="sm" type="button" variant="ghost">
            展开全部
            <MoreHorizontal size={13} />
          </Button>
        </div>
      </Card>
      {expandedModal ? (
        <PagedModal
          columns={[
            { key: "rank", label: "排名", width: "64px", render: (row: CitationPageRow) => <span className="text-muted-foreground">{row.rank}.</span> },
            {
              key: "page", label: "页面", render: (row) => (
                <span className="flex items-center gap-2">
                  <DomainIcon color={row.color} label={row.page} />
                  <span className="font-medium">{row.page}</span>
                  {row.owned ? <OwnedBadge /> : null}
                </span>
              ),
            },
            { key: "kind", label: "类别", render: (row) => <KindBadge kind={row.kind} /> },
            {
              key: "mentioned", label: "页面中提及", render: (row) => (
                <span className={cn("font-medium", row.mentioned === "未检查" ? "text-muted-foreground" : row.mentioned === "未提及" ? "text-destructive" : "text-success")}>
                  {row.mentioned}
                </span>
              ),
            },
            { key: "first", label: "首次被引用", render: (row) => <span className="text-muted-foreground">{row.firstCitation}</span> },
            { key: "share", label: "引用份额", align: "right", render: (row) => <span className="tabular-nums">{row.share.toFixed(1)}%</span> },
            { key: "rate", label: "引用率", align: "right", render: (row) => <span className="tabular-nums">{row.rate}%</span> },
          ]}
          onClose={() => setExpandedModal(false)}
          rows={citationPageRows}
          title="热门引用页面"
        />
      ) : null}
    </section>
  );
}

// ── 关注页面 ──

function WatchedPages({ tabs }: { tabs?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState<WatchedPage[]>(watchedPagesSeed);
  const [newUrl, setNewUrl] = useState("");

  const filtered = pages.filter((p) => p.url.toLowerCase().includes(query.toLowerCase()));

  function addPage() {
    const trimmed = newUrl.trim();
    if (!trimmed) return;
    setPages((cur) => [
      ...cur,
      { url: trimmed, firstCitation: null, citationCount: 0, lastChecked: "—" },
    ]);
    setNewUrl("");
  }

  return (
    <section className="grid gap-3">
      {tabs ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {tabs}
          <SearchInput onChange={setQuery} placeholder="搜索 URL" value={query} />
        </div>
      ) : (
        <SectionIntro right={<SearchInput onChange={setQuery} placeholder="搜索 URL" value={query} />} title="关注页面" />
      )}
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="border-b border-border/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <input
              className="h-8 flex-1 rounded-md border border-border bg-card px-3 text-xs outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60"
              onChange={(e) => setNewUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addPage();
              }}
              placeholder="输入要关注的 URL（例如 bewinch.com/blogs/news/xxx），回车添加"
              type="text"
              value={newUrl}
            />
            <Button className="h-8 gap-1 rounded-md px-3 text-xs" onClick={addPage} size="sm" type="button" variant="secondary">
              <Plus size={12} />
              添加
            </Button>
          </div>
        </div>
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-[minmax(360px,1fr)_140px_120px_120px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>URL</span>
              <span>首次被引用</span>
              <span className="text-right">引用次数</span>
              <span className="text-right">最近检查</span>
            </div>
            {filtered.map((row) => (
              <div
                className="grid grid-cols-[minmax(360px,1fr)_140px_120px_120px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0"
                key={row.url}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <DomainIcon color="#0EA5E9" label={row.url} />
                  <span className="truncate font-medium">{row.url}</span>
                </span>
                <span className="text-muted-foreground">{row.firstCitation ?? "—"}</span>
                <span className="text-right tabular-nums">{row.citationCount}</span>
                <span className="text-right text-muted-foreground">{row.lastChecked}</span>
              </div>
            ))}
            {filtered.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-muted-foreground">没有匹配的关注页面</div>
            ) : null}
          </div>
        </div>
      </Card>
    </section>
  );
}

// ── 引用衰减 ──

function CitationDecay() {
  const [view, setView] = useState<"domain" | "page">("domain");
  const [query, setQuery] = useState("");
  const rows = citationDecayRows.filter((r) => r.type === view && r.source.toLowerCase().includes(query.toLowerCase()));
  const all = citationDecayRows.filter((r) => r.type === view);
  const avgRise = all.length > 0 ? Math.round(all.reduce((s, r) => s + r.riseDays, 0) / all.length) : 0;
  const avgHalfLife = all.length > 0 ? Math.round(all.reduce((s, r) => s + r.halfLifeDays, 0) / all.length) : 0;
  const cols = "grid-cols-[minmax(240px,1fr)_150px_110px_90px_90px_110px_100px_110px]";

  return (
    <section className="grid gap-3">
      <SectionIntro title="引用衰减" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentPills onChange={setView} options={[{ value: "domain", label: "域名" }, { value: "page", label: "页面" }]} value={view} />
        <SearchInput onChange={setQuery} placeholder={view === "domain" ? "搜索域名" : "搜索页面"} value={query} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
          <p className="m-0 text-xs font-medium text-muted-foreground">平均上升周期</p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight">{avgRise} 天</p>
        </Card>
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
          <p className="m-0 text-xs font-medium text-muted-foreground">平均半衰期</p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight">{avgHalfLife} 天</p>
        </Card>
      </div>
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[1040px]">
            <div className={cn("grid border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground", cols)}>
              <span>{view === "domain" ? "域名" : "页面"}</span>
              <span>份额趋势</span>
              <span>首次被引用</span>
              <span className="text-right">上升（天）</span>
              <span className="text-right">峰值份额</span>
              <span className="text-right">峰值日期</span>
              <span className="text-right">半衰期（天）</span>
              <span className="text-right">最后被引用</span>
            </div>
            {rows.map((row) => (
              <div className={cn("grid items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0", cols)} key={row.source}>
                <span className="truncate pr-4 font-medium">{row.source}</span>
                <Sparkline data={row.sparkline} />
                <span className="tabular-nums text-muted-foreground">{row.firstCited}</span>
                <span className="text-right tabular-nums">{row.riseDays}</span>
                <span className="text-right tabular-nums">{row.peakShare.toFixed(1)}%</span>
                <span className="text-right tabular-nums text-muted-foreground">{row.peakDate}</span>
                <span className="text-right tabular-nums">{row.halfLifeDays}</span>
                <span className="text-right tabular-nums text-muted-foreground">{row.lastCited}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </section>
  );
}

/** 小号分段切换（域名 / 页面 / 关注列表） */
function SegmentPills<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-border bg-card p-0.5">
      {options.map((opt) => (
        <button
          className={cn(
            "h-7 rounded px-3 text-xs font-medium transition-colors",
            value === opt.value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          key={opt.value}
          onClick={() => onChange(opt.value)}
          type="button"
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** 所有引用：域名 / 页面 / 关注列表 三个视图共用一个区块 */
function AllCitations() {
  const [tab, setTab] = useState<"domain" | "page" | "watch">("domain");
  const tabs = (
    <SegmentPills
      onChange={setTab}
      options={[
        { value: "domain", label: "域名" },
        { value: "page", label: "页面" },
        { value: "watch", label: "关注列表" },
      ]}
      value={tab}
    />
  );
  return (
    <section className="grid gap-3">
      <SectionIntro title="所有引用" />
      {tab === "domain" ? <PopularCitationDomains tabs={tabs} /> : tab === "page" ? <PopularCitationPages tabs={tabs} /> : <WatchedPages tabs={tabs} />}
    </section>
  );
}

function Sparkline({ data, color = "#3B82F6" }: { data: number[]; color?: string }) {
  const option = useMemo(() => {
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    return {
      grid: { left: 0, right: 0, top: 2, bottom: 2 },
      xAxis: { type: "category" as const, show: false, data: data.map((_, i) => i), boundaryGap: false },
      yAxis: { type: "value" as const, show: false, min, max },
      series: [
        {
          type: "line" as const,
          data,
          smooth: true,
          symbol: "none",
          lineStyle: { color, width: 1.6 },
          areaStyle: {
            color: {
              type: "linear" as const,
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: hexToRgba(color, 0.22) },
                { offset: 1, color: hexToRgba(color, 0.02) },
              ],
            },
          },
        },
      ],
      tooltip: { show: false },
    };
  }, [data, color]);
  return <BaseEChart height={28} option={option} />;
}

// ── 情感 Tab ──

/** 情感矩阵开关：暂时隐藏，恢复时改为 true */
const SHOW_SENTIMENT_MATRIX = false;

type SentimentExpr = { label: string; count: number };

// 正/负向表达 Top5（来自 Bewinch 售前诊断报告句子级情感判读，跨 MY/SG 汇总）
const positiveExprTop: SentimentExpr[] = [
  { label: "免安装零管线", count: 74 },
  { label: "综合推荐首选", count: 74 },
  { label: "机身超薄省空间", count: 62 },
  { label: "小户型租房适配", count: 40 },
  { label: "多档控温冲奶", count: 30 },
];

const negativeExprTop: SentimentExpr[] = [
  { label: "加水耗材负担", count: 4 },
  { label: "矿化控温数据有限", count: 4 },
  { label: "性价比较差", count: 2 },
  { label: "机身紧凑度较差", count: 2 },
  { label: "污染物去除较差", count: 2 },
];

function SentimentExprBlock() {
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="正负向表达"
        tooltip="品牌被评价时最常出现的正向与负向观点标签及其出现次数，来自句子级情感判读的归纳。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid divide-y divide-border/60 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <h3 className="m-0 text-xs font-semibold text-emerald-600">正向表达</h3>
            <div className="mt-4 grid gap-2.5">
              {positiveExprTop.map((e) => (
                <div className="flex items-center gap-3 text-xs" key={e.label}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">{e.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-5">
            <h3 className="m-0 text-xs font-semibold text-rose-600">负向表达</h3>
            <div className="mt-4 grid gap-2.5">
              {negativeExprTop.map((e) => (
                <div className="flex items-center gap-3 text-xs" key={e.label}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">{e.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

function SentimentContent({ filters }: { filters: GlobalFilterState }) {
  const trendData = filterTrendByDate(sentimentTrend, filters.dateRange);
  const legend = [
    { label: "当前周期", color: "hsl(var(--primary))" },
    { label: "上一周期", color: "hsl(var(--muted-foreground))" },
  ];
  const sentimentRankRows: GenericRankItem[] = sentimentRows.map((r) => ({
    name: r.name,
    value: `${r.sentiment}%`,
    numericValue: r.sentiment,
    color: brandColors[r.name] ?? "hsl(var(--muted-foreground))",
    isSelected: r.name === "Bewinch",
  }));

  return (
    <>
      <AnalysisBlock
        title="正向情感占比"
        tooltip="品牌在 AI 回答中被评价时的整体正向情绪比例。"
      >
        <ChartPanel delta={4.1} legend={legend} title="正向情感占比" value="64%">
          <MultiLineTrendChart
            data={trendData.map((d, i) => ({ date: d.date, current: d.value, comparison: d.value - 3 - i * 0.2 }))}
            height={220}
            max={100}
            min={0}
            series={[
              { key: "current", label: "当前周期", color: "#3366FF", area: true },
              { key: "comparison", label: "上一周期", color: "#94A3B8", area: false },
            ]}
            showLegend={false}
          />
        </ChartPanel>
        <RankingTable
          deltaMetric="sentiment"
          headlineDelta={4.1}
          dimensionLabel="品牌"
          rows={sentimentRankRows}
          title="正向情感占比排名"
          value={`#${[...sentimentRows].sort((a, b) => b.sentiment - a.sentiment).findIndex((r) => r.name === "Bewinch") + 1}`}
          valueLabel="正向情感占比"
        />
      </AnalysisBlock>
      <SentimentExprBlock />
      {/* 情感矩阵暂时隐藏；恢复时把下方开关改为 true */}
      {SHOW_SENTIMENT_MATRIX && (
        <DimensionMatrix
          colDims={["brand", "platform", "topic", "tag", "region", "persona"]}
          defaultCol="brand"
          defaultRow="theme"
          metric="sentiment"
          rowDims={["platform", "theme", "topic", "tag", "region", "persona"]}
          title="情感矩阵"
        />
      )}
    </>
  );
}

function TabNavigation({
  activeTab,
  onChange,
  onExport,
}: {
  activeTab: OverviewTab;
  onChange: (tab: OverviewTab) => void;
  onExport?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70">
      <div className="scrollbar-none flex items-center gap-6 overflow-x-auto overflow-y-hidden">
        {overviewTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative h-10 shrink-0 px-0 text-sm font-medium transition-colors",
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              key={tab.id}
              onClick={() => onChange(tab.id)}
              type="button"
            >
              {tab.label}
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary transition-opacity",
                  isActive ? "opacity-100" : "opacity-0"
                )}
              />
            </button>
          );
        })}
      </div>
      <Button className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={onExport} size="sm" type="button" variant="secondary">
        <Download size={12} />
        导出数据
      </Button>
    </div>
  );
}

// ── 顶层页面 ──

export function OverviewPage({ activeTab: controlledActiveTab, filters, notify, onTabChange }: PageProps) {
  const [localActiveTab, setLocalActiveTab] = useState<OverviewTab>("visibility");
  const activeTab = controlledActiveTab ?? localActiveTab;

  function handleTabChange(tab: OverviewTab) {
    if (controlledActiveTab === undefined) {
      setLocalActiveTab(tab);
    }
    onTabChange?.(tab);
  }

  function handleExport() {
    notify?.("导出任务已创建，完成后会发送到您的邮箱");
  }

  const tabContent = {
    visibility: <VisibilityContent filters={filters} />,
    citation: <CitationContent filters={filters} />,
    sentiment: <SentimentContent filters={filters} />,
  }[activeTab];

  return (
    <div className="mx-auto grid gap-6">
      <TabNavigation activeTab={activeTab} onChange={handleTabChange} onExport={handleExport} />
      <div className="grid gap-6">{tabContent}</div>
    </div>
  );
}
