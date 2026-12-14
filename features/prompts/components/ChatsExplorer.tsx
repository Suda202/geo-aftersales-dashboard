"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button, Card } from "@/ui";
import { DeltaText, mockDelta } from "@/features/shared/components/DeltaText";
import { brandRows, type BrandRow } from "@/features/brands/data/brands.mock";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { DATA_LATEST_DATE, mockTopics } from "@/features/shared/data/filter-options";
import { NO_PERSONA_VALUE } from "@/features/shared/data/personas";

/** 全局筛选里的地区/平台，未传时按全量展示。 */
/** 全局筛选（与概览共用）里会影响提示词页的部分；未传时按全量展示 */
export type ChatsScope = {
  platforms?: string[];
  regions?: string[];
  /** 主题 id（topic-1…），按 mockTopics 换成主题名 */
  topics?: string[];
  /** 标签值；其中的类型标签按提示词类型匹配 */
  tags?: string[];
  personas?: string[];
  dateRange?: { startDate: string; endDate: string };
};

/** 全局「标签」里的类型标签 → 采集数据的 diagnosticIntent */
const TAG_TO_INTENT: Record<string, string> = {
  discovery: "discovery",
  competitor: "competitor",
  evaluation: "sentiment",
  "category-awareness": "market_perception",
};

type ChatsExplorerProps = {
  scope?: ChatsScope;
  /** 页面级动作按钮，渲染在视图切换器同一行。 */
  actions?: ReactNode;
  /** 从提示词详情跳过来时，打开这条提示词的回答与品牌对比 */
  focusQid?: number | null;
  onFocusHandled?: () => void;
};

const NO_VALUES: string[] = [];

type ChatRecordBrand = {
  name: string;
  domain?: string;
  rank: number;
  target?: boolean;
};

type ChatRecordCitation = {
  title: string;
  url: string;
  host?: string;
};

type ChatSentimentClaim = {
  label: string;
  sentence: string;
};

type ChatSentimentBrand = {
  brand: string;
  pos: ChatSentimentClaim[];
  neg: ChatSentimentClaim[];
};

