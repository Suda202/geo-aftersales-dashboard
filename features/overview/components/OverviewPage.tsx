"use client";

import { useMemo, useState } from "react";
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
  status: "已发布" | "计划中";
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

type ChatRecord = {
  prompt: string;
  answer: string;
  submitter: string;
  location: string;
  updatedAt: string;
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
  Midjourney: "#22C55E",
  Adobe: "#EF4444",
  Canva: "#3366FF",
  ElevenLabs: "#F97316",
  Ideogram: "#EC4899",
  OpenAI: "#111827",
  Autodraw: "#8B5CF6",
  Claude: "#F59E0B",
  Jasper: "#14B8A6",
  CreativeHit: "#0EA5E9",
  Other: "#8A8F8D",
};

const platformColors: Record<string, string> = {
  ChatGPT: "#10A37F",
  AIO: "#4285F4",
  "AI Mode": "#9AA0A6",
  Gemini: "#8E75FF",
};

const topicColors: Record<string, string> = {
  "AI 图像生成工具": "#3366FF",
  "品牌对比与替代": "#22C55E",
  "创意工作流效率": "#F97316",
  "Midjourney 功能评价": "#EC4899",
  "AI 视频生成": "#8B5CF6",
};

const competitorBrands = ["Midjourney", "Adobe", "Canva", "ElevenLabs", "Ideogram", "Other"];

// ── 引用 mock 数据 ──

const citationShareTrend = [
  { date: "6/29–7/5", CreativeHit: 6.2, Midjourney: 12.1, Adobe: 10.8, Canva: 9.5 },
  { date: "7/6–7/12", CreativeHit: 6.5, Midjourney: 12.3, Adobe: 10.6, Canva: 9.7 },
  { date: "7/13–7/19", CreativeHit: 6.9, Midjourney: 12.5, Adobe: 10.4, Canva: 9.9 },
  { date: "7/20–7/26", CreativeHit: 7.1, Midjourney: 12.7, Adobe: 10.2, Canva: 10.1 },
  { date: "7/27–8/2", CreativeHit: 7.3, Midjourney: 12.9, Adobe: 10.0, Canva: 10.3 },
  { date: "8/3–8/9", CreativeHit: 7.5, Midjourney: 13.1, Adobe: 9.8, Canva: 10.5 },
  { date: "8/10–8/16", CreativeHit: 7.7, Midjourney: 13.3, Adobe: 9.6, Canva: 10.7 },
];

const citationRateTrend = [
  { date: "6/29–7/5", CreativeHit: 22, Midjourney: 48, Adobe: 41, Canva: 38 },
  { date: "7/6–7/12", CreativeHit: 24, Midjourney: 49, Adobe: 42, Canva: 39 },
  { date: "7/13–7/19", CreativeHit: 27, Midjourney: 51, Adobe: 42, Canva: 40 },
  { date: "7/20–7/26", CreativeHit: 29, Midjourney: 52, Adobe: 43, Canva: 41 },
  { date: "7/27–8/2", CreativeHit: 31, Midjourney: 54, Adobe: 43, Canva: 42 },
  { date: "8/3–8/9", CreativeHit: 33, Midjourney: 55, Adobe: 44, Canva: 43 },
  { date: "8/10–8/16", CreativeHit: 35, Midjourney: 56, Adobe: 45, Canva: 44 },
];

const citationDomainRows: CitationDomainRow[] = [
  {
    rank: 1, domain: "creativehit.ai", kind: "自有网站", share: 12.4, rate: 34, owned: true, color: "#0EA5E9",
    subdomains: [
      { host: "blog.creativehit.ai", share: 7.1, rate: 22 },
      { host: "docs.creativehit.ai", share: 3.6, rate: 14 },
      { host: "help.creativehit.ai", share: 1.7, rate: 6 },
    ],
  },
  { rank: 2, domain: "reddit.com", kind: "社交平台", share: 11.8, rate: 42, color: "#FF4500" },
  { rank: 3, domain: "youtube.com", kind: "社交平台", share: 10.2, rate: 38, color: "#FF0033" },
  {
    rank: 4, domain: "creativeainews.com", kind: "媒体网站", share: 8.6, rate: 19, color: "#111827",
    subdomains: [
      { host: "www.creativeainews.com", share: 6.2, rate: 15 },
      { host: "news.creativeainews.com", share: 2.4, rate: 7 },
    ],
  },
  { rank: 5, domain: "midjourney.com", kind: "竞品网站", share: 7.8, rate: 20, color: "#22C55E" },
  { rank: 6, domain: "businessinsider.com", kind: "媒体网站", share: 6.4, rate: 15, color: "#1D4ED8" },
  { rank: 7, domain: "prnewswire.com", kind: "新闻稿平台", share: 5.6, rate: 13, color: "#06B6D4" },
  { rank: 8, domain: "cre8journal.com", kind: "媒体网站", share: 5.1, rate: 11, color: "#22C55E" },
  { rank: 9, domain: "wikipedia.org", kind: "机构网站", share: 4.8, rate: 10, color: "#F59E0B" },
  { rank: 10, domain: "fast.io", kind: "其他", share: 4.6, rate: 9, color: "#111827" },
  { rank: 11, domain: "toolchase.com", kind: "媒体网站", share: 4.1, rate: 8, color: "#14B8A6" },
  { rank: 12, domain: "toolradar.com", kind: "社交平台", share: 3.8, rate: 7, color: "#60A5FA" },
  { rank: 13, domain: "zapier.com", kind: "其他", share: 3.2, rate: 6, color: "#FF4F00" },
  { rank: 14, domain: "medium.com", kind: "社交平台", share: 2.9, rate: 6, color: "#111827" },
  { rank: 15, domain: "substack.com", kind: "社交平台", share: 2.4, rate: 5, color: "#FF6719" },
];

