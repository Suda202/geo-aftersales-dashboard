"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronRight, CircleCheck, CircleDashed, CircleHelp, CircleX, RotateCcw } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import {
  accuracyTrend,
  brandFacts,
  factClaims,
  type BrandFact,
  type FactClaim,
  type FactVerdict,
} from "@/features/overview/data/perception.mock";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import { EvidenceMeta, SourceLink, uniqueSources } from "@/features/overview/components/SentimentDrilldown";
import { ClaimAnalysisDrawer, InaccuracyDrivers, TopInaccurateClaims } from "@/features/overview/components/ProfoundInsights";

// 准确性：品牌事实库 × AI 说法逐条核对（参考 Profound FactCheck、Peec Fact-checking）
// 说法原文、提示词、平台与引用页取自 Bewinch 2026-09-15 真实采集；事实库与判定为演示示例。

const verdictTone: Record<FactVerdict, { chip: string; icon: typeof CircleCheck; label: string }> = {
  支持: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CircleCheck, label: "支持" },
  矛盾: { chip: "bg-rose-50 text-rose-700 border-rose-200", icon: CircleX, label: "矛盾" },
  无法判定: { chip: "bg-amber-50 text-amber-700 border-amber-200", icon: CircleDashed, label: "无法判定" },
  未覆盖: { chip: "bg-muted text-muted-foreground border-border", icon: CircleHelp, label: "未覆盖" },
};

function VerdictChip({ verdict }: { verdict: FactVerdict }) {
  const tone = verdictTone[verdict];
  const Icon = tone.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[11px] font-medium sm:px-2", tone.chip)}>
      <Icon size={11} />
      {tone.label}
    </span>
  );
}

type FactRow = BrandFact & { supported: number; contradicted: number; claims: FactClaim[] };

function useFactRows() {
  const { facts } = useDashboard();
  return useMemo<FactRow[]>(
    () =>
      facts.map((f) => {
        const claims = factClaims.filter((c) => c.factId === f.id);
        return {
          ...f,
          supported: claims.filter((c) => c.verdict === "支持").length,
          contradicted: claims.filter((c) => c.verdict === "矛盾").length,
          claims,
        };
      }),
    [facts]
  );
}

/** 声明数按出现次数计：同一说法在几条回答里出现就算几条（对齐 Profound representation accuracy） */
export function AccuracyMetrics() {
  const counts = useMemo(() => {
    const sum = (v: FactVerdict) => factClaims.filter((c) => c.verdict === v).reduce((n, c) => n + c.repeatChats, 0);
    const correct = sum("支持");
    const wrong = sum("矛盾");
    return { correct, wrong, inconclusive: sum("无法判定"), uncovered: sum("未覆盖"), rate: correct + wrong ? Math.round((correct / (correct + wrong)) * 1000) / 10 : 0 };
  }, []);

  const tiles = [
    { label: "准确率", value: `${counts.rate}%` },
    { label: "正确声明数", value: counts.correct },
    { label: "错误声明数", value: counts.wrong },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-3">
      {tiles.map((t) => (
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none" key={t.label}>
          <p className="m-0 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {t.label}
          </p>
          <p className="m-0 mt-2 flex items-baseline gap-2 text-2xl font-semibold tracking-tight">
            {t.value}
          </p>
        </Card>
      ))}
      <p className="col-span-full m-0 text-xs text-muted-foreground">无法判定 {counts.inconclusive} 条 · 未覆盖 {counts.uncovered} 条</p>
    </section>
  );
}

export function AccuracyTrend() {
  return (
    <section className="grid gap-3">
      <SectionIntro title="准确率趋势" tooltip="准确率 = 正确声明数 ÷（正确 + 错误），按出现次数计，无法判定和未覆盖不进分母" right={<span className="text-xs text-muted-foreground">示例趋势</span>} />
      <Card className="rounded-lg border border-border/70 bg-card px-4 pb-3 pt-4 shadow-none">
        <MultiLineTrendChart
          data={accuracyTrend.map((d) => ({ date: d.date, accuracy: d.value }))}
          height={260}
          max={100}
          min={90}
          series={[{ key: "accuracy", label: "准确率", color: "#3366FF", area: true }]}
          showLegend={false}
        />
      </Card>
    </section>
  );
}

