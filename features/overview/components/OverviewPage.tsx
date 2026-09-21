"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Download,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Quote,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Button, Card } from "@/ui";
import {
  averagePositionTrend,
  averagePositionTrendMulti,
  rankingRows,
  sentimentRows,
  sentimentTrend,
  shareOfVoice,
  shareRows,
  shareTrend,
  shareTrendMulti,
  visibilityMatrixData,
  visibilityMatrixPlatforms,
  visibilityMatrixTopics,
  visibilityRows,
  visibilityTrend,
  visibilityTrendMulti,
} from "@/features/overview/data/overview.mock";
import { BaseEChart, HorizontalBarChart, MultiLineTrendChart } from "@/features/shared/components/charts";
import type { MultiTrendPoint, TrendSeries } from "@/features/shared/components/charts";
import type { BrandMetric, GlobalFilterState, ShareOfVoiceItem } from "@/types/analytics";
import type { NavId } from "@/types";
import { cn } from "@/lib/utils";

type PageProps = {
  filters: GlobalFilterState;
  activeTab?: OverviewTab;
  onTabChange?: (tab: OverviewTab) => void;
  navigate?: (page: NavId) => void;
  notify?: (message: string) => void;
};

export type OverviewTab = "visibility" | "citation" | "sentiment" | "chats";

type CompareDimension = "overall" | "topic" | "platform" | "competitor";

const compareDimensionOptions: { value: CompareDimension; label: string }[] = [
  { value: "overall", label: "总体" },
  { value: "topic", label: "主题" },
  { value: "platform", label: "平台" },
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
  riseDays: number;
  halfLifeDays: number;
  sparkline: number[];
  lastActive: string;
};

type ChatRecordBrand = {
  name: string;
  rank: number;
  target?: boolean;
};

type ChatRecordCitation = {
  title: string;
  url: string;
};

type ChatRecord = {
  region: string;
  platform: string;
  idx: string;
  prompt: string;
  answerHtml: string;
  brands: ChatRecordBrand[];
  mentioned: boolean;
  rank: number | null;
  sentiment: "正向" | "负向" | "中性" | null;
  citations: ChatRecordCitation[];
  citationShare: string;
  accent: string;
};

// ── Tabs ──

const overviewTabs: { id: OverviewTab; label: string }[] = [
  { id: "visibility", label: "可见度" },
  { id: "citation", label: "引用" },
  { id: "sentiment", label: "情感" },
  { id: "chats", label: "所有聊天" },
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
  { source: "bewinch.com", type: "domain", riseDays: 8, halfLifeDays: 18, sparkline: [0, 1, 3, 2, 6, 8, 5, 9, 7, 6, 8, 7], lastActive: "今天" },
  { source: "forbes.com", type: "domain", riseDays: 5, halfLifeDays: 13, sparkline: [0, 2, 4, 3, 7, 10, 8, 6, 9, 5, 4, 3], lastActive: "今天" },
  { source: "waterpurifier.sg", type: "domain", riseDays: 4, halfLifeDays: 10, sparkline: [0, 1, 5, 3, 7, 6, 9, 5, 4, 3, 2, 1], lastActive: "昨天" },
  { source: "bewinch.com/.../installation-free-countertop-water-purifier", type: "page", riseDays: 10, halfLifeDays: 22, sparkline: [0, 0, 2, 1, 5, 8, 6, 9, 7, 5, 6, 4], lastActive: "今天" },
  { source: "youtube.com/watch", type: "page", riseDays: 3, halfLifeDays: 8, sparkline: [0, 2, 5, 4, 8, 10, 7, 5, 3, 4, 2, 1], lastActive: "3 天前" },
];

// ── 引用份额矩阵（主题/平台/地区 × 竞品） ──

type MatrixDimension = "topic" | "platform" | "region";

const matrixRowOptions: Record<MatrixDimension, string[]> = {
  topic: ["台式净饮机", "小户型净饮机"],
  platform: ["ChatGPT", "AIO", "AI Mode", "Gemini"],
  region: ["马来西亚", "新加坡"],
};

const matrixColOptions: Record<MatrixDimension, string[]> = {
  topic: competitorBrands.slice(0, 5),
  platform: competitorBrands.slice(0, 5),
  region: competitorBrands.slice(0, 5),
};

const citationShareMatrixData: Record<MatrixDimension, number[][]> = {
  topic: [
    [6.8, 2.0, 1.6],
    [5.9, 2.8, 2.3],
  ],
  platform: [
    [8.1, 2.7, 2.1],
    [5.7, 2.4, 2.0],
    [14.4, 1.1, 0.8],
    [0.6, 0.0, 0.0],
  ],
  region: [
    [4.1, 1.0, 1.2],
    [8.9, 3.8, 3.1],
  ],
};

// ── 所有聊天：数据改由 /data/bewinch-chats.json 运行时加载（见 AllChatsContent） ──

// ── 工具函数 ──