type ChatRecord = {
  idx: string;
  qid: number | null;
  collectedOn: string | null;
  collectedAt: string | null;
  regionCode: string;
  region: string;
  platform: string;
  accent: string;
  topic: string | null;
  intent: string | null;
  diagnosticIntent: string | null;
  tag: string | null;
  promptEn: string;
  promptZh: string;
  answerHtml: string;
  answerZhHtml: string;
  brands: ChatRecordBrand[];
  mentioned: boolean;
  rank: number | null;
  sentiment: "正向" | "负向" | "中性" | null;
  sentimentBrands: ChatSentimentBrand[];
  citations: ChatRecordCitation[];
  platformCitations: { url: string; host?: string }[];
  searchResults: string[];
  citationShare: string;
  citationOccurrences: number | null;
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function BrandLogo({ domain, label, size = 18 }: { domain?: string; label?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const source = (label || domain || "?").trim();

  if (!domain || failed) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded border border-border/60 bg-muted font-semibold text-muted-foreground"
        style={{ fontSize: Math.round(size * 0.6), height: size, width: size }}
      >
        {source.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      alt=""
      className="shrink-0 rounded border border-border/60 bg-card object-contain"
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      src={`https://favicone.com/${encodeURIComponent(domain)}?s=64`}
      width={size}
    />
  );
}

function SegmentTabs<T extends string>({
  active,
  items,
  onChange,
}: {
  active: T;
  items: { key: T; label: string }[];
  onChange: (key: T) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/30 p-1">
      {items.map((item) => (
        <button
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            active === item.key
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          key={item.key}
          onClick={() => onChange(item.key)}
          type="button"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/**
 * 品牌对比的品牌集合，口径同售后基线 HTML（build_baseline_html.py）：
 * 监测对象 + 所选地区的配置竞品 + 该题提及最多但不在名单里的品牌。
 * 竞品按项目（产品线）配置，项目内所有国家共用同一组，读「品牌与项目」页同一份状态（DashboardProvider.brands）。
 */
const TARGET_BRAND = brandRows.find((brand) => brand.isCurrent)?.name ?? "Bewinch";

function competitorsFor(projectBrands: BrandRow[], _region: string): string[] {
  return projectBrands.filter((brand) => !brand.isCurrent).map((brand) => brand.name);
}

type BrandComparisonRow = {
  name: string;
  domain?: string;
  target: boolean;
  mentions: number;
  mentionRate: string;
  rank: number | null;
  share: string;
  position: string;
  citationShare: string;
  sentiment: string;
};

function ratio(part: number, total: number): string {
  if (total === 0) return "—";
  return part === 0 ? "0%" : `${((part / total) * 100).toFixed(1)}%`;
}

/** 单条回答的品牌数据，由 scripts/build_bewinch_question_brands.py 从售前报告指标引擎导出：[品牌, 提及位置|null, 官网引用次数] */
type AnswerBrands = {
  valid: boolean;
  citations: number;
  brands: [string, number | null, number][];
};

function answerKey(record: ChatRecord): string {
  return `${record.regionCode}|${record.platform}|${record.idx}`;
}

/** 监测对象是否被提及：以指标引擎为准；record.mentioned 来自展示用品牌列表，只在缺数据时兜底 */
function targetMentioned(record: ChatRecord, answerBrands: Record<string, AnswerBrands>): boolean {
  const answer = answerBrands[answerKey(record)];
  return answer ? answer.brands.some(([name, rank]) => name === TARGET_BRAND && rank !== null) : record.mentioned;
}

/** 回答正文提到的品牌，按正文首次出现顺序；只被引用、正文没提的不算 */
function mentionedBrands(record: ChatRecord, answerBrands: Record<string, AnswerBrands>): string[] {
  const answer = answerBrands[answerKey(record)];
  if (!answer) return record.brands.map((brand) => brand.name);
  return answer.brands
    .filter((item): item is [string, number, number] => item[1] !== null)
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
}

function MentionedBrands({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-muted-foreground">未提到品牌</span>;
  return (
    <span className="leading-5">
      {names.map((name, index) => (
        <span key={name}>
          {index > 0 ? <span className="text-muted-foreground">、</span> : null}
          <span className={name === TARGET_BRAND ? "font-semibold text-primary" : "text-foreground"}>{name}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * 按有效回答聚合，口径与售前报告逐题明细一致（脚本已逐条对账）：
 * 提及率 = 提到该品牌的回答 ÷ 有效回答；声量份额 = 该品牌被提到的回答数 ÷ 所有品牌被提到的回答数之和；
 * 平均提及位置只算提到的回答；引用份额 = 指向该品牌官网的引用次数 ÷ 全部引用次数（不去重）；
 * 正向情感占比 = 正向 Claim ÷（正向 + 负向）。
 */
function buildBrandComparison(
  records: ChatRecord[],
  answerBrands: Record<string, AnswerBrands>,
  brandDomains: Record<string, string>,
  competitors: string[],
): { rows: BrandComparisonRow[]; answers: number } {
  const valid = records.filter((row) => answerBrands[answerKey(row)]?.valid);
  if (valid.length === 0) return { rows: [], answers: 0 };

  const stats = new Map<string, { mentions: number; ranks: number[]; cites: number; pos: number; neg: number }>();
  const statOf = (name: string) => {
    if (!stats.has(name)) stats.set(name, { mentions: 0, ranks: [], cites: 0, pos: 0, neg: 0 });
    return stats.get(name)!;
  };
  let citationTotal = 0;
  for (const row of valid) {
    const answer = answerBrands[answerKey(row)];
    citationTotal += answer.citations;
    for (const [name, rank, cites] of answer.brands) {
      const stat = statOf(name);
      stat.cites += cites;
      if (rank !== null) {
        stat.mentions += 1;
        stat.ranks.push(rank);
      }
    }
    for (const item of row.sentimentBrands) {
      const stat = statOf(item.brand);
      stat.pos += item.pos.length;
      stat.neg += item.neg.length;
    }
  }

  const counts = [...stats.values()].map((stat) => stat.mentions).filter((n) => n > 0);
  const totalMentions = counts.reduce((sum, n) => sum + n, 0);
  const shown = [TARGET_BRAND, ...competitors];
  const top = [...stats.entries()].sort((a, b) => b[1].mentions - a[1].mentions)[0];
  if (top && top[1].mentions > 0 && !shown.includes(top[0])) shown.push(top[0]);

  const rows = shown
    .map((name) => {
      const stat = stats.get(name) ?? { mentions: 0, ranks: [], cites: 0, pos: 0, neg: 0 };
      const mentioned = stat.mentions > 0;
      const position = mean(stat.ranks);
      return {
        name,
        domain: brandDomains[name],
        target: name === TARGET_BRAND,
        mentions: stat.mentions,
        mentionRate: mentioned ? ratio(stat.mentions, valid.length) : "未提及",
        rank: mentioned ? 1 + counts.filter((n) => n > stat.mentions).length : null,
        share: mentioned ? ratio(stat.mentions, totalMentions) : "—",
        position: mentioned && position !== null ? position.toFixed(1) : "—",
        citationShare: citationTotal === 0 ? "无引用" : ratio(stat.cites, citationTotal),
        sentiment: stat.pos + stat.neg > 0 ? ratio(stat.pos, stat.pos + stat.neg) : "—",
      };
    })
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || Number(b.target) - Number(a.target));
  return { rows, answers: valid.length };
}

/** 品牌对比单元格：数值 + 下方环比（演示模拟，同列表）。未提及、无引用等非数值不出环比 */
function CompareCell({
  value,
  name,
  metric,
  className,
  lowerIsBetter = false,
  unit = "%",
  integer = false,
}: {
  value: string;
  name: string;
  metric: string;
  className: string;
  lowerIsBetter?: boolean;
  unit?: string;
  integer?: boolean;
}) {
  const numeric = Number.parseFloat(value.replace("#", ""));
  const delta = Number.isFinite(numeric)
    ? integer
      ? Math.round(mockDelta(name, metric, numeric, "%"))
      : mockDelta(name, metric, numeric, unit)
    : null;
  return (
    <td className={`px-4 py-3 text-right tabular-nums ${className}`}>
      <span className="block">{value}</span>
      {delta !== null ? (
        <span className="mt-0.5 block text-[11px]">
          <DeltaText delta={delta} digits={integer ? 0 : 1} lowerIsBetter={lowerIsBetter} unit={integer ? "" : unit} />
        </span>
      ) : null}
    </td>
  );
}

function BrandComparisonTable({ rows, scopeLabel }: { rows: BrandComparisonRow[]; scopeLabel: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border/70 bg-card">
      <table className="w-full table-fixed border-collapse text-xs">
        <thead>
          <tr className="border-b border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
            <th className="w-[200px] px-4 py-3 text-left font-medium">品牌</th>
            <th className="px-4 py-3 text-right font-medium">提及率</th>
            <th className="px-4 py-3 text-right font-medium">提及率排名</th>
            <th className="px-4 py-3 text-right font-medium">声量份额</th>
            <th className="px-4 py-3 text-right font-medium">平均提及位置</th>
            <th className="px-4 py-3 text-right font-medium">引用份额</th>
            <th className="px-4 py-3 text-right font-medium">正向情感占比</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-4 py-6 text-center text-muted-foreground" colSpan={7}>
                {scopeLabel}没有回答
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const muted = row.mentions === 0;
              return (
                <tr
                  className={`border-b border-border/50 last:border-b-0 ${row.target ? "bg-primary/5" : ""}`}
                  key={row.name}
                >
                  <td className="px-4 py-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <BrandLogo domain={row.domain} label={row.name} />
                      <span className={`truncate ${row.target ? "font-semibold text-primary" : "font-medium text-foreground"}`}>
                        {row.name}
                        {row.target ? " ★" : ""}
                      </span>
                    </span>
                  </td>
                  <CompareCell
                    className={muted ? "text-muted-foreground" : row.target ? "font-semibold text-primary" : "text-foreground"}
                    metric="compareMention"
                    name={row.name}
                    value={row.mentionRate}
                  />
                  <CompareCell
                    className={muted ? "text-muted-foreground" : "text-foreground"}
                    integer
                    lowerIsBetter
                    metric="compareRank"
                    name={row.name}
                    value={row.rank ? `#${row.rank}` : "—"}
                  />
                  <CompareCell className={muted ? "text-muted-foreground" : "text-foreground"} metric="compareShare" name={row.name} value={row.share} />
                  <CompareCell
                    className={muted ? "text-muted-foreground" : "text-foreground"}
                    lowerIsBetter
                    metric="comparePosition"
                    name={row.name}
                    unit=""
                    value={row.position}
                  />
                  <CompareCell className="text-foreground" metric="compareCitation" name={row.name} value={row.citationShare} />
                  <CompareCell className="text-foreground" metric="compareSentiment" name={row.name} value={row.sentiment} />
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

function ChatRecordDetailDrawer({
  chat,
  variants,
  answerBrands,
  brandDomains,
  projectBrands,
  scopeLabel,
  onClose,
}: {
  chat: ChatRecord;
  variants: ChatRecord[];
  answerBrands: Record<string, AnswerBrands>;
  brandDomains: Record<string, string>;
  projectBrands: BrandRow[];
  /** 列表筛选的范围说明；抽屉不另设地区、平台筛选，variants 已按列表筛选过滤 */
  scopeLabel: string;
  onClose: () => void;
}) {
  const ordered = useMemo(
    () =>
      [...variants].sort((a, b) =>
        `${a.regionCode}${a.platform}`.localeCompare(`${b.regionCode}${b.platform}`),
      ),
    [variants],
  );
  const [mode, setMode] = useState<"history" | "detail">(ordered.length > 1 ? "history" : "detail");
  const [activeKey, setActiveKey] = useState(`${chat.regionCode}|${chat.platform}`);
  const [filterMention, setFilterMention] = useState("全部");

  const shownRecords = ordered.filter((variant) => {
    if (filterMention === "已提及" && !targetMentioned(variant, answerBrands)) return false;
    if (filterMention === "未提及" && targetMentioned(variant, answerBrands)) return false;
    return true;
  });
  // 品牌对比按列表筛选范围内的全部回答算，不跟随「提及」筛选（否则只看已提及的回答，提及率恒为 100%）
  const comparison = useMemo(
    () => buildBrandComparison(ordered, answerBrands, brandDomains, competitorsFor(projectBrands, "全部")),
    [ordered, answerBrands, brandDomains, projectBrands],
  );
  const [answerLang, setAnswerLang] = useState<"en" | "zh">("en");

  const record = ordered.find((v) => `${v.regionCode}|${v.platform}` === activeKey) ?? chat;
  const hasZh = Boolean(record.answerZhHtml);
  const lang: "en" | "zh" = hasZh ? answerLang : "en";

  const sources: { url: string; host?: string; title?: string }[] =
    record.platformCitations.length > 0 ? record.platformCitations : record.citations;
  const sortedBrands = [...record.brands].sort((a, b) => a.rank - b.rank);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function openRecord(variant: ChatRecord) {
    setActiveKey(`${variant.regionCode}|${variant.platform}`);
    setAnswerLang("en");
    setMode("detail");
  }

  const metaGrid = (
    <div className="mt-5 grid grid-cols-3 gap-3">
      {[
        ["主题", record.topic],
        // intent 即「提示词类型」（2026-10-22 起「意图」改叫提示词类型）
        ["提示词类型", record.intent],
        ["标签", record.tag],
      ].map(([label, value]) => (
        <div className="rounded-lg border border-border/60 bg-card px-3 py-2.5" key={label}>
          <p className="m-0 text-[11px] text-muted-foreground">{label}</p>
          <p className="m-0 mt-1 truncate text-sm font-semibold text-foreground">{value || "—"}</p>
        </div>
      ))}
    </div>
  );

  return (
    <div
      aria-label="提示词详情"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end bg-black/30"
      onClick={onClose}
      role="dialog"
    >
      <aside
        className="flex h-full w-full max-w-[1180px] flex-col border-l border-border bg-background shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-border/70 bg-card px-5 py-4">
          {mode === "detail" && ordered.length > 1 ? (
            <button
              className="flex shrink-0 items-center gap-1 rounded-md border border-border/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              onClick={() => setMode("history")}
              type="button"
            >
              <ChevronLeft size={13} />
              提示词详情
            </button>
          ) : null}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px]"
              style={{ background: record.accent }}
            />
            <h3 className="m-0 truncate text-sm font-semibold text-foreground">
              {mode === "history" ? "提示词详情" : "回答详情"}
            </h3>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {mode === "history"
                ? `${ordered.length} 条回答`
                : `${record.region} · ${record.platform} · #${record.idx}`}
            </span>
          </div>
          <button
            aria-label="关闭"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </header>

        {mode === "history" ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <p className="m-0 text-[15px] font-medium leading-relaxed text-foreground">
              {record.promptEn || record.promptZh}
            </p>
            {record.promptZh ? (
              <p className="m-0 mt-1 text-sm leading-relaxed text-muted-foreground">{record.promptZh}</p>
            ) : null}

            {metaGrid}

            <div className="mt-6 flex items-baseline justify-between gap-3">
              <h4 className="m-0 text-sm font-semibold text-foreground">品牌对比</h4>
              <span className="text-[11px] text-muted-foreground">
                {scopeLabel} · {comparison.answers} 条有效回答
              </span>
            </div>
            {record.diagnosticIntent && record.diagnosticIntent !== "discovery" ? (
              <p className="m-0 mt-1 text-[11px] text-muted-foreground">
                这条提示词点名了品牌，提及率不计入可见度统计，对比时以声量、引用和情感为准。
              </p>
            ) : null}
            <div className="mt-3">
              <BrandComparisonTable rows={comparison.rows} scopeLabel={scopeLabel} />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <h4 className="m-0 text-sm font-semibold text-foreground">回答记录</h4>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">提及</span>
                <div className="flex flex-wrap items-center gap-1">
                  {["全部", "已提及", "未提及"].map((option) => (
                    <button
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        filterMention === option
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-primary"
                      }`}
                      key={option}
                      onClick={() => setFilterMention(option)}
                      type="button"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                {shownRecords.length} / {ordered.length} 条
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-border/70 bg-card">
              <table className="w-full table-fixed border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
                    <th className="w-[104px] px-4 py-3 text-left font-medium">日期</th>
                    <th className="w-[88px] px-4 py-3 text-left font-medium">地区</th>
                    <th className="w-[110px] px-4 py-3 text-left font-medium">平台</th>
                    <th className="px-4 py-3 text-left font-medium">提到的品牌（按出现顺序）</th>
                    <th className="w-[88px] px-4 py-3 text-center font-medium">提及</th>
                    <th className="w-[44px] px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {shownRecords.map((variant) => {
                    return (
                      <tr
                        className="cursor-pointer border-b border-border/50 transition-colors last:border-b-0 hover:bg-muted/20"
                        key={`${variant.regionCode}|${variant.platform}`}
                        onClick={() => openRecord(variant)}
                      >
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted-foreground">
                          {variant.collectedOn ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                          {variant.region}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                          {variant.platform}
                        </td>
                        <td className="px-4 py-3">
                          <MentionedBrands names={mentionedBrands(variant, answerBrands)} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          {targetMentioned(variant, answerBrands) ? (
                            <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              已提及
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              未提及
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground">
                          <ChevronRight className="ml-auto" size={14} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-h-0 overflow-y-auto px-6 py-5">
              <p className="m-0 text-[15px] font-medium leading-relaxed text-foreground">
                {record.promptEn || record.promptZh}
              </p>
              {record.promptZh ? (
                <p className="m-0 mt-1 text-sm leading-relaxed text-muted-foreground">{record.promptZh}</p>
              ) : null}

              {metaGrid}

              <div className="mt-5 overflow-hidden rounded-lg border border-border/70 bg-card">
                <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                  {hasZh ? (
                    <SegmentTabs
                      active={lang}
                      items={[
                        { key: "en", label: "回答原文" },
                        { key: "zh", label: "中文译文" },
                      ]}
                      onChange={(key) => setAnswerLang(key)}
                    />
                  ) : (
                    <span className="text-xs font-semibold text-muted-foreground">回答正文</span>
                  )}
                </div>
                <div className="px-4 py-4">
                  {lang === "en" ? (
                    record.answerHtml ? (
                      <div
                        className="chat-answer-html text-sm leading-7 text-foreground"
                        dangerouslySetInnerHTML={{ __html: record.answerHtml }}
                      />
                    ) : (
                      <p className="m-0 text-xs text-muted-foreground">该回答无可解析内容</p>
                    )
                  ) : (
                    <div
                      className="chat-answer-html text-sm leading-7 text-foreground"
                      dangerouslySetInnerHTML={{ __html: record.answerZhHtml }}
                    />
                  )}
                </div>
              </div>
            </div>

            <aside className="min-h-0 overflow-x-hidden overflow-y-auto border-t border-border/70 bg-muted/20 px-5 py-5 lg:border-l lg:border-t-0">
              <section>
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h4 className="m-0 text-xs font-semibold text-muted-foreground">品牌提及</h4>
                  <span className="text-[11px] text-muted-foreground/70">{sortedBrands.length} 个结果</span>
                </div>
                {sortedBrands.length > 0 ? (
                  <div className="grid min-w-0 gap-1.5">
                    {sortedBrands.map((brand) => (
                      <div
                        className={`flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                          brand.target ? "border-primary/30 bg-primary/5" : "border-border/60 bg-card"
                        }`}
                        key={`${brand.name}-${brand.rank}`}
                      >
                        <BrandLogo domain={brand.domain} label={brand.name} />
                        <span
                          className={`min-w-0 flex-1 truncate ${
                            brand.target ? "font-semibold text-foreground" : "font-medium text-foreground"
                          }`}
                        >
                          {brand.name}
                          {brand.target ? " ★" : ""}
                        </span>
                        <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                          #{brand.rank}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-muted-foreground">
                    本条未命中品牌
                  </p>
                )}
              </section>

              {record.sentimentBrands.length > 0 ? (
                <section className="mt-6">
                  <h4 className="m-0 mb-3 text-xs font-semibold text-muted-foreground">品牌情感</h4>
                  <div className="grid min-w-0 gap-3">
                    {record.sentimentBrands.map((brand) => (
                      <div className="grid gap-1.5" key={brand.brand}>
                        <p className="m-0 text-xs font-semibold text-foreground">{brand.brand}</p>
                        {brand.pos.map((claim) => (
                          <div
                            className="flex items-baseline gap-2 rounded-md bg-emerald-50 px-2 py-1.5"
                            key={`pos-${claim.label}-${claim.sentence.slice(0, 20)}`}
                          >
                            <span className="shrink-0 text-[10px] font-semibold text-emerald-700">正向</span>
                            <span className="text-[11px] leading-5 text-foreground">{claim.label}</span>
                          </div>
                        ))}
                        {brand.neg.map((claim) => (
                          <div
                            className="flex items-baseline gap-2 rounded-md bg-rose-50 px-2 py-1.5"
                            key={`neg-${claim.label}-${claim.sentence.slice(0, 20)}`}
                          >
                            <span className="shrink-0 text-[10px] font-semibold text-rose-700">负向</span>
                            <span className="text-[11px] leading-5 text-foreground">{claim.label}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="mt-6">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h4 className="m-0 text-xs font-semibold text-muted-foreground">引用</h4>
                  <span className="text-[11px] text-muted-foreground/70">{sources.length} 个来源</span>
                </div>
                {sources.length > 0 ? (
                  <div className="grid min-w-0 gap-1.5">
                    {sources.map((source, index) => (
                      <div
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2"
                        key={`${source.url}-${index}`}
                      >
                        <BrandLogo domain={source.host || hostOf(source.url)} label={source.title} />
                        <a
                          className="min-w-0 flex-1 truncate text-[11px] text-primary hover:underline"
                          href={source.url}
                          rel="noreferrer"
                          target="_blank"
                          title={source.url}
                        >
                          {source.title || source.url}
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-muted-foreground">
                    本条回答无引用来源
                  </p>
                )}
              </section>

              {record.searchResults.length > 0 ? (
                <section className="mt-6">
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h4 className="m-0 text-xs font-semibold text-muted-foreground">搜索来源</h4>
                    <span className="text-[11px] text-muted-foreground/70">
                      {record.searchResults.length} 个结果
                    </span>
                  </div>
                  <div className="grid min-w-0 gap-1.5">
                    {record.searchResults.map((url, index) => (
                      <div
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2"
                        key={`${url}-${index}`}
                      >
                        <BrandLogo domain={hostOf(url)} />
                        <a
                          className="min-w-0 flex-1 truncate text-[11px] text-primary hover:underline"
                          href={url}
                          rel="noreferrer"
                          target="_blank"
                          title={url}
                        >
                          {url}
                        </a>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </aside>
          </div>
        )}
      </aside>
    </div>
  );
}

type QuestionIndexRow = {
  qid: number;
  en: string;
  zh: string;
  topic: string;
  intent: string;
  diagnosticIntent: string | null;
  tag: string;
};

type QuestionMetric = {
  mentionRate: string;
  rank: string;
  share: string;
  citationShare: string;
  sentiment: string;
  mentioned: boolean;
};

type QuestionSlice = {
  kpis: Record<string, string>;
  records: Record<string, QuestionMetric>;
};

type QuestionIndex = {
  questions: QuestionIndexRow[];
  metrics: Record<string, QuestionSlice>;
  answerBrands?: Record<string, AnswerBrands>;
  brandDomains?: Record<string, string>;
};

const NO_ANSWER_BRANDS: Record<string, AnswerBrands> = {};
const NO_BRAND_DOMAINS: Record<string, string> = {};

function pct(value: number): string {
  return `${value.toFixed(1)}%`;
}

function parsePct(value: string | null | undefined): number | null {
  if (!value || value === "—") return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function mean(values: number[]): number | null {
  return values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0) / values.length;
}

type SliceSelection = {
  /** 命中售前报告已有切片时为 true，指标可直接取用 */
  exact: boolean;
  records: Record<string, QuestionMetric> | null;
  cellKeys: string[];
};

/**
 * 按已选地区×平台取单题指标。
 * 单选或全选能命中报告切片时直接取；多选平台/地区时对所选「地区|平台」格子聚合，
 * 提及率和平均位置与池化切片一致，声量份额与引用份额为各格平均（近似）。
 */
function selectMetrics(
  metrics: QuestionIndex["metrics"] | null,
  regions: string[],
  platforms: string[],
): SliceSelection {
  const empty: SliceSelection = { exact: true, records: null, cellKeys: [] };
  if (!metrics) return empty;
  const cells = Object.keys(metrics)
    .map((key) => key.split("|"))
    .filter(([r, p, t]) => r && p && !t);
  const availRegions = [...new Set(cells.map(([r]) => r))];
  const availPlatforms = [...new Set(cells.map(([, p]) => p))];
  const regionsSel = regions.length ? regions.filter((r) => availRegions.includes(r)) : availRegions;
  const platformsSel = platforms.length ? platforms.filter((p) => availPlatforms.includes(p)) : availPlatforms;
  // 选了平台但没有任何采集数据（如 AI Mode）时显示「—」，不回退到全部平台的数字
  if (regionsSel.length === 0 || platformsSel.length === 0) return empty;

  const cellKeys = regionsSel.flatMap((r) => platformsSel.map((p) => `${r}|${p}|`)).filter((key) => metrics[key]);
  const allRegions = regionsSel.length === availRegions.length;
  const allPlatforms = platformsSel.length === availPlatforms.length;
  const exactKey = `${allRegions ? "" : regionsSel.length === 1 ? regionsSel[0] : "?"}|${allPlatforms ? "" : platformsSel.length === 1 ? platformsSel[0] : "?"}|`;
  if (metrics[exactKey]) return { exact: true, records: metrics[exactKey].records, cellKeys };

  const qids = new Set<string>();
  for (const key of cellKeys) Object.keys(metrics[key].records).forEach((qid) => qids.add(qid));
  const records: Record<string, QuestionMetric> = {};
  for (const qid of qids) {
    const cellRows = cellKeys.map((key) => metrics[key].records[qid]).filter(Boolean);
    const mentionedRows = cellRows.filter((row) => row.mentioned);
    const rank = mean(mentionedRows.map((row) => parsePct(row.rank)).filter((v): v is number => v !== null));
    const avg = (pick: (row: QuestionMetric) => string | null | undefined) => {
      const v = mean(cellRows.map((row) => parsePct(pick(row))).filter((v): v is number => v !== null));
      return v === null ? "—" : pct(v);
    };
    records[qid] = {
      mentionRate: avg((row) => row.mentionRate),
      rank: rank === null ? "99" : rank.toFixed(1),
      share: avg((row) => row.share),
      citationShare: avg((row) => row.citationShare),
      sentiment: avg((row) => row.sentiment),
      mentioned: mentionedRows.length > 0,
    };
  }
  return { exact: false, records, cellKeys };
}

/** 提示词按主题分页：每页最多 15 个主题，主题下的问题展开查看 */
const TOPIC_PAGE_SIZE = 15;
const FANOUT_PAGE_SIZE = 15;

/** 查询扩展：AI 回答前把一个问题拆成的搜索查询（来自售后 ChatGPT 采集，见 scripts/build_bewinch_fanouts.py） */
type FanoutRow = {
  qid: number;
  en: string;
  zh: string;
  topic: string;
  executions: number;
  queryCount: number;
  avgPerExecution: number;
  queries: { text: string; count: number; regions: string[] }[];
};

const QUESTION_COLS =
  "grid-cols-[48px_minmax(240px,1fr)_96px_96px_96px_96px_96px_96px_72px_72px]";

/** 数值 + 环比（演示模拟）。环比放在数值下方，数值右沿才能和右对齐的表头对齐 */
function ValueWithDelta({
  value,
  name,
  metric,
  lowerIsBetter = false,
  unit = "%",
}: {
  value?: string | null;
  name: string;
  metric: string;
  lowerIsBetter?: boolean;
  unit?: string;
}) {
  if (!value || value === "—") return <span className="text-right tabular-nums text-muted-foreground">—</span>;
  const numeric = Number.parseFloat(value);
  return (
    <span className="flex flex-col items-end tabular-nums leading-tight">
      <span>{value}</span>
      <span className="mt-0.5 text-[11px]">
        <DeltaText delta={mockDelta(name, metric, numeric, unit)} lowerIsBetter={lowerIsBetter} unit={unit} />
      </span>
    </span>
  );
}
const ANSWER_PAGE_SIZE = 12;
const ANSWER_COLS = "grid-cols-[minmax(320px,1.2fr)_96px_84px_100px_88px_minmax(240px,1fr)]";

export function ChatsExplorer({ scope, actions, focusQid, onFocusHandled }: ChatsExplorerProps) {
  const { brands, currentProject } = useDashboard();
  const projectBrands = useMemo(() => brands.filter((brand) => brand.projectId === currentProject.id), [brands, currentProject]);
  const platforms = scope?.platforms ?? NO_VALUES;
  const regions = scope?.regions ?? NO_VALUES;
  const [view, setView] = useState<"question" | "answer" | "fanout">("question");
  const [fanouts, setFanouts] = useState<FanoutRow[]>([]);
  const [expandedFanouts, setExpandedFanouts] = useState<Set<number>>(new Set());
  // 主题默认收起（主题行显示汇总指标），记录用户展开的主题
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [records, setRecords] = useState<ChatRecord[]>([]);
  const [index, setIndex] = useState<QuestionIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedChat, setSelectedChat] = useState<ChatRecord | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch("/data/bewinch-chats.json").then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ChatRecord[]>;
      }),
      fetch("/data/bewinch-questions.json").then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<QuestionIndex>;
      }),
    ])
      .then(([chats, questionIndex]) => {
        if (cancelled) return;
        setRecords(chats);
        setIndex(questionIndex);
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

  useEffect(() => {
    fetch("/data/bewinch-fanouts.json")
      .then((res) => (res.ok ? (res.json() as Promise<FanoutRow[]>) : []))
      .then(setFanouts)
      .catch(() => setFanouts([]));
  }, []);

  const selection = useMemo(
    () => selectMetrics(index?.metrics ?? null, regions, platforms),
    [index, regions, platforms],
  );

  /* 回答级列表：沿用地区与平台筛选，问题级列表复用同一份切片指标。 */
  const topicNames = useMemo(
    () => (scope?.topics ?? []).map((id) => mockTopics.find((topic) => topic.id === id)?.name ?? id),
    [scope?.topics],
  );
  const tagValues = scope?.tags ?? NO_VALUES;
  const personaValues = scope?.personas ?? NO_VALUES;
  // 原型只有 2026-09-14 一次采集；所选日期不含这一天就没有数据
  const dateOk =
    !scope?.dateRange?.startDate ||
    (scope.dateRange.startDate <= DATA_LATEST_DATE && (scope.dateRange.endDate || scope.dateRange.startDate) >= DATA_LATEST_DATE);
  /** 通过主题、标签、画像、日期筛选的提示词 */
  const allowedQids = useMemo(() => {
    const allowed = new Set<number>();
    if (!index || !dateOk) return allowed;
    // 现有提示词都没挂画像，只有「无画像」能匹配
    if (personaValues.length > 0 && !personaValues.includes(NO_PERSONA_VALUE)) return allowed;
    for (const row of index.questions) {
      if (topicNames.length > 0 && !topicNames.includes(row.topic)) continue;
      if (tagValues.length > 0 && !tagValues.some((tag) => TAG_TO_INTENT[tag] === row.diagnosticIntent)) continue;
      allowed.add(row.qid);
    }
    return allowed;
  }, [index, dateOk, personaValues, topicNames, tagValues]);
  const filtersActive = topicNames.length + tagValues.length + personaValues.length > 0 || !dateOk;

  const answerRows = useMemo(
    () =>
      records.filter(
        (row) =>
          (platforms.length === 0 || platforms.includes(row.platform)) &&
          (regions.length === 0 || regions.includes(row.regionCode)) &&
          row.qid != null &&
          allowedQids.has(row.qid),
      ),
    [records, platforms, regions, allowedQids],
  );

  // 抽屉只看列表筛选范围内的回答（地区、平台都跟随列表，不在抽屉里另筛）；范围内一条都没有时退回全部
  const variants = useMemo(() => {
    if (!selectedChat) return [];
    const all = records.filter((row) => row.qid === selectedChat.qid);
    const inScope = all.filter(
      (row) => (regions.length === 0 || regions.includes(row.regionCode)) && (platforms.length === 0 || platforms.includes(row.platform)),
    );
    return inScope.length > 0 ? inScope : all;
  }, [records, selectedChat, regions, platforms]);
  const drawerScopeLabel = useMemo(() => {
    const regionNames = Array.from(new Set(variants.map((row) => row.region)));
    const platformNames = Array.from(new Set(variants.map((row) => row.platform)));
    const allRegions = regions.length === 0 || regionNames.length === new Set(records.map((row) => row.region)).size;
    const allPlatforms = platforms.length === 0 || platformNames.length === new Set(records.map((row) => row.platform)).size;
    return `${allRegions ? "全部地区" : regionNames.join("、")} · ${allPlatforms ? "全部平台" : platformNames.join("、")}`;
  }, [variants, records, regions, platforms]);

  function openQuestion(qid: number) {
    const rows = records.filter((row) => row.qid === qid);
    if (rows.length === 0) return;
    const preferred = rows.find(
      (row) =>
        (platforms.length === 0 || platforms.includes(row.platform)) &&
        (regions.length === 0 || regions.includes(row.regionCode)),
    );
    setSelectedChat(preferred ?? rows[0]);
  }

  useEffect(() => {
    if (focusQid == null || records.length === 0) return;
    openQuestion(focusQid);
    onFocusHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusQid, records]);

  const topicGroups = useMemo(() => {
    if (!index) return [];
    const groups: { topic: string; rows: QuestionIndexRow[] }[] = [];
    for (const row of index.questions) {
      if (!allowedQids.has(row.qid)) continue;
      const group = groups.find((g) => g.topic === row.topic);
      if (group) group.rows.push(row);
      else groups.push({ topic: row.topic, rows: [row] });
    }
    return groups;
  }, [index, allowedQids]);
  const shownFanouts = useMemo(() => fanouts.filter((row) => allowedQids.has(row.qid)), [fanouts, allowedQids]);

  const pageSize = view === "question" ? TOPIC_PAGE_SIZE : view === "fanout" ? FANOUT_PAGE_SIZE : ANSWER_PAGE_SIZE;
  const totalRows = view === "question" ? topicGroups.length : view === "fanout" ? shownFanouts.length : answerRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * pageSize;

  const groupedQuestions = topicGroups.slice(offset, offset + TOPIC_PAGE_SIZE);
  const fanoutPage = shownFanouts.slice(offset, offset + FANOUT_PAGE_SIZE);

  /** 单个问题在当前筛选下的执行次数，以及 Bewinch 在该问题回答里按提及回答数的排名（口径同问题详情的品牌对比） */
  const answerBrands = index?.answerBrands ?? NO_ANSWER_BRANDS;
  const questionStats = useMemo(() => {
    const stats = new Map<number, { executions: number; rank: number | null }>();
    const byQid = new Map<number, ChatRecord[]>();
    for (const row of answerRows) {
      if (row.qid == null) continue;
      byQid.set(row.qid, [...(byQid.get(row.qid) ?? []), row]);
    }
    for (const [qid, rows] of byQid) {
      const counts = new Map<string, number>();
      for (const row of rows) {
        const answer = answerBrands[answerKey(row)];
        if (!answer?.valid) continue;
        for (const [name, rank] of answer.brands) {
          if (rank !== null) counts.set(name, (counts.get(name) ?? 0) + 1);
        }
      }
      const target = counts.get(TARGET_BRAND) ?? 0;
      const rank = target > 0 ? 1 + [...counts.values()].filter((n) => n > target).length : null;
      stats.set(qid, { executions: rows.length, rank });
    }
    return stats;
  }, [answerRows, answerBrands]);

  /**
   * 主题行的汇总指标。命中报告切片时取该主题切片的 kpis；
   * 多选平台/地区时用主题下 Discovery 问题的聚合值。
   * 可见度只统计 Discovery 题，和售前报告口径一致。
   */
  function topicKpis(topic: string, rows: QuestionIndexRow[]): Record<string, string> | null {
    if (!index || !selection.records) return null;
    // 按标签筛选后主题下只剩部分提示词，报告里现成的主题切片不再适用，改为按保留的提示词聚合
    if (selection.exact && tagValues.length === 0) {
      const region = regions.length === 1 ? regions[0] : "";
      const platform = platforms.length === 1 ? platforms[0] : "";
      for (const key of [`${region}|${platform}|${topic}`, `${region}||${topic}`, `|${platform}|${topic}`, `||${topic}`]) {
        if (index.metrics[key]) return index.metrics[key].kpis;
      }
    }
    const metrics = rows
      .filter((row) => row.diagnosticIntent === "discovery")
      .map((row) => selection.records?.[String(row.qid).padStart(4, "0")])
      .filter((m): m is QuestionMetric => Boolean(m));
    if (metrics.length === 0) return null;
    const avg = (values: (number | null)[]) => {
      const v = mean(values.filter((x): x is number => x !== null));
      return v === null ? undefined : v;
    };
    const mention = avg(metrics.map((m) => parsePct(m.mentionRate)));
    const share = avg(metrics.map((m) => parsePct(m.share)));
    const citation = avg(metrics.map((m) => parsePct(m.citationShare)));
    const position = avg(metrics.filter((m) => m.mentioned).map((m) => parsePct(m.rank)));
    return {
      mention_rate: mention === undefined ? "" : pct(mention),
      share_of_voice: share === undefined ? "" : pct(share),
      average_rank: position === undefined ? "" : position.toFixed(1),
      official_share: citation === undefined ? "" : pct(citation),
      mention_rank: "",
    };
  }

  const answerPage = answerRows.slice(offset, offset + ANSWER_PAGE_SIZE);

  return (
    <>
      <section className="grid gap-3">
        <div className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1">
            <h2 className="m-0 text-base font-semibold text-foreground">
              {view === "question" ? "提示词" : view === "fanout" ? "查询扩展" : "回答记录"}
            </h2>
            <p className="m-0 text-xs text-muted-foreground">
              {view === "question"
                ? "按主题汇总每条提示词的可见度指标，点「查看」看这条提示词的品牌对比和每条回答。"
                : view === "fanout"
                  ? "AI 回答前把提示词拆成的搜索查询。"
                  : "AI 平台针对提示词返回的原始回答，点一行看回答全文。"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-muted/30 p-1">
            {(
              [
                ["question", `提示词 ${currentProject.dataReady ? allowedQids.size : 0}`],
                ["answer", `回答记录 ${currentProject.dataReady ? answerRows.length : 0}`],
                ["fanout", `查询扩展 ${currentProject.dataReady ? shownFanouts.length : 0}`],
              ] as const
            ).map(([key, label]) => (
              <button
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
                key={key}
                onClick={() => {
                  setView(key);
                  setPage(1);
                }}
                type="button"
              >
                {label}
              </button>
            ))}
            </div>
          </div>
        </div>

        <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
          {!currentProject.dataReady ? (
            <div className="px-4 py-12 text-center text-xs text-muted-foreground">
              项目「{currentProject.name}」还没有提示词。先在「品牌与项目」页配置竞品，再生成提示词并开始采集。
            </div>
          ) : loading ? (
            <div className="px-4 py-12 text-center text-xs text-muted-foreground">加载聊天记录…</div>
          ) : loadError ? (
            <div className="px-4 py-12 text-center text-xs text-destructive">加载失败：{loadError}</div>
          ) : view === "question" ? (
            <div className="scrollbar-none overflow-x-auto">
              <div className="min-w-[1060px]">
                <div className={`grid ${QUESTION_COLS} items-center border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground`}>
                  <span>编号</span>
                  <span>提示词</span>
                  <span className="text-right">提及率</span>
                  <span className="text-right">提及率排名</span>
                  <span className="text-right">声量份额</span>
                  <span className="text-right">平均提及位置</span>
                  <span className="text-right">引用份额</span>
                  <span className="text-right">正向情感占比</span>
                  <span className="text-right">执行次数</span>
                  <span className="text-center">详情</span>
                </div>
                {groupedQuestions.length === 0 ? (
                  <div className="px-4 py-12 text-center text-xs text-muted-foreground">
                    {dateOk ? "没有符合筛选条件的提示词" : `所选日期内没有采集数据（最近一次采集 ${DATA_LATEST_DATE}）`}
                  </div>
                ) : null}
                {groupedQuestions.map((group) => {
                  const expanded = expandedTopics.has(group.topic);
                  const kpis = topicKpis(group.topic, group.rows);
                  return (
                  <div key={group.topic}>
                    <button
                      className={`grid w-full ${QUESTION_COLS} items-center border-b border-border/50 bg-muted/10 px-4 py-3 text-left text-xs transition-colors hover:bg-muted/20`}
                      onClick={() =>
                        setExpandedTopics((current) => {
                          const next = new Set(current);
                          if (next.has(group.topic)) next.delete(group.topic);
                          else next.add(group.topic);
                          return next;
                        })
                      }
                      type="button"
                    >
                      <ChevronDown
                        className={`shrink-0 text-muted-foreground transition-transform ${expanded ? "" : "-rotate-90"}`}
                        size={14}
                      />
                      <span className="min-w-0 pr-4">
                        <span className="block text-sm font-semibold text-foreground">{group.topic}</span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">{group.rows.length} 条提示词</span>
                      </span>
                      <span className="font-semibold">
                        <ValueWithDelta metric="topicMention" name={group.topic} value={kpis?.mention_rate} />
                      </span>
                      <span className="text-right tabular-nums text-muted-foreground">
                        {kpis?.mention_rank ? `#${kpis.mention_rank}` : "—"}
                      </span>
                      <ValueWithDelta metric="topicShare" name={group.topic} value={kpis?.share_of_voice} />
                      <ValueWithDelta lowerIsBetter metric="topicPosition" name={group.topic} unit="" value={kpis?.average_rank} />
                      <ValueWithDelta metric="topicCitation" name={group.topic} value={kpis?.official_share} />
                      <span className="text-right tabular-nums text-muted-foreground">—</span>
                      <span className="text-right tabular-nums text-muted-foreground">
                        {group.rows.reduce((sum, row) => sum + (questionStats.get(row.qid)?.executions ?? 0), 0)}
                      </span>
                      <span />
                    </button>
                    {expanded ? group.rows.map((row) => {
                      const raw = selection.records?.[String(row.qid).padStart(4, "0")];
                      // 可见度只统计 Discovery 题；评估类问题（情感/竞品/市场认知）题面直接点名品牌，不计入
                      const visible = row.diagnosticIntent === "discovery";
                      const metric = visible ? raw : undefined;
                      return (
                        <div
                          className={`grid ${QUESTION_COLS} items-center border-b border-border/50 px-4 py-3 text-xs last:border-b-0 hover:bg-muted/20`}
                          key={row.qid}
                        >
                          <span className="font-medium tabular-nums text-muted-foreground">{row.qid}</span>
                          <div className="min-w-0 pr-4">
                            <p className="m-0 text-sm font-medium text-foreground">{row.en}</p>
                            <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{row.zh}</p>
                          </div>
                          <span className="font-medium">
                            <ValueWithDelta metric="questionMention" name={String(row.qid)} value={metric?.mentionRate} />
                          </span>
                          <span className="text-right tabular-nums text-muted-foreground">
                            {visible && (parsePct(metric?.mentionRate) ?? 0) > 0 && questionStats.get(row.qid)?.rank ? `#${questionStats.get(row.qid)?.rank}` : "—"}
                          </span>
                          <ValueWithDelta metric="questionShare" name={String(row.qid)} value={metric?.share} />
                          {/* 未被提及时源数据记为 99，展示为「—」 */}
                          <ValueWithDelta
                            lowerIsBetter
                            metric="questionPosition"
                            name={String(row.qid)}
                            unit=""
                            value={metric?.rank && metric.mentioned ? metric.rank : null}
                          />
                          <ValueWithDelta metric="questionCitation" name={String(row.qid)} value={metric?.citationShare} />
                          <span className="text-right tabular-nums text-muted-foreground">{raw?.sentiment ?? "—"}</span>
                          <span className="text-right tabular-nums text-muted-foreground">
                            {questionStats.get(row.qid)?.executions ?? 0}
                          </span>
                          <span className="text-center">
                            <button
                              className="rounded-full border border-border px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                              onClick={() => openQuestion(row.qid)}
                              type="button"
                            >
                              查看
                            </button>
                          </span>
                        </div>
                      );
                    }) : null}
                  </div>
                  );
                })}
              </div>
            </div>
          ) : view === "fanout" ? (
            <div className="scrollbar-none overflow-x-auto">
              <div className="min-w-[960px]">
                <div className="grid grid-cols-[minmax(420px,1fr)_140px_180px_100px] items-center border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground">
                  <span>提示词</span>
                  <span className="text-right">查询数</span>
                  <span className="text-right">每次执行平均查询数</span>
                  <span className="text-right">执行次数</span>
                </div>
                {fanoutPage.length === 0 ? (
                  <div className="px-4 py-12 text-center text-xs text-muted-foreground">暂无查询扩展数据</div>
                ) : (
                  fanoutPage.map((row) => {
                    const expanded = expandedFanouts.has(row.qid);
                    return (
                      <div key={row.qid}>
                        <button
                          className="grid w-full grid-cols-[minmax(420px,1fr)_140px_180px_100px] items-center border-b border-border/50 px-4 py-3 text-left text-xs transition-colors hover:bg-muted/20"
                          onClick={() =>
                            setExpandedFanouts((current) => {
                              const next = new Set(current);
                              if (next.has(row.qid)) next.delete(row.qid);
                              else next.add(row.qid);
                              return next;
                            })
                          }
                          type="button"
                        >
                          <span className="flex min-w-0 items-start gap-2 pr-4">
                            <ChevronDown
                              className={`mt-0.5 shrink-0 text-muted-foreground transition-transform ${expanded ? "" : "-rotate-90"}`}
                              size={14}
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-foreground">{row.en}</span>
                              <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                {row.zh} · {row.queryCount} 条查询
                              </span>
                            </span>
                          </span>
                          <span className="flex items-center justify-end gap-1.5 tabular-nums">
                            <span className="font-semibold">{row.queryCount}</span>
                            <DeltaText delta={Math.round(mockDelta(String(row.qid), "queryCount", row.queryCount, "%") * 2)} digits={0} unit="" />
                          </span>
                          <span className="flex items-center justify-end gap-1.5 tabular-nums">
                            <span>{row.avgPerExecution.toFixed(1)}</span>
                            <DeltaText delta={mockDelta(String(row.qid), "avgQueries", row.avgPerExecution, "")} unit="" />
                          </span>
                          <span className="text-right tabular-nums text-muted-foreground">{row.executions}</span>
                        </button>
                        {expanded ? (
                          <div className="border-b border-border/50 bg-muted/10 px-4 py-2">
                            {row.queries.map((query) => (
                              <div
                                className="grid grid-cols-[minmax(420px,1fr)_140px_180px_100px] items-center py-1.5 text-xs"
                                key={query.text}
                              >
                                <span className="truncate pl-6 text-foreground" title={query.text}>
                                  {query.text}
                                </span>
                                <span className="text-right tabular-nums text-muted-foreground">出现 {query.count} 次</span>
                                <span className="text-right text-muted-foreground">{query.regions.join("、")}</span>
                                <span />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="scrollbar-none overflow-x-auto">
              <div className="min-w-[960px]">
                <div className={`grid ${ANSWER_COLS} items-center border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground`}>
                  <span>提示词</span>
                  <span>日期</span>
                  <span>地区</span>
                  <span>平台</span>
                  <span className="text-center">提及</span>
                  <span>提到的品牌（按出现顺序）</span>
                </div>
                {answerPage.length === 0 ? (
                  <div className="px-4 py-12 text-center text-xs text-muted-foreground">没有匹配的回答记录</div>
                ) : (
                  answerPage.map((row) => {
                    return (
                      <button
                        className={`grid w-full ${ANSWER_COLS} items-center border-b border-border/50 px-4 py-3 text-left text-xs transition-colors last:border-b-0 hover:bg-muted/20`}
                        key={`${row.platform}-${row.regionCode}-${row.idx}`}
                        onClick={() => setSelectedChat(row)}
                        type="button"
                      >
                        <div className="min-w-0 pr-4">
                          <p className="m-0 text-sm font-medium text-foreground">{row.promptEn || row.promptZh}</p>
                          {row.promptEn && row.promptZh ? (
                            <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{row.promptZh}</p>
                          ) : null}
                        </div>
                        <span className="tabular-nums text-muted-foreground">{row.collectedOn ?? "—"}</span>
                        <span className="text-muted-foreground">{row.region}</span>
                        <span className="font-medium">{row.platform}</span>
                        <span className="text-center">
                          {targetMentioned(row, answerBrands) ? (
                            <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              已提及
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              未提及
                            </span>
                          )}
                        </span>
                        <MentionedBrands names={mentionedBrands(row, answerBrands)} />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-border/50 px-4 py-3 text-xs text-muted-foreground">
            <span>
              {!currentProject.dataReady
                ? "暂无数据"
                : <>第 {safePage} / {totalPages} 页 ·{" "}
              {view === "question"
                ? `共 ${totalRows} 个主题 · ${allowedQids.size} 条提示词${filtersActive ? `（已筛选，全部 ${index?.questions.length ?? 0} 条）` : ""}`
                : view === "fanout"
                  ? `共 ${totalRows} 条提示词 · 来自售后首期 ChatGPT 采集（2026-09-23），目前只有 ChatGPT 返回查询扩展`
                  : `共 ${totalRows} 条`}</>}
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
      {selectedChat ? (
        <ChatRecordDetailDrawer
          answerBrands={answerBrands}
          projectBrands={projectBrands}
          brandDomains={index?.brandDomains ?? NO_BRAND_DOMAINS}
          chat={selectedChat}
          onClose={() => setSelectedChat(null)}
          variants={variants}
          scopeLabel={drawerScopeLabel}
        />
      ) : null}
    </>
  );
}
