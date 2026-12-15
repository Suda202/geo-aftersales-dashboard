"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, CircleCheck, CircleDashed, CircleHelp, CircleX, RotateCcw } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import {
  brandFacts,
  factClaims,
  type FactClaim,
  type FactVerdict,
} from "@/features/overview/data/perception.mock";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import { EvidenceMeta, SourceLink, uniqueSources } from "@/features/overview/components/SentimentDrilldown";
import { MetricTrend } from "@/features/overview/components/MetricTrend";
import { ContradictionSources } from "@/features/overview/components/ProfoundInsights";

// 准确性：品牌事实库 × AI 说法逐条核对（参考 Profound FactCheck、Peec Fact-checking）
// 说法原文、提示词、平台与引用页取自 Bewinch 2026-09-15 真实采集；事实库与判定为演示示例。

const verdictTone: Record<FactVerdict, { chip: string; icon: typeof CircleCheck; label: string }> = {
  支持: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CircleCheck, label: "正确" },
  矛盾: { chip: "bg-rose-50 text-rose-700 border-rose-200", icon: CircleX, label: "错误" },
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

/** 声明数按出现次数计：同一说法在几条回答里出现就算几条（对齐 Profound representation accuracy） */
function AccuracyMetrics({ claims }: { claims: FactClaim[] }) {
  const counts = useMemo(() => {
    const sum = (v: FactVerdict) => claims.filter((c) => c.verdict === v).reduce((n, c) => n + c.repeatChats, 0);
    const correct = sum("支持");
    const wrong = sum("矛盾");
    return { correct, wrong, uncovered: sum("未覆盖"), inconclusive: sum("无法判定"), rate: correct + wrong ? Math.round((correct / (correct + wrong)) * 1000) / 10 : null };
  }, [claims]);

  const tiles = [
    { label: "已核查说法的准确率", value: counts.rate === null ? "—" : `${counts.rate}%` },
    { label: "正确说法数", value: counts.correct },
    { label: "错误说法数", value: counts.wrong },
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
      <p className="col-span-full m-0 text-xs text-muted-foreground">无法判定 {counts.inconclusive} · 未覆盖 {counts.uncovered}</p>
    </section>
  );
}

function ClaimDetail({ claim, verdict }: { claim: FactClaim; verdict: FactVerdict }) {
  const fact = brandFacts.find((f) => f.id === claim.factId);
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
          disabled={!claim.factId && v !== "未覆盖"}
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
function ClaimsTable({ claims, edited, onEdit }: { claims: FactClaim[]; edited: Partial<Record<string, FactVerdict>>; onEdit: (claim: FactClaim, verdict?: FactVerdict) => void }) {
  const [filter, setFilter] = useState<"全部" | FactVerdict>("矛盾");
  const [open, setOpen] = useState<string | null>(factClaims.find((c) => c.verdict === "矛盾")?.id ?? null);
  const categoryOf = (claim: FactClaim) => brandFacts.find((fact) => fact.id === claim.factId)?.category ?? "其他";
  const matching = claims.filter((c) => filter === "全部" || c.verdict === filter);
  const rows = filter === "矛盾" ? matching.sort((a, b) => categoryOf(a).localeCompare(categoryOf(b), "zh") || b.repeatChats - a.repeatChats) : matching;
  const count = (v: FactVerdict) => claims.filter((c) => c.verdict === v).length;

  return (
    <section className="grid gap-3">
      <SectionIntro
        right={
          <SegmentPills
            onChange={setFilter}
            options={[
              { value: "矛盾", label: `${verdictTone["矛盾"].label} ${count("矛盾")}` },
              { value: "支持", label: `${verdictTone["支持"].label} ${count("支持")}` },
              { value: "无法判定", label: `无法判定 ${count("无法判定")}` },
              { value: "未覆盖", label: `未覆盖 ${count("未覆盖")}` },
              { value: "全部", label: `全部 ${claims.length}` },
            ]}
            value={filter}
          />
        }
        title="说法明细"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-0">
          <div className="grid grid-cols-[16px_minmax(0,1fr)_72px] lg:grid-cols-[16px_minmax(0,1.4fr)_minmax(0,1fr)_76px_88px_72px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
            <span />
            <span>说法</span>
            <span className="hidden lg:block">回答引用</span>
            <span className="hidden text-right lg:block">回答数</span>
            <span className="hidden lg:block">平台</span>
            <span className="text-right">判定</span>
          </div>
          {rows.map((c, index) => {
            const isOpen = open === c.id;
            const verdict = c.verdict;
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
                        onChange={(v) => { setFilter(v); onEdit(c, v); }}
                        onRestore={() => { setFilter(factClaims.find((claim) => claim.id === c.id)?.verdict ?? "全部"); onEdit(c); }}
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

export function AccuracyContent({ notify }: { notify?: (message: string) => void }) {
  const [edited, setEdited] = useState<Partial<Record<string, FactVerdict>>>({});
  const claims = useMemo(() => factClaims.map((c) => ({ ...c, verdict: edited[c.id] ?? c.verdict })), [edited]);

  function editVerdict(claim: FactClaim, verdict?: FactVerdict) {
    setEdited((current) => ({ ...current, [claim.id]: verdict }));
    notify?.(verdict ? `已改判为${verdictTone[verdict].label}` : "已恢复原判定");
  }

  return (
    <>
      <AccuracyMetrics claims={claims} />
      <MetricTrend title="准确率趋势" points={[]} />
      <ClaimsTable claims={claims} edited={edited} onEdit={editVerdict} />
      <ContradictionSources claims={claims} />
    </>
  );
}