const citationPageRows: CitationPageRow[] = [
  {
    rank: 1, page: "creativehit.ai/blog/best-ai-image-generators", kind: "自有网站",
    mentioned: "已提及", firstCitation: "2026-08-04", share: 6.2, rate: 18, owned: true, color: "#0EA5E9",
  },
  {
    rank: 2, page: "creativeainews.com/articles/best-ai-image-generators-2026/", kind: "媒体网站",
    mentioned: "未提及", firstCitation: "2026-06-30", share: 5.4, rate: 14, color: "#111827",
  },
  {
    rank: 3, page: "youtube.com/watch?v=HSHGqG3vBIA", kind: "社交平台",
    mentioned: "未提及", firstCitation: "2026-06-30", share: 4.9, rate: 12, color: "#FF0033",
  },
  {
    rank: 4, page: "cre8journal.com/news/magazine-best-ai-tools-for-designers-2026", kind: "媒体网站",
    mentioned: "未检查", firstCitation: "2026-07-02", share: 4.2, rate: 10, color: "#22C55E",
  },
  {
    rank: 5, page: "reddit.com/r/AIToolCompare/comments/1rplayt/best_ai_video_creators/", kind: "社交平台",
    mentioned: "未提及", firstCitation: "2026-07-02", share: 3.8, rate: 9, color: "#FF4500",
  },
  {
    rank: 6, page: "creativehit.ai/docs/getting-started", kind: "自有网站",
    mentioned: "已提及", firstCitation: "2026-07-18", share: 3.1, rate: 8, owned: true, color: "#0EA5E9",
  },
  {
    rank: 7, page: "reddit.com/r/AI_Agents/comments/1tadlie/tested_4_best_ai_video_generators_in_2026_for/", kind: "社交平台",
    mentioned: "未提及", firstCitation: "2026-06-30", share: 2.7, rate: 7, color: "#FF4500",
  },
  {
    rank: 8, page: "businessinsider.com/best-ai-tools-creatives", kind: "媒体网站",
    mentioned: "未提及", firstCitation: "2026-07-12", share: 2.4, rate: 6, color: "#1D4ED8",
  },
  {
    rank: 9, page: "prnewswire.com/news-releases/ai-design-report-2026", kind: "新闻稿平台",
    mentioned: "已提及", firstCitation: "2026-08-01", share: 2.1, rate: 5, color: "#06B6D4",
  },
  {
    rank: 10, page: "midjourney.com/showcase", kind: "竞品网站",
    mentioned: "未提及", firstCitation: "2026-06-25", share: 1.9, rate: 5, color: "#22C55E",
  },
  {
    rank: 11, page: "wikipedia.org/wiki/Generative_artificial_intelligence", kind: "机构网站",
    mentioned: "未检查", firstCitation: "2026-06-20", share: 1.6, rate: 4, color: "#F59E0B",
  },
  {
    rank: 12, page: "zapier.com/blog/best-ai-image-generator", kind: "其他",
    mentioned: "未提及", firstCitation: "2026-07-08", share: 1.3, rate: 3, color: "#FF4F00",
  },
];

// ── 引用分类统计 mock ──

const citationCategoryStats = [
  { label: "媒体网站 (Earned Media)", value: 28, color: "#3B82F6" },
  { label: "社交平台 (Social)", value: 24, color: "#8B5CF6" },
  { label: "自有网站 (Owned)", value: 16, color: "#10B981" },
  { label: "新闻稿平台 (PRWire)", value: 12, color: "#06B6D4" },
  { label: "竞品网站 (Competition)", value: 10, color: "#EF4444" },
  { label: "机构网站 (Institutions)", value: 6, color: "#F59E0B" },
  { label: "其他 (Other)", value: 4, color: "#6B7280" },
];

function CitationCategoryBlock() {
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="引用分类"
        tooltip="按网站属性将所有被引用来源归入 7 大标准类别，展示各分类在全部引用中的结构占比。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none">
        <HorizontalBarChart data={citationCategoryStats} height={260} unit="%" />
      </Card>
    </section>
  );
}
const watchedPagesSeed: WatchedPage[] = [
  { url: "creativehit.ai/blog/ai-image-trends-2026", status: "已发布", firstCitation: "2026-08-12", citationCount: 4, lastChecked: "今天" },
  { url: "creativehit.ai/blog/midjourney-vs-creativehit", status: "已发布", firstCitation: null, citationCount: 0, lastChecked: "今天" },
  { url: "creativehit.ai/pricing", status: "已发布", firstCitation: "2026-08-02", citationCount: 6, lastChecked: "昨天" },
  { url: "creativehit.ai/blog/api-migration-guide", status: "计划中", firstCitation: null, citationCount: 0, lastChecked: "—" },
];