export function FactBreakdown() {
  const rows = useFactRows();
  const contradicted = rows.filter((r) => r.contradicted > 0).sort((a, b) => b.contradicted - a.contradicted);
  const supported = rows.filter((r) => r.supported > 0 && r.contradicted === 0).sort((a, b) => b.supported - a.supported);
  const silent = rows.filter((r) => r.claims.length === 0);

  return (
    <section className="grid gap-3">
      <SectionIntro title="按事实看核对结果" />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[minmax(0,1fr)_64px_64px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span>事实</span>
          <span className="text-right">支持</span>
          <span className="text-right">矛盾</span>
        </div>
        {[...contradicted, ...supported, ...silent].map((r) => (
          <div className="grid grid-cols-[minmax(0,1fr)_64px_64px] items-center gap-3 border-b border-border/50 px-5 py-2.5 text-xs last:border-b-0" key={r.id}>
            <span className={cn("flex min-w-0 items-center gap-1.5", !r.active && "text-muted-foreground")}>
              <span className="shrink-0 rounded bg-muted px-1 text-[10px] tabular-nums text-muted-foreground">{r.id}</span>
              <span className="truncate" title={r.text}>{r.text}</span>
              {!r.active ? <span className="shrink-0 text-[10px] text-muted-foreground">已停用</span> : null}
            </span>
            <span className="text-right tabular-nums">{r.supported || <span className="text-muted-foreground/50">–</span>}</span>
            <span className={cn("text-right tabular-nums", r.contradicted > 0 && "font-semibold text-rose-600")}>
              {r.contradicted || <span className="text-muted-foreground/50">–</span>}
            </span>
          </div>
        ))}
      </Card>
    </section>
  );
}

function ClaimDetail({ claim, verdict }: { claim: FactClaim; verdict: FactVerdict }) {
  const { facts } = useDashboard();
  const fact = facts.find((f) => f.id === claim.factId);
  return (
    <div className="grid gap-2 rounded-md border border-border/50 bg-muted/30 px-3 py-2.5">
      <EvidenceMeta platform={claim.platform} prompt={claim.prompt} qid={claim.qid} region={claim.region} />
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="min-w-0 rounded-md border border-border bg-card p-3">
          <h3 className="m-0 mb-1.5 text-xs font-medium text-muted-foreground">AI 原文</h3>
          <blockquote className="m-0 break-words text-xs leading-5">{claim.quote}</blockquote>
        </div>
        <div className="min-w-0 rounded-md border border-border bg-card p-3">
          <h3 className="m-0 mb-1.5 text-xs font-medium text-muted-foreground">核对依据 {fact ? `· ${fact.id}` : ""}</h3>
          <p className="m-0 break-words text-xs leading-5">{fact?.text ?? (claim.factId ? `事实 ${claim.factId} 已删除` : "无对应事实")}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <VerdictChip verdict={verdict} />
        <span>出现在 {claim.repeatChats} 条回答 / {claim.repeatPlatforms} 个平台</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-muted-foreground">回答引用：</span>
        {claim.sources.length > 0 ? (
          uniqueSources(claim.sources).map((s) => <SourceLink key={s.url} source={s} />)
        ) : (
          <span className="text-[11px] text-muted-foreground/70">这条回答没有引用来源</span>
        )}
      </div>
    </div>
  );
}

function VerdictOverride({ claim, verdict, edited, onChange, onRestore }: { claim: FactClaim; verdict: FactVerdict; edited: boolean; onChange: (v: FactVerdict) => void; onRestore: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] text-muted-foreground">改判：</span>
      {(["支持", "矛盾", "无法判定", "未覆盖"] as FactVerdict[]).map((v) => (
        <Button
          className={cn("h-7 px-2.5 text-[11px]", verdict === v && "border-primary/40 text-primary")}
          key={`${claim.id}-${v}`}
          onClick={() => onChange(v)}
          size="sm"
          type="button"
          variant="ghost"
        >
          {verdictTone[v].label}
        </Button>
      ))}
      {edited ? (
        <Button className="h-7 gap-1 px-2 text-[11px] text-muted-foreground" onClick={onRestore} size="sm" type="button" variant="ghost">
          <RotateCcw size={11} />
          恢复判定
        </Button>
      ) : null}
    </div>
  );
}

