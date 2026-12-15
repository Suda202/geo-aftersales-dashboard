"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, CircleCheck, CircleDashed, CircleHelp, CircleX, RotateCcw } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { accuracyTrend, brandFacts, factClaims, type FactClaim, type FactVerdict } from "@/features/overview/data/perception.mock";
import { ClaimDrawer, useClaimDrawer } from "@/features/overview/components/ClaimDrawer";
import { ClaimBreakdown, claimAnswerKey, type ClaimAnswer } from "@/features/overview/components/ClaimBreakdown";
import { ClaimOccurrence, occurrenceDefinition } from "@/features/overview/components/ClaimOccurrence";
import { PerceptionSummary } from "@/features/overview/components/MetricTrend";
import { ClaimCitations } from "@/features/overview/components/ProfoundInsights";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";

const verdictTone = {
  支持: { chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300", icon: CircleCheck, label: "正确" },
  矛盾: { chip: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300", icon: CircleX, label: "错误" },
  无法判定: { chip: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300", icon: CircleDashed, label: "无法判定" },
  未覆盖: { chip: "bg-muted text-muted-foreground", icon: CircleHelp, label: "未覆盖" },
} satisfies Record<FactVerdict, { chip: string; icon: typeof CircleCheck; label: string }>;
const verdicts = ["矛盾", "支持", "无法判定", "未覆盖"] as const;
type Filter = "错误" | "未核实";
const points = accuracyTrend.map(({ date, value }) => ({ date, value }));
const groupCols = "grid grid-cols-[minmax(0,1fr)_100px] items-center gap-2 px-3 sm:gap-4 sm:px-4";
const claimCols = "grid grid-cols-[minmax(0,1fr)_80px] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_100px] sm:gap-4 sm:px-4";
const factFor = (claim: FactClaim) => brandFacts.find((fact) => fact.id === claim.factId);

function evidenceFor({ platform, region, qid, prompt, quote, sources }: FactClaim): ClaimAnswer {
  return { platform, region, qid, prompt, quote, sources };
}

function categoryOccurrence(rows: FactClaim[]) {
  if (rows.length === 1) return rows[0].repeatChats;
  if (rows.every((row) => row.repeatChats === 1)) return new Set(rows.map((row) => claimAnswerKey(evidenceFor(row)))).size;
  // Totals for these claims are known, but the complete answer IDs for repeat claims are not stored.
  return undefined;
}

function VerdictChip({ verdict }: { verdict: FactVerdict }) {
  const { chip, icon: Icon, label } = verdictTone[verdict];
  return <span className={cn("inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-medium sm:px-2", chip)}><Icon size={11} />{label}</span>;
}

function ClaimsTable({ claims, filter, onFilter, onClaim }: { claims: FactClaim[]; filter: Filter; onFilter: (filter: Filter) => void; onClaim: (id: string, trigger: HTMLElement) => void }) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const byCategory = new Map<string, FactClaim[]>();
  for (const claim of claims) {
    if (filter === "错误" ? claim.verdict !== "矛盾" : claim.verdict !== "无法判定" && claim.verdict !== "未覆盖") continue;
    const category = factFor(claim)?.category ?? "其他";
    const group = byCategory.get(category) ?? [];
    group.push(claim);
    byCategory.set(category, group);
  }
  const groups = [...byCategory].map(([category, rows]) => ({
    category,
    rows: rows.sort((a, b) => b.repeatChats - a.repeatChats),
    count: categoryOccurrence(rows),
  })).sort((a, b) => (b.count ?? -1) - (a.count ?? -1) || a.category.localeCompare(b.category, "zh"));
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title="说法明细" tooltip={occurrenceDefinition} />
      <div className="w-fit" data-claim-focus-fallback tabIndex={-1}>
        <SegmentPills<Filter> value={filter} onChange={(value) => { setOpenCategory(null); onFilter(value); }} options={[{ value: "错误", label: "错误" }, { value: "未核实", label: "未核实" }]} />
      </div>
      <Card className="min-w-0 overflow-hidden border-border/70 p-0 shadow-none">
        <div className={cn(groupCols, "border-b border-border/60 bg-muted/20 py-2.5 text-[11px] text-muted-foreground")}><span>评价维度</span><span className="text-right">出现率</span></div>
        {groups.map(({ category, count, rows }) => {
          const expanded = category === openCategory;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={category}>
              <button aria-expanded={expanded} className={cn(groupCols, "w-full py-2.5 text-left text-xs hover:bg-muted/30 active:bg-muted/50")} onClick={() => setOpenCategory(expanded ? null : category)} type="button">
                <span className="flex items-start gap-1.5"><ChevronDown className={cn("mt-0.5 shrink-0 text-muted-foreground", !expanded && "-rotate-90")} size={13} /><span className="font-semibold">{category}<span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{rows.length} 条说法</span></span></span>
                <span title={count === undefined ? "缺少完整的回答记录，无法对该类别去重" : undefined}><ClaimOccurrence count={count} /></span>
              </button>
              {expanded ? <div className="divide-y divide-border/40 border-t border-border/40 bg-muted/20">
                <div className={cn(claimCols, "py-2 text-[11px] text-muted-foreground")}><span className="pl-3">{filter === "错误" ? "错误说法" : "未核实说法"}</span><span className="hidden sm:block">核对依据</span><span className="text-right">出现率</span></div>
                {rows.map((claim) => (
                  <button aria-haspopup="dialog" className={cn(claimCols, "w-full py-2.5 text-left text-xs hover:bg-muted/40 active:bg-muted/60")} key={claim.id} onClick={(e) => onClaim(claim.id, e.currentTarget)} type="button">
                    <span className="flex min-w-0 items-start gap-1 pl-3"><ChevronRight className="mt-0.5 shrink-0 text-muted-foreground" size={12} /><span className="min-w-0 break-words">{claim.text}<span className="mt-1 block text-[11px] text-muted-foreground sm:hidden">{claim.verdict === "未覆盖" ? "" : factFor(claim)?.text}</span></span></span>
                    <span className="hidden break-words text-muted-foreground sm:block">{claim.verdict === "未覆盖" ? "—" : factFor(claim)?.text ?? "—"}</span>
                    <ClaimOccurrence count={claim.repeatChats} />
                  </button>
                ))}
              </div> : null}
            </div>
          );
        })}
        {groups.length === 0 ? <p className="m-0 px-4 py-7 text-center text-xs text-muted-foreground">暂无匹配的说法</p> : null}
      </Card>
    </section>
  );
}