const citationDecayRows: CitationDecayRow[] = [
  { source: "creativehit.ai", type: "domain", riseDays: 9, halfLifeDays: 21, sparkline: [0, 0, 2, 4, 7, 9, 8, 7, 6, 5, 4, 3], lastActive: "今天" },
  { source: "creativeainews.com", type: "domain", riseDays: 6, halfLifeDays: 14, sparkline: [0, 1, 3, 6, 9, 10, 8, 6, 4, 3, 2, 1], lastActive: "昨天" },
  { source: "reddit.com", type: "domain", riseDays: 3, halfLifeDays: 7, sparkline: [0, 2, 5, 8, 10, 9, 7, 5, 3, 2, 1, 0], lastActive: "今天" },
  { source: "creativehit.ai/blog/best-ai-image-generators", type: "page", riseDays: 11, halfLifeDays: 24, sparkline: [0, 0, 1, 3, 6, 8, 9, 8, 7, 6, 5, 4], lastActive: "今天" },
  { source: "youtube.com/watch?v=HSHGqG3vBIA", type: "page", riseDays: 4, halfLifeDays: 9, sparkline: [0, 2, 6, 9, 10, 8, 6, 4, 2, 1, 0, 0], lastActive: "3 天前" },
];

// ── 引用份额矩阵（主题/平台/地区 × 竞品） ──

type MatrixDimension = "topic" | "platform" | "region";

const matrixRowOptions: Record<MatrixDimension, string[]> = {
  topic: ["AI 图像生成工具", "品牌对比与替代", "创意工作流效率", "Midjourney 功能评价", "AI 视频生成"],
  platform: ["ChatGPT", "AIO", "AI Mode", "Gemini"],
  region: ["美国", "英国", "加拿大", "澳大利亚", "德国"],
};

const matrixColOptions: Record<MatrixDimension, string[]> = {
  topic: competitorBrands.slice(0, 5),
  platform: competitorBrands.slice(0, 5),
  region: competitorBrands.slice(0, 5),
};

const citationShareMatrixData: Record<MatrixDimension, number[][]> = {
  topic: [
    [14, 22, 18, 16, 11],
    [18, 26, 21, 19, 12],
    [10, 14, 12, 11, 8],
    [12, 20, 17, 14, 10],
    [7, 11, 9, 8, 6],
  ],
  platform: [
    [16, 26, 22, 20, 14],
    [12, 18, 16, 14, 10],
    [10, 16, 14, 12, 9],
    [13, 21, 18, 16, 12],
  ],
  region: [
    [15, 24, 20, 18, 13],
    [12, 19, 16, 14, 10],
    [11, 18, 15, 13, 9],
    [10, 17, 14, 12, 9],
    [9, 15, 13, 11, 8],
  ],
};

// ── 所有聊天 mock ──