/** 全部说法一张表：默认只看矛盾；展开看原句、依据事实、引用页，并可人工改判 */
export function ClaimsTable({ notify }: { notify?: (message: string) => void }) {
  const [filter, setFilter] = useState<"全部" | FactVerdict>("矛盾");
  const [open, setOpen] = useState<string | null>(factClaims.find((c) => c.verdict === "矛盾")?.id ?? null);
  const [edited, setEdited] = useState<Record<string, FactVerdict>>({});

  const verdictOf = (c: FactClaim) => edited[c.id] ?? c.verdict;
  const categoryOf = (claim: FactClaim) => brandFacts.find((fact) => fact.id === claim.factId)?.category ?? "其他";
  const matching = factClaims.filter((c) => filter === "全部" || verdictOf(c) === filter);
  const rows = filter === "矛盾" ? matching.sort((a, b) => categoryOf(a).localeCompare(categoryOf(b), "zh")) : matching;
  const count = (v: FactVerdict) => factClaims.filter((c) => verdictOf(c) === v).length;

  return (
    <section className="grid gap-3">
      <SectionIntro
        right={
          <SegmentPills
            onChange={setFilter}
            options={[
              { value: "矛盾", label: `矛盾 ${count("矛盾")}` },
              { value: "支持", label: `支持 ${count("支持")}` },
              { value: "无法判定", label: `无法判定 ${count("无法判定")}` },
              { value: "未覆盖", label: `未覆盖 ${count("未覆盖")}` },
              { value: "全部", label: `全部 ${factClaims.length}` },
            ]}
            value={filter}
          />
        }
        title="声明明细"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-0">
          <div className="grid grid-cols-[16px_minmax(0,1fr)_72px] lg:grid-cols-[16px_minmax(0,1.4fr)_minmax(0,1fr)_76px_88px_72px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
            <span />
            <span>声明</span>
            <span className="hidden lg:block">回答引用</span>
            <span className="hidden text-right lg:block">回答数</span>
            <span className="hidden lg:block">平台</span>
            <span className="text-right">判定</span>
          </div>
          {rows.map((c, index) => {
            const isOpen = open === c.id;
            const verdict = verdictOf(c);
            const category = categoryOf(c);
            return (
              <Fragment key={c.id}>
                {filter === "矛盾" && (index === 0 || categoryOf(rows[index - 1]) !== category) ? (
                  <h3 className="m-0 border-b border-border/60 bg-muted/40 px-5 py-2 text-xs font-semibold">{category}</h3>
                ) : null}
                <div className="border-b border-border/50 last:border-b-0">
                  <button
                    className="grid w-full grid-cols-[16px_minmax(0,1fr)_72px] lg:grid-cols-[16px_minmax(0,1.4fr)_minmax(0,1fr)_76px_88px_72px] items-center gap-3 px-5 py-2.5 text-left text-xs hover:bg-muted/30"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : c.id)}
                    type="button"
                  >
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    <span className="break-words font-medium lg:truncate" title={c.quote}>{c.text}</span>
                    <span className="hidden truncate text-[11px] text-muted-foreground lg:block">{c.sources[0]?.host ?? "无"}</span>
                    <span className="hidden text-right tabular-nums lg:block">{c.repeatChats}</span>
                    <span className="hidden truncate text-[11px] text-muted-foreground lg:block">{c.platform}</span>
                    <span className="flex justify-end"><VerdictChip verdict={verdict} /></span>
                  </button>
                  {isOpen ? (
                    <div className="grid gap-2 px-3 pb-4 lg:px-5 lg:pl-12">
                      <ClaimDetail claim={c} verdict={verdict} />
                      <VerdictOverride
                        claim={c}
                        edited={Boolean(edited[c.id])}
                        onChange={(v) => {
                          setEdited((cur) => ({ ...cur, [c.id]: v }));
                          notify?.(`已将「${c.text}」改判为${verdictTone[v].label}`);
                        }}
                        onRestore={() =>
                          setEdited((cur) => {
                            const next = { ...cur };
                            delete next[c.id];
                            return next;
                          })
                        }
                        verdict={verdict}
                      />
                    </div>
                  ) : null}
                </div>
              </Fragment>
            );
          })}
          {rows.length === 0 ? <div className="px-5 py-8 text-center text-xs text-muted-foreground">没有说法</div> : null}
        </div>
      </Card>
    </section>
  );
}

/** 事实库在「系统设置 · 品牌事实」维护；这里只给入口和覆盖概况 */
export function FactLibraryEntry() {
  const rows = useFactRows();
  const active = rows.filter((f) => f.active);
  const withContradiction = rows.filter((f) => f.contradicted > 0);
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="品牌事实库"
      />
      <Card className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border/70 bg-card px-5 py-4 shadow-none">
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs">
          <span>
            <span className="text-muted-foreground">启用中 </span>
            <span className="font-semibold tabular-nums">{active.length}</span>
            <span className="text-muted-foreground"> / {rows.length} 条</span>
          </span>
          <span>
            <span className="text-muted-foreground">有说法与之矛盾 </span>
            <span className={cn("font-semibold tabular-nums", withContradiction.length > 0 && "text-rose-600")}>{withContradiction.length}</span>
            <span className="text-muted-foreground"> 条{withContradiction.length ? `（${withContradiction.map((f) => f.id).join("、")}）` : ""}</span>
          </span>
        </div>
        <Link
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary px-3 text-xs font-medium text-foreground hover:bg-muted"
          href="/facts"
        >
          管理品牌事实
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Card>
    </section>
  );
}

export function AccuracyContent({ notify }: { notify?: (message: string) => void }) {
  const [analysis, setAnalysis] = useState<FactClaim | null>(null);
  return (
    <>
      <AccuracyMetrics />
      <AccuracyTrend />
      <TopInaccurateClaims onOpen={setAnalysis} />
      <InaccuracyDrivers />
      <ClaimsTable notify={notify} />
      <FactBreakdown />
      <FactLibraryEntry />
      <ClaimAnalysisDrawer claim={analysis} onClose={() => setAnalysis(null)} />
    </>
  );
}