function ClaimEvidence({ claim }: { claim: FactClaim }) {
  const linkedFact = factFor(claim);
  const fact = claim.verdict === "未覆盖" ? undefined : linkedFact;
  const factText = fact?.text ?? (linkedFact ? "当前判定未采用核对依据" : "事实库暂无对应事实");
  const isWrong = claim.verdict === "矛盾";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <VerdictChip verdict={claim.verdict} />
        <span>出现率</span><ClaimOccurrence count={claim.repeatChats} showDelta={false} />
      </div>
      <Card className="grid min-w-0 divide-y divide-border/60 border-border/70 p-0 shadow-none sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <section className="grid min-w-0 content-start gap-2 p-3 sm:p-4">
          <h3 className="m-0 text-sm font-semibold">{isWrong ? "错在哪里" : "AI 说法"}</h3>
          {isWrong ? <p className="m-0 break-words text-sm leading-6">{claim.inaccuracyReason ?? "这条说法被判为错误，暂无记录具体原因。"}</p> : null}
          <blockquote className={cn("m-0 break-words text-sm leading-6", isWrong && "text-muted-foreground")}>{claim.quote}</blockquote>
        </section>
        <section className="grid min-w-0 content-start gap-2 p-3 sm:p-4">
          <h3 className="m-0 text-sm font-semibold">核对依据</h3>
          <p className="m-0 break-words text-sm leading-6">{factText}</p>
          {fact ? <p className="m-0 text-xs text-muted-foreground">品牌事实库 · {fact.origin}</p> : null}
        </section>
      </Card>
      <ClaimBreakdown answers={[evidenceFor(claim)]} appearanceCount={claim.repeatChats} claim={claim.text} fact={factText} />
    </>
  );
}

export function AccuracyContent({ notify }: { notify?: (message: string) => void }) {
  const drawer = useClaimDrawer();
  const [filter, setFilter] = useState<Filter>("错误");
  const [edited, setEdited] = useState<Partial<Record<string, FactVerdict>>>({});
  const claims = factClaims.map((claim) => ({ ...claim, verdict: edited[claim.id] ?? claim.verdict }));
  const selected = claims.find((claim) => claim.id === drawer.selectedId);
  const wrongClaims = claims.filter((claim) => claim.verdict === "矛盾").sort((a, b) => b.repeatChats - a.repeatChats);
  const correct = claims.reduce((total, claim) => total + (claim.verdict === "支持" ? claim.repeatChats : 0), 0);
  const wrong = wrongClaims.reduce((total, claim) => total + claim.repeatChats, 0);
  const rate = correct + wrong ? Math.round(1000 * correct / (correct + wrong)) / 10 : null;

  function editVerdict(claim: FactClaim, verdict?: FactVerdict) {
    setEdited((current) => ({ ...current, [claim.id]: verdict }));
    notify?.(verdict ? `已改判为${verdictTone[verdict].label}` : "已恢复原判定");
  }

  return (
    <>
      <PerceptionSummary title="准确性概览" metric="准确率" tooltip="正确说法出现次数 ÷（正确 + 错误说法出现次数）；不含无法判定和未覆盖。" points={points} snapshotLabel={Object.values(edited).some(Boolean) ? "含人工改判" : undefined} rate={rate} labels={["正确", "错误"]} groups={[{ label: "常见错误说法", items: wrongClaims.slice(0, 3).map((claim) => ({ id: claim.id, label: claim.text, occurrence: claim.repeatChats })) }]} onClaim={drawer.open} min={90} />
      <ClaimCitations claimLabel="错误说法" hits={wrongClaims.flatMap((claim) => claim.sources.map((source) => ({ id: claim.id, label: claim.text, count: claim.repeatChats, quote: claim.quote, source })))} onClaim={drawer.open} />
      <ClaimsTable claims={claims} filter={filter} onFilter={setFilter} onClaim={drawer.open} />
      {selected ? <ClaimDrawer title="说法核查详情" label={selected.text} onClose={drawer.close} returnFocus={drawer.returnFocus}>
        <ClaimEvidence claim={selected} />
        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
          <span className="text-xs font-medium text-muted-foreground">人工改判</span>
          {verdicts.map((verdict) => <Button aria-pressed={selected.verdict === verdict} className={cn("h-7 px-2.5 text-[11px]", selected.verdict === verdict && "bg-muted text-foreground")} disabled={verdict !== "未覆盖" && !factFor(selected)} key={verdict} onClick={() => editVerdict(selected, verdict)} size="sm" type="button" variant="ghost">{verdictTone[verdict].label}</Button>)}
          {edited[selected.id] ? <Button className="h-7 gap-1 px-2 text-[11px] text-muted-foreground" onClick={() => editVerdict(selected)} size="sm" type="button" variant="ghost"><RotateCcw size={11} />恢复判定</Button> : null}
        </div>
      </ClaimDrawer> : null}
    </>
  );
}