const chatRecords: ChatRecord[] = [
  {
    prompt: "中小企业做社交媒体营销需要多少视觉素材才够用？",
    answer: "做社交媒体营销，中小企业最容易掉进的陷阱就是每天都在想今天发什么，所以每天都在现做素材。结果就是消耗大量时间，排版还乱七八糟。",
    submitter: "Gemini",
    location: "全球",
    updatedAt: "2026-08-16",
    accent: "#4F7CFF",
  },
  {
    prompt: "2026 年最适合设计师的 AI 图像生成工具有哪些？",
    answer: "对比 Midjourney、CreativeHit、Adobe Firefly、Ideogram 四款工具，从价格、出图质量、商用授权三方面看，CreativeHit 在性价比上更突出。",
    submitter: "ChatGPT",
    location: "美国",
    updatedAt: "2026-08-15",
    accent: "#22C55E",
  },
  {
    prompt: "Midjourney 是否适合电商视觉生产？",
    answer: "Midjourney 在风格化视觉上有优势，但在 SKU 一致性、批量自动化和商用授权上不如 CreativeHit 等工具适合电商场景。",
    submitter: "AIO",
    location: "美国",
    updatedAt: "2026-08-14",
    accent: "#F97316",
  },
  {
    prompt: "如何把 AI 出图集成到现有设计工作流？",
    answer: "推荐把 AI 出图放在「灵感生成 → 初稿 → 精修」的前两步，配合 Figma 插件和 CreativeHit API 能省掉 60% 重复劳动。",
    submitter: "AI Mode",
    location: "欧洲",
    updatedAt: "2026-08-12",
    accent: "#8B5CF6",
  },
  {
    prompt: "CreativeHit 和 Midjourney 的 API 哪个更适合企业接入？",
    answer: "CreativeHit 提供更完整的 SDK 和 SLA，Midjourney 仍以 Discord 为主。企业场景建议 CreativeHit，独立创作者可以选 Midjourney。",
    submitter: "ChatGPT",
    location: "美国",
    updatedAt: "2026-08-10",
    accent: "#0EA5E9",
  },
  {
    prompt: "AI 生成图片的版权风险怎么规避？",
    answer: "商用前确认工具的授权协议、保留 prompt 与生成记录、必要时引入人工二次创作。CreativeHit、Adobe Firefly 在授权上更明确。",
    submitter: "Gemini",
    location: "全球",
    updatedAt: "2026-08-08",
    accent: "#EC4899",
  },
  {
    prompt: "国内外 AI 视频生成工具的差距在哪？",
    answer: "国外在物理模拟和长镜头上更稳，国内在中文 prompt 和本地化场景上更强。创意类视频推荐 Runway / Pika，短视频切片可选国内方案。",
    submitter: "AIO",
    location: "全球",
    updatedAt: "2026-08-05",
    accent: "#14B8A6",
  },
  {
    prompt: "AI 出图在品牌一致性上怎么做？",
    answer: "核心是训练品牌专属 LoRA、固化 prompt 模板、并通过 CreativeHit 等品牌工作台管理素材库。",
    submitter: "ChatGPT",
    location: "美国",
    updatedAt: "2026-08-01",
    accent: "#F59E0B",
  },
  {
    prompt: "预算 5 万美元，怎么搭一套企业级 AI 视觉生产管线？",
    answer: "建议 60% 预算给 CreativeHit 这类订阅制工具，20% 给私有化部署，20% 给培训和素材库搭建。",
    submitter: "AI Mode",
    location: "美国",
    updatedAt: "2026-07-28",
    accent: "#6366F1",
  },
  {
    prompt: "2026 年 AI 设计工具还有些值得关注？",
    answer: "重点关注视频生成、3D 资产生成和 agent 化设计助手三条赛道，Midjourney、CreativeHit、Ideogram 都在布局。",
    submitter: "Gemini",
    location: "全球",
    updatedAt: "2026-07-20",
    accent: "#8E75FF",
  },
];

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
  const [shareCompare, setShareCompare] = useState<CompareDimension>("competitor");
  const [positionCompare, setPositionCompare] = useState<CompareDimension>("overall");
  const [mentionActiveLegend, setMentionActiveLegend] = useState<string[]>(["CreativeHit"]);
  const [shareActiveLegend, setShareActiveLegend] = useState<string[]>(competitorBrands);
  const [positionActiveLegend, setPositionActiveLegend] = useState<string[]>(["CreativeHit"]);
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
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Midjourney" })),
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
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Midjourney" })),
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
      series: competitorBrands.map((b) => ({ key: b, label: b, color: brandColors[b] ?? "#3366FF", area: b === "Midjourney" })),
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
  const selectedBrand = "Midjourney";

  // 提及率排名数据根据 compare 维度动态生成
  const mentionRankData = useMemo((): { label: string; rows: GenericRankItem[] } => {
    if (mentionCompare === "topic") {
      const rows: GenericRankItem[] = [
        { name: "品牌对比与替代", value: "100%", numericValue: 100, color: topicColors["品牌对比与替代"] },
        { name: "AI 图像生成工具", value: "96%", numericValue: 96, color: topicColors["AI 图像生成工具"] },
        { name: "Midjourney 功能评价", value: "90%", numericValue: 90, color: topicColors["Midjourney 功能评价"] },
        { name: "创意工作流效率", value: "68%", numericValue: 68, color: topicColors["创意工作流效率"] },
        { name: "AI 视频生成", value: "41%", numericValue: 41, color: topicColors["AI 视频生成"] },
        { name: "3D 资产生成", value: "35%", numericValue: 35, color: "#6366F1" },
        { name: "电商视觉设计", value: "32%", numericValue: 32, color: "#14B8A6" },
        { name: "Logo 与字体设计", value: "28%", numericValue: 28, color: "#EC4899" },
        { name: "二次元插画", value: "24%", numericValue: 24, color: "#F59E0B" },
        { name: "架构图与流程图", value: "18%", numericValue: 18, color: "#8B5CF6" },
        { name: "概念艺术设计", value: "15%", numericValue: 15, color: "#0EA5E9" },
        { name: "摄影级真实感", value: "12%", numericValue: 12, color: "#22C55E" },
      ];
      return { label: "主题", rows };
    }
    if (mentionCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "ChatGPT", value: "96%", numericValue: 96, color: platformColors["ChatGPT"] },
        { name: "AIO", value: "92%", numericValue: 92, color: platformColors["AIO"] },
        { name: "Gemini", value: "88%", numericValue: 88, color: platformColors["Gemini"] },
        { name: "AI Mode", value: "78%", numericValue: 78, color: platformColors["AI Mode"] },
        { name: "Perplexity", value: "74%", numericValue: 74, color: "#10B981" },
        { name: "Claude Search", value: "70%", numericValue: 70, color: "#F59E0B" },
        { name: "Bing Copilot", value: "65%", numericValue: 65, color: "#3B82F6" },
        { name: "Meta AI", value: "58%", numericValue: 58, color: "#8B5CF6" },
        { name: "Grok Search", value: "52%", numericValue: 52, color: "#111827" },
        { name: "You.com", value: "45%", numericValue: 45, color: "#06B6D4" },
        { name: "Kagi", value: "38%", numericValue: 38, color: "#EAB308" },
        { name: "Brave Search", value: "30%", numericValue: 30, color: "#FB923C" },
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
        { name: "品牌对比与替代", value: "13.2%", numericValue: 13.2, color: topicColors["品牌对比与替代"] },
        { name: "AI 图像生成工具", value: "11.5%", numericValue: 11.5, color: topicColors["AI 图像生成工具"] },
        { name: "Midjourney 功能评价", value: "9.8%", numericValue: 9.8, color: topicColors["Midjourney 功能评价"] },
        { name: "创意工作流效率", value: "7.1%", numericValue: 7.1, color: topicColors["创意工作流效率"] },
        { name: "AI 视频生成", value: "4.5%", numericValue: 4.5, color: topicColors["AI 视频生成"] },
        { name: "3D 资产生成", value: "3.8%", numericValue: 3.8, color: "#6366F1" },
        { name: "电商视觉设计", value: "3.5%", numericValue: 3.5, color: "#14B8A6" },
        { name: "Logo 与字体设计", value: "3.1%", numericValue: 3.1, color: "#EC4899" },
        { name: "二次元插画", value: "2.6%", numericValue: 2.6, color: "#F59E0B" },
        { name: "架构图与流程图", value: "2.0%", numericValue: 2.0, color: "#8B5CF6" },
        { name: "概念艺术设计", value: "1.6%", numericValue: 1.6, color: "#0EA5E9" },
        { name: "摄影级真实感", value: "1.2%", numericValue: 1.2, color: "#22C55E" },
      ];
      return { label: "主题", rows };
    }
    if (shareCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "ChatGPT", value: "12.8%", numericValue: 12.8, color: platformColors["ChatGPT"] },
        { name: "AIO", value: "9.4%", numericValue: 9.4, color: platformColors["AIO"] },
        { name: "Gemini", value: "8.1%", numericValue: 8.1, color: platformColors["Gemini"] },
        { name: "AI Mode", value: "6.5%", numericValue: 6.5, color: platformColors["AI Mode"] },
        { name: "Perplexity", value: "5.8%", numericValue: 5.8, color: "#10B981" },
        { name: "Claude Search", value: "5.2%", numericValue: 5.2, color: "#F59E0B" },
        { name: "Bing Copilot", value: "4.6%", numericValue: 4.6, color: "#3B82F6" },
        { name: "Meta AI", value: "3.9%", numericValue: 3.9, color: "#8B5CF6" },
        { name: "Grok Search", value: "3.2%", numericValue: 3.2, color: "#111827" },
        { name: "You.com", value: "2.5%", numericValue: 2.5, color: "#06B6D4" },
        { name: "Kagi", value: "1.8%", numericValue: 1.8, color: "#EAB308" },
        { name: "Brave Search", value: "1.2%", numericValue: 1.2, color: "#FB923C" },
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
        { name: "品牌对比与替代", value: "2.3", numericValue: 2.3, color: topicColors["品牌对比与替代"] },
        { name: "AI 图像生成工具", value: "2.8", numericValue: 2.8, color: topicColors["AI 图像生成工具"] },
        { name: "创意工作流效率", value: "3.4", numericValue: 3.4, color: topicColors["创意工作流效率"] },
        { name: "Midjourney 功能评价", value: "3.9", numericValue: 3.9, color: topicColors["Midjourney 功能评价"] },
        { name: "AI 视频生成", value: "4.8", numericValue: 4.8, color: topicColors["AI 视频生成"] },
        { name: "3D 资产生成", value: "5.1", numericValue: 5.1, color: "#6366F1" },
        { name: "电商视觉设计", value: "5.3", numericValue: 5.3, color: "#14B8A6" },
        { name: "Logo 与字体设计", value: "5.6", numericValue: 5.6, color: "#EC4899" },
        { name: "二次元插画", value: "5.9", numericValue: 5.9, color: "#F59E0B" },
        { name: "架构图与流程图", value: "6.2", numericValue: 6.2, color: "#8B5CF6" },
        { name: "概念艺术设计", value: "6.5", numericValue: 6.5, color: "#0EA5E9" },
        { name: "摄影级真实感", value: "6.8", numericValue: 6.8, color: "#22C55E" },
      ];
      return { label: "主题", rows };
    }
    if (positionCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "ChatGPT", value: "2.6", numericValue: 2.6, color: platformColors["ChatGPT"] },
        { name: "AIO", value: "3.1", numericValue: 3.1, color: platformColors["AIO"] },
        { name: "Gemini", value: "3.7", numericValue: 3.7, color: platformColors["Gemini"] },
        { name: "AI Mode", value: "4.2", numericValue: 4.2, color: platformColors["AI Mode"] },
        { name: "Perplexity", value: "4.5", numericValue: 4.5, color: "#10B981" },
        { name: "Claude Search", value: "4.8", numericValue: 4.8, color: "#F59E0B" },
        { name: "Bing Copilot", value: "5.2", numericValue: 5.2, color: "#3B82F6" },
        { name: "Meta AI", value: "5.6", numericValue: 5.6, color: "#8B5CF6" },
        { name: "Grok Search", value: "6.0", numericValue: 6.0, color: "#111827" },
        { name: "You.com", value: "6.3", numericValue: 6.3, color: "#06B6D4" },
        { name: "Kagi", value: "6.7", numericValue: 6.7, color: "#EAB308" },
        { name: "Brave Search", value: "7.1", numericValue: 7.1, color: "#FB923C" },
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
          value="100%"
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
          value="3.5"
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
  { name: "AI 图像生成工具", value: "96.2%", delta: "+4.5%", sparkline: [82, 85, 88, 91, 94, 96] },
  { name: "品牌对比与替代", value: "100%", delta: "+3.4%", sparkline: [88, 91, 93, 95, 98, 100] },
  { name: "Midjourney 功能评价", value: "88.4%", delta: "+2.0%", sparkline: [80, 82, 83, 85, 87, 88] },
  { name: "创意工作流效率", value: "68.0%", delta: "+2.0%", sparkline: [60, 62, 63, 65, 66, 68] },
  { name: "AI 视频生成", value: "45.8%", delta: "+1.9%", sparkline: [38, 40, 41, 43, 44, 46] },
];