function brandInitial(name: string) {
  return name.slice(0, 1).toUpperCase();
}

function toggleLabel(labels: string[], label: string) {
  return labels.includes(label) ? labels.filter((item) => item !== label) : [...labels, label];
}

function filterTrendByDate<T>(items: T[], dateRange: GlobalFilterState["dateRange"]) {
  if (!dateRange.startDate || !dateRange.endDate) return items;
  const start = new Date(`${dateRange.startDate}T00:00:00`);
  const end = new Date(`${dateRange.endDate}T23:59:59`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return items;
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  return items.slice(-days);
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
  valueDelta,
  children,
  legend,
  onLegendToggle,
  right,
}: {
  title: string;
  value: string;
  valueDelta?: string;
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
            {valueDelta ? <span className="ml-2 text-xs font-medium text-success">{valueDelta}</span> : null}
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
}: RankingTableProps) {
  return (
    <Card className="flex min-h-[320px] flex-col rounded-lg border border-border/70 bg-card p-0 shadow-none">
      <div className="px-5 pt-4">
        <p className="m-0 text-xs font-medium text-muted-foreground">{title}</p>
        <p className="m-0 mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      </div>
      <div className="mt-4 grid grid-cols-[36px_minmax(0,1fr)_92px] border-b border-border/60 px-5 pb-2 text-[11px] font-medium text-muted-foreground">
        <span>序号</span>
        <span>{dimensionLabel}</span>
        <span className="text-right">{valueLabel}</span>
      </div>
      <div className="flex-1 px-5">
        {rows.slice(0, 5).map((row, index) => {
          return (
            <div
              className="grid grid-cols-[36px_minmax(0,1fr)_92px] items-center border-b border-border/50 py-2.5 text-xs last:border-b-0"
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
  const [shareActiveLegend, setShareActiveLegend] = useState<string[]>(competitorBrands);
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
    if (mentionCompare === "topic") {
      const topics = visibilityMatrixTopics;
      const data = trendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        topics.forEach((t, ti) => {
          point[t] = Math.max(20, Math.min(100, d.value - 5 - ti * 6 + Math.sin(i + ti) * 4));
        });
        return point;
      });
      return {
        data,
        series: topics.map((t) => ({ key: t, label: t, color: topicColors[t] ?? "#3366FF", area: false })),
        legendLabels: topics,
      };
    }
    if (mentionCompare === "platform") {
      const platforms = visibilityMatrixPlatforms;
      const data = trendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        platforms.forEach((p, pi) => {
          point[p] = Math.max(20, Math.min(100, d.value - 4 - pi * 5 + Math.cos(i + pi) * 3));
        });
        return point;
      });
      return {
        data,
        series: platforms.map((p) => ({ key: p, label: p, color: platformColors[p] ?? "#3366FF", area: false })),
        legendLabels: platforms,
      };
    }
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
    if (shareCompare === "topic") {
      const topics = visibilityMatrixTopics;
      const data = shareTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        topics.forEach((t, ti) => {
          point[t] = Math.max(0.5, d.value - 1.5 - ti * 1.2 + Math.sin(i * 0.7 + ti) * 0.6);
        });
        return point;
      });
      return {
        data,
        series: topics.map((t) => ({ key: t, label: t, color: topicColors[t] ?? "#3366FF", area: false })),
        legendLabels: topics,
      };
    }
    if (shareCompare === "platform") {
      const platforms = visibilityMatrixPlatforms;
      const data = shareTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        platforms.forEach((p, pi) => {
          point[p] = Math.max(0.5, d.value - 1.2 - pi * 0.8 + Math.cos(i * 0.6 + pi) * 0.5);
        });
        return point;
      });
      return {
        data,
        series: platforms.map((p) => ({ key: p, label: p, color: platformColors[p] ?? "#3366FF", area: false })),
        legendLabels: platforms,
      };
    }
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
    if (positionCompare === "topic") {
      const topics = visibilityMatrixTopics;
      const data = averageTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        topics.forEach((t, ti) => {
          point[t] = Number((d.value + 0.3 + ti * 0.25 + Math.sin(i + ti) * 0.15).toFixed(2));
        });
        return point;
      });
      return {
        data,
        series: topics.map((t) => ({ key: t, label: t, color: topicColors[t] ?? "#3366FF", area: false })),
        legendLabels: topics,
      };
    }
    if (positionCompare === "platform") {
      const platforms = visibilityMatrixPlatforms;
      const data = averageTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        platforms.forEach((p, pi) => {
          point[p] = Number((d.value + 0.2 + pi * 0.3 + Math.cos(i + pi) * 0.12).toFixed(2));
        });
        return point;
      });
      return {
        data,
        series: platforms.map((p) => ({ key: p, label: p, color: platformColors[p] ?? "#3366FF", area: false })),
        legendLabels: platforms,
      };
    }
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
    else if (v === "topic") setMentionActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setMentionActiveLegend(visibilityMatrixPlatforms);
    else setMentionActiveLegend(competitorBrands);
  }
  function handleShareCompareChange(v: CompareDimension) {
    setShareCompare(v);
    if (v === "overall") setShareActiveLegend(["当前周期", "上一周期"]);
    else if (v === "topic") setShareActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setShareActiveLegend(visibilityMatrixPlatforms);
    else setShareActiveLegend(competitorBrands);
  }
  function handlePositionCompareChange(v: CompareDimension) {
    setPositionCompare(v);
    if (v === "overall") setPositionActiveLegend(["当前周期", "上一周期"]);
    else if (v === "topic") setPositionActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setPositionActiveLegend(visibilityMatrixPlatforms);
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

  // 提及率排名数据根据 compare 维度动态生成
  const mentionRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (mentionCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "小户型净饮机", value: "20.0%", numericValue: 20, color: topicColors["小户型净饮机"] },
        { name: "台式净饮机", value: "18.0%", numericValue: 18, color: topicColors["台式净饮机"] },
      ];
      return { label: "主题", rows };
    }
    if (mentionCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "AIO", value: "50.0%", numericValue: 50, color: platformColors.AIO },
        { name: "ChatGPT", value: "17.6%", numericValue: 17.6, color: platformColors.ChatGPT },
        { name: "Gemini", value: "0.0%", numericValue: 0, color: platformColors.Gemini },
        { name: "Perplexity", value: "0.0%", numericValue: 0, color: platformColors.Perplexity },
      ];
      return { label: "平台", rows };
    }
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
    if (shareCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "小户型净饮机", value: "12.4%", numericValue: 12.4, color: topicColors["小户型净饮机"] },
        { name: "台式净饮机", value: "9.8%", numericValue: 9.8, color: topicColors["台式净饮机"] },
      ];
      return { label: "主题", rows };
    }
    if (shareCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "AIO", value: "14.4%", numericValue: 14.4, color: platformColors.AIO },
        { name: "ChatGPT", value: "8.1%", numericValue: 8.1, color: platformColors.ChatGPT },
        { name: "Gemini", value: "5.7%", numericValue: 5.7, color: platformColors.Gemini },
        { name: "Perplexity", value: "0.6%", numericValue: 0.6, color: platformColors.Perplexity },
      ];
      return { label: "平台", rows };
    }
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
    if (positionCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "台式净饮机", value: "1.1", numericValue: 1.1, color: topicColors["台式净饮机"] },
        { name: "小户型净饮机", value: "1.3", numericValue: 1.3, color: topicColors["小户型净饮机"] },
      ];
      return { label: "主题", rows };
    }
    if (positionCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "AIO", value: "1.1", numericValue: 1.1, color: platformColors.AIO },
        { name: "ChatGPT", value: "1.2", numericValue: 1.2, color: platformColors.ChatGPT },
        { name: "Gemini", value: "—", numericValue: 99, color: platformColors.Gemini },
        { name: "Perplexity", value: "—", numericValue: 99, color: platformColors.Perplexity },
      ];
      return { label: "平台", rows };
    }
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
          dimensionLabel={mentionRankData.label}
          onExpand={() => setExpandModal("mention")}
          rows={mentionRankData.rows}
          title="提及率排名"
          value="#1"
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
          dimensionLabel={shareRankData.label}
          onExpand={() => setExpandModal("share")}
          rows={shareRankData.rows}
          title="声量份额排名"
          value="#1"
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
          dimensionLabel={positionRankData.label}
          onExpand={() => setExpandModal("position")}
          rows={positionRankData.rows}
          title="平均提及位置排名"
          value="#5"
          valueLabel="平均提及位置"
        />
      </AnalysisBlock>

      {/* 提及率趋势 */}
      <MentionRateTrends />

      {/* 提及率矩阵 */}
      <MentionRateMatrix />

      {/* 主题优先级 */}
      <TopicPrioritization />

      {/* 排名弹窗 */}
      {expandModal === "mention" ? (
        <GenericRankingModal
          dimensionLabel={mentionRankData.label}
          onClose={() => setExpandModal(null)}
          rows={mentionRankData.rows}
          title="提及率排名"
          valueLabel="提及率"
        />
      ) : null}
      {expandModal === "share" ? (
        <GenericRankingModal
          dimensionLabel={shareRankData.label}
          onClose={() => setExpandModal(null)}
          rows={shareRankData.rows}
          title="声量份额排名"
          valueLabel="声量份额"
        />
      ) : null}
      {expandModal === "position" ? (
        <GenericRankingModal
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
}: {
  rows: GenericRankItem[];
  title: string;
  dimensionLabel: string;
  valueLabel: string;
  onClose: () => void;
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
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">最大上升 (Biggest Spikes)</h3>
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
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">最大下降 (Biggest Drops)</h3>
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

// ── 提及率矩阵（主题 × 平台热力图） ──

function MentionRateMatrix() {
  const option = useMemo(() => {
    const data: [number, number, number][] = [];
    visibilityMatrixData.forEach((row, r) => {
      row.forEach((value, c) => {
        data.push([c, r, value]);
      });
    });
    return {
      grid: { left: 8, right: 24, top: 8, bottom: 40, containLabel: true },
      tooltip: {
        position: "top" as const,
        formatter: (p: any) => `${visibilityMatrixTopics[p.value[1]]} · ${visibilityMatrixPlatforms[p.value[0]]}<br/>提及率：${p.value[2]}%`,
      },
      xAxis: {
        type: "category" as const,
        data: visibilityMatrixPlatforms,
        splitArea: { show: true },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#6B7280" },
      },
      yAxis: {
        type: "category" as const,
        data: visibilityMatrixTopics,
        splitArea: { show: true },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#6B7280" },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 100,
        inRange: {
          color: ["#F3F4F6", "#DBEAFE", "#93C5FD", "#3B82F6", "#1D4ED8"],
        },
      },
      series: [
        {
          type: "heatmap" as const,
          data,
          label: { show: true, fontSize: 10, color: "#111827", formatter: (p: any) => `${p.value[2]}%` },
          itemStyle: { borderColor: "#fff", borderWidth: 2 },
          emphasis: { itemStyle: { shadowBlur: 8, shadowColor: "rgba(0,0,0,0.2)" } },
        },
      ],
    };
  }, []);

  return (
    <section className="grid gap-3">
      <SectionIntro description="按主题 × 平台展示品牌提及率，颜色越深表示可见度越高。" title="提及率矩阵" />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="px-5 py-4">
          <BaseEChart height={260} option={option} />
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
    else if (v === "topic") setShareActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setShareActiveLegend(visibilityMatrixPlatforms);
    else setShareActiveLegend(["Bewinch", "Coway", "Novita", "Sterra"]);
  }
  function handleRateCompareChange(v: CompareDimension) {
    setRateCompare(v);
    if (v === "overall") setRateActiveLegend(["当前周期", "上一周期"]);
    else if (v === "topic") setRateActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setRateActiveLegend(visibilityMatrixPlatforms);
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
    if (shareCompare === "topic") {
      const data = shareTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        visibilityMatrixTopics.forEach((t, ti) => {
          point[t] = Math.max(0.5, ((d as any).Bewinch as number) - 1.2 - ti * 0.6 + Math.sin(i + ti) * 0.4);
        });
        return point;
      });
      return {
        data,
        series: visibilityMatrixTopics.map((t) => ({ key: t, label: t, color: topicColors[t] ?? "#3366FF", area: false })),
      };
    }
    if (shareCompare === "platform") {
      const data = shareTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        visibilityMatrixPlatforms.forEach((p, pi) => {
          point[p] = Math.max(0.5, ((d as any).Bewinch as number) - 0.8 - pi * 0.5 + Math.cos(i + pi) * 0.3);
        });
        return point;
      });
      return {
        data,
        series: visibilityMatrixPlatforms.map((p) => ({ key: p, label: p, color: platformColors[p] ?? "#3366FF", area: false })),
      };
    }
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
    if (rateCompare === "topic") {
      const data = rateTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        visibilityMatrixTopics.forEach((t, ti) => {
          point[t] = Math.max(2, ((d as any).Bewinch as number) - 4 - ti * 3 + Math.sin(i + ti) * 1.2);
        });
        return point;
      });
      return {
        data,
        series: visibilityMatrixTopics.map((t) => ({ key: t, label: t, color: topicColors[t] ?? "#3366FF", area: false })),
      };
    }
    if (rateCompare === "platform") {
      const data = rateTrendData.map((d, i) => {
        const point: MultiTrendPoint = { date: d.date };
        visibilityMatrixPlatforms.forEach((p, pi) => {
          point[p] = Math.max(2, ((d as any).Bewinch as number) - 3 - pi * 2 + Math.cos(i + pi) * 1);
        });
        return point;
      });
      return {
        data,
        series: visibilityMatrixPlatforms.map((p) => ({ key: p, label: p, color: platformColors[p] ?? "#3366FF", area: false })),
      };
    }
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
    if (shareCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "小户型净饮机", value: "7.4%", numericValue: 7.4, color: topicColors["小户型净饮机"] },
        { name: "台式净饮机", value: "6.1%", numericValue: 6.1, color: topicColors["台式净饮机"] },
      ];
      return { label: "主题", rows };
    }
    if (shareCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "AIO", value: "14.4%", numericValue: 14.4, color: platformColors.AIO },
        { name: "ChatGPT", value: "8.1%", numericValue: 8.1, color: platformColors.ChatGPT },
        { name: "Gemini", value: "5.7%", numericValue: 5.7, color: platformColors.Gemini },
        { name: "Perplexity", value: "0.6%", numericValue: 0.6, color: platformColors.Perplexity },
      ];
      return { label: "平台", rows };
    }
    // 竞品/总体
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
    if (rateCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "小户型净饮机", value: "42%", numericValue: 42, color: topicColors["小户型净饮机"] },
        { name: "台式净饮机", value: "35%", numericValue: 35, color: topicColors["台式净饮机"] },
      ];
      return { label: "主题", rows };
    }
    if (rateCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "AIO", value: "50%", numericValue: 50, color: platformColors.AIO },
        { name: "ChatGPT", value: "38%", numericValue: 38, color: platformColors.ChatGPT },
        { name: "Gemini", value: "26%", numericValue: 26, color: platformColors.Gemini },
        { name: "Perplexity", value: "6%", numericValue: 6, color: platformColors.Perplexity },
      ];
      return { label: "平台", rows };
    }
    // 竞品/总体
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
          dimensionLabel={citationShareRankData.label}
          onExpand={() => setCitationShareModal(true)}
          rows={citationShareRankData.rows}
          title="引用份额排名"
          value="#1"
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
          dimensionLabel={citationRateRankData.label}
          onExpand={() => setCitationRateModal(true)}
          rows={citationRateRankData.rows}
          title="引用率排名"
          value="#1"
          valueLabel="引用率"
        />
      </AnalysisBlock>

      {/* 热门引用域名 */}
      <PopularCitationDomains />

      {/* 引用分类 */}
      <CitationCategoryBlock />

      {/* 热门引用页面 */}
      <PopularCitationPages />

      {/* 关注页面 */}
      <WatchedPages />

      {/* 引用衰减 */}
      <CitationDecay />

      {/* 引用份额矩阵 */}
      <CitationShareMatrix />

      {/* 弹窗 */}
      {citationShareModal ? (
        <GenericRankingModal
          dimensionLabel={citationShareRankData.label}
          onClose={() => setCitationShareModal(false)}
          rows={citationShareRankData.rows}
          title="引用份额排名"
          valueLabel="引用份额"
        />
      ) : null}
      {citationRateModal ? (
        <GenericRankingModal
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

function PopularCitationDomains() {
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
      <SectionIntro
        description="按可注册主域名聚合，含二级域名的可点击展开。"
        right={<SearchInput onChange={setQuery} placeholder="搜索域名" value={query} />}
        title="热门引用域名"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[56px_minmax(280px,1fr)_120px_96px_96px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>排名</span>
              <span>域名</span>
              <span>类别</span>
              <span className="text-right">引用份额</span>
              <span className="text-right">引用率</span>
            </div>
            {filtered.map((row) => {
              const isExpanded = expandedRows.has(row.domain);
              return (
                <div key={row.domain}>
                  <div className="grid grid-cols-[56px_minmax(280px,1fr)_120px_96px_96px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0">
                    <span className="text-muted-foreground">{row.rank}.</span>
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
                      {row.owned ? <OwnedBadge /> : null}
                    </span>
                    <span><KindBadge kind={row.kind} /></span>
                    <span className="text-right font-medium tabular-nums">{row.share.toFixed(1)}%</span>
                    <span className="text-right font-medium tabular-nums">{row.rate}%</span>
                  </div>
                  {isExpanded && row.subdomains
                    ? row.subdomains.map((sub) => (
                        <div
                          className="grid grid-cols-[56px_minmax(280px,1fr)_120px_96px_96px] items-center border-b border-border/40 bg-muted/20 px-5 py-2.5 text-xs last:border-b-0"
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

function PopularCitationPages() {
  const [query, setQuery] = useState("");
  const [expandedModal, setExpandedModal] = useState(false);

  const filtered = citationPageRows.filter((row) => row.page.toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="按规范化 URL 统计，页面提及情况基于最近一次正文检查。"
        right={<SearchInput onChange={setQuery} placeholder="搜索页面" value={query} />}
        title="热门引用页面"
      />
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

function WatchedPages() {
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
      <SectionIntro
        description="持续跟踪已发布或计划发布的页面，关注它何时开始被 AI 回答引用。"
        right={<SearchInput onChange={setQuery} placeholder="搜索 URL" value={query} />}
        title="关注页面"
      />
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
  const rows = citationDecayRows.filter((r) => r.type === view);
  const avgRise = rows.length > 0 ? (rows.reduce((s, r) => s + r.riseDays, 0) / rows.length).toFixed(1) : "0";
  const avgHalfLife = rows.length > 0 ? (rows.reduce((s, r) => s + r.halfLifeDays, 0) / rows.length).toFixed(1) : "0";

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="追踪引用源的生命周期：从首次被引用到达峰的上升周期，以及从峰值衰减到一半的半衰期。"
        right={
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            {(["domain", "page"] as const).map((v) => (
              <button
                className={cn(
                  "h-7 rounded px-3 text-xs font-medium transition-colors",
                  view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                key={v}
                onClick={() => setView(v)}
                type="button"
              >
                {v === "domain" ? "域名" : "页面"}
              </button>
            ))}
          </div>
        }
        title="引用衰减"
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
          <p className="m-0 text-xs font-medium text-muted-foreground">平均上升周期</p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight">{avgRise} 天</p>
          <p className="m-0 mt-1 text-xs text-muted-foreground">从首次被引用到达到引用峰值</p>
        </Card>
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
          <p className="m-0 text-xs font-medium text-muted-foreground">平均半衰期</p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight">{avgHalfLife} 天</p>
          <p className="m-0 mt-1 text-xs text-muted-foreground">从引用峰值衰减到一半</p>
        </Card>
      </div>
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[minmax(280px,1fr)_120px_120px_140px_120px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>{view === "domain" ? "域名" : "页面"}</span>
              <span className="text-right">上升周期</span>
              <span className="text-right">半衰期</span>
              <span>引用趋势</span>
              <span className="text-right">最近活跃</span>
            </div>
            {rows.map((row) => (
              <div
                className="grid grid-cols-[minmax(280px,1fr)_120px_120px_140px_120px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0"
                key={row.source}
              >
                <span className="truncate font-medium">{row.source}</span>
                <span className="text-right tabular-nums">{row.riseDays} 天</span>
                <span className="text-right tabular-nums">{row.halfLifeDays} 天</span>
                <Sparkline data={row.sparkline} />
                <span className="text-right text-muted-foreground">{row.lastActive}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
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

// ── 引用份额矩阵 ──

function CitationShareMatrix() {
  const [rowDim, setRowDim] = useState<MatrixDimension>("topic");
  const [colDim] = useState<"competitor">("competitor");

  const rows = matrixRowOptions[rowDim];
  const cols = matrixColOptions[rowDim];
  const matrixData = citationShareMatrixData[rowDim];

  const option = useMemo(() => {
    const data: [number, number, number][] = [];
    matrixData.forEach((row, r) => {
      row.forEach((value, c) => {
        data.push([c, r, value]);
      });
    });
    const max = Math.max(...matrixData.flat());
    return {
      grid: { left: 8, right: 24, top: 8, bottom: 40, containLabel: true },
      tooltip: {
        position: "top" as const,
        formatter: (p: any) => `${rows[p.value[1]]} · ${cols[p.value[0]]}<br/>引用份额：${p.value[2]}%`,
      },
      xAxis: {
        type: "category" as const,
        data: cols,
        splitArea: { show: true },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#6B7280" },
      },
      yAxis: {
        type: "category" as const,
        data: rows,
        splitArea: { show: true },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 11, color: "#6B7280" },
      },
      visualMap: {
        show: false,
        min: 0,
        max,
        inRange: {
          color: ["#F3F4F6", "#DBEAFE", "#93C5FD", "#3B82F6", "#1D4ED8"],
        },
      },
      series: [
        {
          type: "heatmap" as const,
          data,
          label: { show: true, fontSize: 10, color: "#111827", formatter: (p: any) => `${p.value[2]}%` },
          itemStyle: { borderColor: "#fff", borderWidth: 2 },
        },
      ],
    };
  }, [matrixData, rows, cols]);

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="按行维度展示各竞品的引用份额分布，颜色越深表示该竞品在此维度上占据越多引用。"
        right={
          <div className="inline-flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">行：</span>
            <label className="relative inline-flex items-center">
              <select
                className="h-8 appearance-none rounded-md border border-border bg-card pl-3 pr-7 text-xs font-medium outline-none transition-colors hover:border-primary/50 focus:border-primary/60"
                onChange={(e) => setRowDim(e.target.value as MatrixDimension)}
                value={rowDim}
              >
                <option value="topic">主题</option>
                <option value="platform">平台</option>
                <option value="region">地区</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 text-muted-foreground" size={12} />
            </label>
            <span className="ml-3 text-muted-foreground">列：竞品</span>
          </div>
        }
        title="引用份额矩阵"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="px-5 py-4">
          <BaseEChart height={280} option={option} />
        </div>
      </Card>
    </section>
  );
}

// ── 情感 Tab ──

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
        title="正负向表达 Top5"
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
                  <span className="shrink-0 tabular-nums text-muted-foreground">{e.count} 次</span>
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
                  <span className="shrink-0 tabular-nums text-muted-foreground">{e.count} 次</span>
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
        <ChartPanel legend={legend} title="正向情感占比" value="64%">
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
          dimensionLabel="品牌"
          rows={sentimentRankRows}
          title="情感得分排名"
          value="#1"
          valueLabel="正向情感占比"
        />
      </AnalysisBlock>
      <SentimentExprBlock />
    </>
  );
}

// ── 所有聊天 ──

function SourcePills({ sources }: { sources: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {sources.map((s) => (
        <span className="inline-flex rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground" key={s}>
          {s}
        </span>
      ))}
    </div>
  );
}

function ChatRecordDetailDrawer({ chat, onClose }: { chat: ChatRecord; onClose: () => void }) {
  const sortedBrands = useMemo(() => [...chat.brands].sort((a, b) => a.rank - b.rank), [chat.brands]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        className="h-full w-full max-w-3xl overflow-y-auto border-l border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 回答正文的 HTML 来自售前报告，含 .product-card / .answer-table / .cite-pill 等类。
            本项目没有这些类的全局样式，这里给抽屉作用域内补一份最小样式。 */}
        <style>{`
          .chat-answer-html p { margin: 0 0 10px; line-height: 1.7; }
          .chat-answer-html p:last-child { margin-bottom: 0; }
          .chat-answer-html strong { font-weight: 600; }
          .chat-answer-html ul, .chat-answer-html ol { margin: 0 0 10px; padding-left: 20px; }
          .chat-answer-html li { margin-bottom: 4px; line-height: 1.7; }
          .chat-answer-html .product-cards {
            display: grid;
            gap: 10px;
            margin: 12px 0;
          }
          .chat-answer-html .product-card {
            border: 1px solid hsl(var(--border) / 0.7);
            border-radius: 10px;
            background: hsl(var(--card));
            padding: 10px 12px;
          }
          .chat-answer-html .product-card-title {
            font-size: 12px;
            font-weight: 600;
            line-height: 1.5;
            color: hsl(var(--foreground));
          }
          .chat-answer-html .product-card-meta {
            margin-top: 6px;
            font-size: 11px;
            color: hsl(var(--muted-foreground));
          }
          .chat-answer-html .product-card-price {
            color: #b45309;
            font-weight: 600;
          }
          .chat-answer-html .product-card-merchant {
            margin-top: 4px;
            font-size: 11px;
            color: hsl(var(--muted-foreground) / 0.85);
          }
          .chat-answer-html .answer-table-wrap {
            margin: 12px 0;
            overflow-x: auto;
            border: 1px solid hsl(var(--border) / 0.7);
            border-radius: 10px;
          }
          .chat-answer-html .answer-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          .chat-answer-html .answer-table th,
          .chat-answer-html .answer-table td {
            padding: 8px 10px;
            text-align: left;
            vertical-align: top;
            border-bottom: 1px solid hsl(var(--border) / 0.5);
            line-height: 1.6;
          }
          .chat-answer-html .answer-table thead th {
            background: hsl(var(--muted) / 0.4);
            font-weight: 600;
            font-size: 11px;
            color: hsl(var(--muted-foreground));
          }
          .chat-answer-html .answer-table tbody tr:last-child td { border-bottom: 0; }
          .chat-answer-html .cite-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            margin-left: 4px;
            padding: 1px 6px;
            border-radius: 999px;
            background: hsl(var(--muted) / 0.6);
            color: hsl(var(--muted-foreground));
            font-size: 10px;
            line-height: 1.5;
            white-space: nowrap;
          }
          .chat-answer-html .cite-pill-num {
            display: inline-grid;
            place-items: center;
            min-width: 14px;
            height: 14px;
            border-radius: 999px;
            background: hsl(var(--primary) / 0.12);
            color: hsl(var(--primary));
            font-size: 9px;
            font-weight: 600;
          }
        `}</style>

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-5 py-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]" style={{ background: chat.accent }} />
            <h3 className="m-0 truncate text-sm font-semibold">聊天详情</h3>
            <span className="shrink-0 text-[11px] text-muted-foreground">#{chat.idx}</span>
          </div>
          <button
            aria-label="关闭"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            <X size={14} />
          </button>
        </div>

        <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_240px]">
          {/* 左主栏：提问 + 回答 + 引用 */}
          <div className="min-w-0">
            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                <MessageSquare size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">用户提问</h3>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm leading-7">{chat.prompt}</div>
            </div>

            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                <Quote size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">回答正文</h3>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm leading-7">
                <div
                  className="chat-answer-html"
                  // 数据源是已抓取的售前 HTML（图片已剥离，仅文本 + 商品卡 + 表格 + 引用 pill）
                  dangerouslySetInnerHTML={{ __html: chat.answerHtml }}
                />
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2">
                <ExternalLink size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">引用来源</h3>
                <span className="text-[11px] text-muted-foreground/70">{chat.citations.length} 条</span>
              </div>
              {chat.citations.length > 0 ? (
                <div className="grid gap-2">
                  {chat.citations.map((cite, i) => (
                    <div
                      className="rounded-lg border border-border/60 bg-card px-3 py-2"
                      key={`${cite.url}-${i}`}
                    >
                      <p className="m-0 truncate text-xs font-medium text-foreground">{cite.title || cite.url}</p>
                      <a
                        className="mt-0.5 block truncate text-[11px] text-primary hover:underline"
                        href={cite.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {cite.url}
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-muted-foreground">
                  本条回答无引用来源
                </div>
              )}
            </div>
          </div>

          {/* 右侧栏：信息 + 品牌 + 情感 */}
          <div className="grid content-start gap-5">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">基本信息</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["平台", chat.platform],
                  ["地区", chat.region],
                  ["是否提及", chat.mentioned ? "已提及" : "未提及"],
                  ["Bewinch 排名", chat.rank != null ? `#${chat.rank}` : "—"],
                ].map(([label, value]) => (
                  <div className="rounded-xl border border-border/60 bg-card p-3" key={label}>
                    <p className="m-0 text-[11px] text-muted-foreground">{label}</p>
                    <p className="m-0 mt-1 truncate text-sm font-semibold">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2">
                <MessageSquare size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">品牌命中</h3>
              </div>
              {sortedBrands.length > 0 ? (
                <div className="grid gap-1.5">
                  {sortedBrands.map((b) => (
                    <div
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
                        b.target
                          ? "border-emerald-300 bg-emerald-50/60"
                          : "border-border/60 bg-card"
                      )}
                      key={`${b.name}-${b.rank}`}
                    >
                      <span
                        className={cn(
                          "w-7 shrink-0 font-semibold tabular-nums",
                          b.target ? "text-emerald-700" : "text-muted-foreground"
                        )}
                      >
                        #{b.rank}
                      </span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate",
                          b.target ? "font-semibold text-emerald-700" : "font-medium text-foreground"
                        )}
                      >
                        {b.name}
                      </span>
                      {b.target ? (
                        <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                          监测品牌
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-muted-foreground">
                  本条未命中品牌
                </div>
              )}
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles size={14} className="text-muted-foreground" />
                <h3 className="m-0 text-xs font-semibold text-muted-foreground">情感</h3>
              </div>
              {chat.sentiment ? (
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                    chat.sentiment === "正向" && "bg-emerald-100 text-emerald-700",
                    chat.sentiment === "负向" && "bg-rose-100 text-rose-700",
                    chat.sentiment === "中性" && "bg-muted text-muted-foreground"
                  )}
                >
                  {chat.sentiment}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">未判读</span>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function AllChatsContent({ filters }: { filters: GlobalFilterState }) {
  const [records, setRecords] = useState<ChatRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<ChatRecord | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/data/bewinch-chats.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: ChatRecord[]) => {
        if (cancelled) return;
        setRecords(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "加载失败");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredChats =
    filters.platforms.length === 0 ? records : records.filter((row) => filters.platforms.includes(row.platform));
  const totalPages = Math.max(1, Math.ceil(filteredChats.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = filteredChats.slice(start, start + pageSize);

  return (
    <>
      <section className="grid gap-3">
        <SectionIntro description="所有 AI 平台返回的原始问答记录。" title="所有聊天" />
        <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
          <div className="scrollbar-none overflow-x-auto">
            <div className="min-w-[920px]">
              <div className="grid grid-cols-[minmax(360px,1fr)_120px_100px_110px_90px] border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground">
                <span>聊天</span>
                <span>平台</span>
                <span>位置</span>
                <span>是否提及</span>
                <span className="text-right">Bewinch 排名</span>
              </div>
              {loading ? (
                <div className="px-4 py-12 text-center text-xs text-muted-foreground">加载聊天记录…</div>
              ) : loadError ? (
                <div className="px-4 py-12 text-center text-xs text-destructive">加载失败：{loadError}</div>
              ) : pageRows.length === 0 ? (
                <div className="px-4 py-12 text-center text-xs text-muted-foreground">没有匹配的聊天记录</div>
              ) : (
                pageRows.map((row) => (
                  <button
                    className="grid w-full grid-cols-[minmax(360px,1fr)_120px_100px_110px_90px] items-center border-b border-border/50 px-4 py-3 text-left text-xs transition-colors last:border-b-0 hover:bg-muted/20"
                    key={`${row.platform}-${row.region}-${row.idx}`}
                    onClick={() => setSelectedChat(row)}
                    type="button"
                  >
                    <div className="flex min-w-0 items-start gap-3 pr-4">
                      <span className="mt-1 h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]" style={{ background: row.accent }} />
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-semibold text-foreground">{row.prompt}</p>
                      </div>
                    </div>
                    <span className="font-medium">{row.platform}</span>
                    <span className="text-muted-foreground">{row.region}</span>
                    <span>
                      {row.mentioned ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          已提及
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          未提及
                        </span>
                      )}
                    </span>
                    <span className="text-right font-medium tabular-nums text-muted-foreground">
                      {row.rank != null ? `#${row.rank}` : "—"}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border/50 px-4 py-3 text-xs text-muted-foreground">
            <span>
              第 {safePage} / {totalPages} 页 · 共 {filteredChats.length} 条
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
        </Card>
      </section>
      {selectedChat ? <ChatRecordDetailDrawer chat={selectedChat} onClose={() => setSelectedChat(null)} /> : null}
    </>
  );
}

// ── Tab Navigation + 导出按钮 ──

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
    chats: <AllChatsContent filters={filters} />,
  }[activeTab];

  return (
    <div className="mx-auto grid gap-6">
      <TabNavigation activeTab={activeTab} onChange={handleTabChange} onExport={handleExport} />
      <div className="grid gap-6">{tabContent}</div>
    </div>
  );
}