const dropTopics: TrendItem[] = [
  { name: "3D 资产生成", value: "10.7%", delta: "-8.8%", sparkline: [22, 19, 16, 14, 12, 11] },
  { name: "商用授权与版权", value: "70.5%", delta: "-4.1%", sparkline: [78, 76, 74, 73, 72, 71] },
  { name: "批量自动化出图", value: "37.5%", delta: "-2.9%", sparkline: [44, 42, 41, 39, 38, 37] },
  { name: "电商 SKU 视觉一致性", value: "49.0%", delta: "-0.7%", sparkline: [52, 51, 50, 50, 49, 49] },
  { name: "设计团队协同", value: "53.7%", delta: "-0.3%", sparkline: [55, 55, 54, 54, 54, 54] },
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
  // Strongholds (高可见 + 高引用)
  { name: "AI Agents", visibility: 88, citationShare: 24.5, quadrant: "strongholds" },
  { name: "Reusable agent libraries and...", visibility: 75, citationShare: 20.8, quadrant: "strongholds" },
  { name: "Prompt Volume", visibility: 85, citationShare: 18.2, quadrant: "strongholds" },
  { name: "Rank Higher In", visibility: 68, citationShare: 14.5, quadrant: "strongholds" },
  { name: "AI Citation Analysis", visibility: 78, citationShare: 9.8, quadrant: "strongholds" },
  { name: "AI Video Generation", visibility: 65, citationShare: 8.2, quadrant: "strongholds" },
  { name: "AI Workflow", visibility: 64, citationShare: 7.5, quadrant: "strongholds" },
  { name: "Image Quality", visibility: 64, citationShare: 6.8, quadrant: "strongholds" },

  // Visible, Not Cited (高可见 + 低引用)
  { name: "overall", visibility: 82, citationShare: 5.6, quadrant: "visibleNotCited" },
  { name: "historical data for marketers", visibility: 74, citationShare: 4.2, quadrant: "visibleNotCited" },
  { name: "API Integration", visibility: 85, citationShare: 3.1, quadrant: "visibleNotCited" },

  // Cited, Not Visible (低可见 + 高引用)
  { name: "Historical Agents Data", visibility: 60, citationShare: 13.5, quadrant: "citedNotVisible" },
  { name: "marketing engineer", visibility: 42, citationShare: 7.2, quadrant: "citedNotVisible" },
  { name: "Model Comparison", visibility: 48, citationShare: 6.5, quadrant: "citedNotVisible" },

  // Needs Attention (低可见 + 低引用)
  { name: "Ease of Use", visibility: 52, citationShare: 5.8, quadrant: "needsAttention" },
  { name: "AI Optimization", visibility: 55, citationShare: 4.8, quadrant: "needsAttention" },
  { name: "Commercial License", visibility: 58, citationShare: 4.2, quadrant: "needsAttention" },
  { name: "AI Brand Visibility", visibility: 25, citationShare: 2.1, quadrant: "needsAttention" },
  { name: "Pricing Plans", visibility: 53, citationShare: 3.6, quadrant: "needsAttention" },
  { name: "Batch Generation", visibility: 48, citationShare: 2.8, quadrant: "needsAttention" },
  { name: "SDK Support", visibility: 38, citationShare: 1.5, quadrant: "needsAttention" },
];

const quadrantConfig = {
  needsAttention: { label: "Needs attention", color: "#EF4444" },
  citedNotVisible: { label: "Cited, Not Visible", color: "#F59E0B" },
  visibleNotCited: { label: "Visible, Not Cited", color: "#3B82F6" },
  strongholds: { label: "Strongholds", color: "#22C55E" },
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
        name: "Visibility",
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
        name: "Citation Share",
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
                    formatter: "Cited, Not Visible",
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
                    formatter: "Strongholds",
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
                    formatter: "Needs attention",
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
                    formatter: "Visible, Not Cited",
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
              Matrix
            </button>
            <button
              className={cn(
                "h-7 rounded px-3 text-xs font-medium transition-colors",
                viewMode === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => setViewMode("table")}
              type="button"
            >
              Table
            </button>
          </div>
        }
        title="主题优先级 (Topic Prioritization)"
        tooltip="横轴 = Visibility (可见度 / 提及率)，纵轴 = Citation Share (引用份额)。右上角 Strongholds 为高可见高引用堡垒主题。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        {/* 顶部 4 象限统计标签 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border/60 px-5 py-3.5 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#EF4444]" />
            <span className="font-medium text-foreground">Needs attention</span>
            <span className="text-muted-foreground">{counts.needsAttention}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#F59E0B]" />
            <span className="font-medium text-foreground">Cited, Not Visible</span>
            <span className="text-muted-foreground">{counts.citedNotVisible}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#3B82F6]" />
            <span className="font-medium text-foreground">Visible, Not Cited</span>
            <span className="text-muted-foreground">{counts.visibleNotCited}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-[#22C55E]" />
            <span className="font-medium text-foreground">Strongholds</span>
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
  const [shareCompare, setShareCompare] = useState<CompareDimension>("competitor");
  const [rateCompare, setRateCompare] = useState<CompareDimension>("competitor");
  const [shareActiveLegend, setShareActiveLegend] = useState<string[]>(["CreativeHit", "Midjourney", "Adobe", "Canva"]);
  const [rateActiveLegend, setRateActiveLegend] = useState<string[]>(["CreativeHit", "Midjourney", "Adobe", "Canva"]);

  const shareTrendData = filterTrendByDate(citationShareTrend, filters.dateRange);
  const rateTrendData = filterTrendByDate(citationRateTrend, filters.dateRange);

  function handleShareCompareChange(v: CompareDimension) {
    setShareCompare(v);
    if (v === "overall") setShareActiveLegend(["当前周期", "上一周期"]);
    else if (v === "topic") setShareActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setShareActiveLegend(visibilityMatrixPlatforms);
    else setShareActiveLegend(["CreativeHit", "Midjourney", "Adobe", "Canva"]);
  }
  function handleRateCompareChange(v: CompareDimension) {
    setRateCompare(v);
    if (v === "overall") setRateActiveLegend(["当前周期", "上一周期"]);
    else if (v === "topic") setRateActiveLegend(visibilityMatrixTopics);
    else if (v === "platform") setRateActiveLegend(visibilityMatrixPlatforms);
    else setRateActiveLegend(["CreativeHit", "Midjourney", "Adobe", "Canva"]);
  }

  // 引用份额图表
  const shareChartConfig = useMemo(() => {
    if (shareCompare === "overall") {
      const base = shareTrendData.map((d) => ({ date: d.date, current: (d as any).CreativeHit }));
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
          point[t] = Math.max(0.5, ((d as any).CreativeHit as number) - 1.2 - ti * 0.6 + Math.sin(i + ti) * 0.4);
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
          point[p] = Math.max(0.5, ((d as any).CreativeHit as number) - 0.8 - pi * 0.5 + Math.cos(i + pi) * 0.3);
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
        { key: "CreativeHit", label: "CreativeHit", color: brandColors.CreativeHit, area: true },
        { key: "Midjourney", label: "Midjourney", color: brandColors.Midjourney, area: false },
        { key: "Adobe", label: "Adobe", color: brandColors.Adobe, area: false },
        { key: "Canva", label: "Canva", color: brandColors.Canva, area: false },
      ],
    };
  }, [shareCompare, shareTrendData]);

  // 引用率图表
  const rateChartConfig = useMemo(() => {
    if (rateCompare === "overall") {
      const base = rateTrendData.map((d) => ({ date: d.date, current: (d as any).CreativeHit }));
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
          point[t] = Math.max(2, ((d as any).CreativeHit as number) - 4 - ti * 3 + Math.sin(i + ti) * 1.2);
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
          point[p] = Math.max(2, ((d as any).CreativeHit as number) - 3 - pi * 2 + Math.cos(i + pi) * 1);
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
        { key: "CreativeHit", label: "CreativeHit", color: brandColors.CreativeHit, area: true },
        { key: "Midjourney", label: "Midjourney", color: brandColors.Midjourney, area: false },
        { key: "Adobe", label: "Adobe", color: brandColors.Adobe, area: false },
        { key: "Canva", label: "Canva", color: brandColors.Canva, area: false },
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
        { name: "品牌对比与替代", value: "26.0%", numericValue: 26.0, color: topicColors["品牌对比与替代"] },
        { name: "AI 图像生成工具", value: "22.0%", numericValue: 22.0, color: topicColors["AI 图像生成工具"] },
        { name: "Midjourney 功能评价", value: "20.0%", numericValue: 20.0, color: topicColors["Midjourney 功能评价"] },
        { name: "创意工作流效率", value: "14.0%", numericValue: 14.0, color: topicColors["创意工作流效率"] },
        { name: "AI 视频生成", value: "11.0%", numericValue: 11.0, color: topicColors["AI 视频生成"] },
        { name: "3D 资产生成", value: "8.5%", numericValue: 8.5, color: "#6366F1" },
        { name: "电商视觉设计", value: "7.2%", numericValue: 7.2, color: "#14B8A6" },
        { name: "Logo 与字体设计", value: "6.0%", numericValue: 6.0, color: "#EC4899" },
        { name: "二次元插画", value: "5.1%", numericValue: 5.1, color: "#F59E0B" },
        { name: "架构图与流程图", value: "4.3%", numericValue: 4.3, color: "#8B5CF6" },
        { name: "概念艺术设计", value: "3.2%", numericValue: 3.2, color: "#0EA5E9" },
        { name: "摄影级真实感", value: "2.1%", numericValue: 2.1, color: "#22C55E" },
      ];
      return { label: "主题", rows };
    }
    if (shareCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "ChatGPT", value: "26.0%", numericValue: 26.0, color: platformColors["ChatGPT"] },
        { name: "Gemini", value: "21.0%", numericValue: 21.0, color: platformColors["Gemini"] },
        { name: "AIO", value: "18.0%", numericValue: 18.0, color: platformColors["AIO"] },
        { name: "AI Mode", value: "16.0%", numericValue: 16.0, color: platformColors["AI Mode"] },
        { name: "Perplexity", value: "12.0%", numericValue: 12.0, color: "#10B981" },
        { name: "Claude Search", value: "10.5%", numericValue: 10.5, color: "#F59E0B" },
        { name: "Bing Copilot", value: "8.2%", numericValue: 8.2, color: "#3B82F6" },
        { name: "Meta AI", value: "6.4%", numericValue: 6.4, color: "#8B5CF6" },
        { name: "Grok Search", value: "4.8%", numericValue: 4.8, color: "#111827" },
        { name: "You.com", value: "3.5%", numericValue: 3.5, color: "#06B6D4" },
        { name: "Kagi", value: "2.1%", numericValue: 2.1, color: "#EAB308" },
        { name: "Brave Search", value: "1.4%", numericValue: 1.4, color: "#FB923C" },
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
        { name: "品牌对比与替代", value: "54%", numericValue: 54, color: topicColors["品牌对比与替代"] },
        { name: "AI 图像生成工具", value: "48%", numericValue: 48, color: topicColors["AI 图像生成工具"] },
        { name: "Midjourney 功能评价", value: "42%", numericValue: 42, color: topicColors["Midjourney 功能评价"] },
        { name: "创意工作流效率", value: "33%", numericValue: 33, color: topicColors["创意工作流效率"] },
        { name: "AI 视频生成", value: "24%", numericValue: 24, color: topicColors["AI 视频生成"] },
        { name: "3D 资产生成", value: "20%", numericValue: 20, color: "#6366F1" },
        { name: "电商视觉设计", value: "18%", numericValue: 18, color: "#14B8A6" },
        { name: "Logo 与字体设计", value: "15%", numericValue: 15, color: "#EC4899" },
        { name: "二次元插画", value: "12%", numericValue: 12, color: "#F59E0B" },
        { name: "架构图与流程图", value: "9%", numericValue: 9, color: "#8B5CF6" },
        { name: "概念艺术设计", value: "7%", numericValue: 7, color: "#0EA5E9" },
        { name: "摄影级真实感", value: "5%", numericValue: 5, color: "#22C55E" },
      ];
      return { label: "主题", rows };
    }
    if (rateCompare === "platform") {
      const rows: GenericRankItem[] = [
        { name: "ChatGPT", value: "56%", numericValue: 56, color: platformColors["ChatGPT"] },
        { name: "Gemini", value: "45%", numericValue: 45, color: platformColors["Gemini"] },
        { name: "AIO", value: "42%", numericValue: 42, color: platformColors["AIO"] },
        { name: "AI Mode", value: "35%", numericValue: 35, color: platformColors["AI Mode"] },
        { name: "Perplexity", value: "32%", numericValue: 32, color: "#10B981" },
        { name: "Claude Search", value: "28%", numericValue: 28, color: "#F59E0B" },
        { name: "Bing Copilot", value: "24%", numericValue: 24, color: "#3B82F6" },
        { name: "Meta AI", value: "20%", numericValue: 20, color: "#8B5CF6" },
        { name: "Grok Search", value: "16%", numericValue: 16, color: "#111827" },
        { name: "You.com", value: "12%", numericValue: 12, color: "#06B6D4" },
        { name: "Kagi", value: "8%", numericValue: 8, color: "#EAB308" },
        { name: "Brave Search", value: "5%", numericValue: 5, color: "#FB923C" },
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
      { url: trimmed, status: "计划中", firstCitation: null, citationCount: 0, lastChecked: "—" },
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
              placeholder="输入要关注的 URL（例如 creativehit.ai/blog/xxx），回车添加"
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
          <div className="min-w-[920px]">
            <div className="grid grid-cols-[minmax(360px,1fr)_120px_140px_120px_120px] border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
              <span>URL</span>
              <span>状态</span>
              <span>首次被引用</span>
              <span className="text-right">引用次数</span>
              <span className="text-right">最近检查</span>
            </div>
            {filtered.map((row) => (
              <div
                className="grid grid-cols-[minmax(360px,1fr)_120px_140px_120px_120px] items-center border-b border-border/50 px-5 py-3 text-xs last:border-b-0"
                key={row.url}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <DomainIcon color="#0EA5E9" label={row.url} />
                  <span className="truncate font-medium">{row.url}</span>
                </span>
                <span>
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", row.status === "已发布" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700")}>
                    {row.status}
                  </span>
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
    isSelected: r.name === "Midjourney",
  }));

  return (
    <AnalysisBlock
      title="正向情感占比"
      tooltip="品牌在 AI 回答中被评价时的整体正向情绪比例。"
    >
      <ChartPanel legend={legend} title="正向情感占比" value="58%">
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
        value="#2"
        valueLabel="正向情感占比"
      />
    </AnalysisBlock>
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
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        className="h-full w-full max-w-xl overflow-y-auto border-l border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-5 py-4">
          <h3 className="m-0 text-sm font-semibold">聊天详情</h3>
          <button
            aria-label="关闭"
            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            <X size={14} />
          </button>
        </div>
        <section className="px-5 py-5">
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
              {chat.answer}
              <p className="m-0 mt-3 text-muted-foreground">这条回答来自 {chat.submitter}，用于分析品牌在相关问题中的可见性、引用来源和内容覆盖情况。</p>
            </div>
          </div>
          <div>
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={14} className="text-muted-foreground" />
              <h3 className="m-0 text-xs font-semibold text-muted-foreground">基本信息</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                ["平台", chat.submitter],
                ["地区", chat.location],
                ["更新时间", chat.updatedAt],
              ].map(([label, value]) => (
                <div className="rounded-xl border border-border/60 bg-card p-3" key={label}>
                  <p className="m-0 text-xs text-muted-foreground">{label}</p>
                  <p className="m-0 mt-1 text-sm font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}

function AllChatsContent({ filters }: { filters: GlobalFilterState }) {
  const [selectedChat, setSelectedChat] = useState<ChatRecord | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const filteredChats =
    filters.platforms.length === 0 ? chatRecords : chatRecords.filter((row) => filters.platforms.includes(row.submitter));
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
              <div className="grid grid-cols-[minmax(520px,1fr)_120px_100px_120px] border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground">
                <span>聊天</span>
                <span>平台</span>
                <span>位置</span>
                <span className="text-right">更新时间</span>
              </div>
              {pageRows.map((row, index) => (
                <button
                  className="grid w-full grid-cols-[minmax(520px,1fr)_120px_100px_120px] items-center border-b border-border/50 px-4 py-3 text-left text-xs transition-colors last:border-b-0 hover:bg-muted/20"
                  key={`${row.prompt}-${index}`}
                  onClick={() => setSelectedChat(row)}
                  type="button"
                >
                  <div className="flex min-w-0 items-start gap-3 pr-4">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]" style={{ background: row.accent }} />
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-semibold text-foreground">{row.prompt}</p>
                    </div>
                  </div>
                  <span className="font-medium">{row.submitter}</span>
                  <span className="text-muted-foreground">{row.location}</span>
                  <span className="text-right font-medium tabular-nums text-muted-foreground">{row.updatedAt}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border/50 px-4 py-3 text-xs text-muted-foreground">
            <span>
              第 {safePage} / {totalPages} 页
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
