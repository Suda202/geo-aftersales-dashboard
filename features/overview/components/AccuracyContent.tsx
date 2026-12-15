"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, CircleCheck, CircleDashed, CircleHelp, CircleX, RotateCcw } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { accuracyTrend, brandFacts, factClaims, type FactClaim, type FactVerdict } from "@/features/overview/data/perception.mock";
import { AnswerSources, ClaimDrawer, EvidenceMeta, useClaimDrawer } from "@/features/overview/components/ClaimDrawer";
import { PerceptionSummary } from "@/features/overview/components/MetricTrend";
import { ClaimCitations } from "@/features/overview/components/ProfoundInsights";
import { SectionIntro } from "@/features/overview/components/primitives";

const verdictTone = {
  支持: { chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300", icon: CircleCheck, label: "正确" },
  矛盾: { chip: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300", icon: CircleX, label: "错误" },
  无法判定: { chip: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300", icon: CircleDashed, label: "无法判定" },
  未覆盖: { chip: "bg-muted text-muted-foreground", icon: CircleHelp, label: "未覆盖" },
} satisfies Record<FactVerdict, { chip: string; icon: typeof CircleCheck; label: string }>;
const verdicts = ["矛盾", "支持", "无法判定", "未覆盖"] as const;
type Filter = FactVerdict | "全部";
const points = accuracyTrend.map(({ date, value }) => ({ date, value }));
const groupCols = "grid grid-cols-[minmax(0,1fr)_56px] items-center gap-2 px-3 sm:gap-4 sm:px-4";
const claimCols = "grid grid-cols-[minmax(0,1fr)_66px_30px] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_88px_56px] sm:gap-4 sm:px-4";
const factFor = (claim: FactClaim) => brandFacts.find((fact) => fact.id === claim.factId);

function VerdictChip({ verdict }: { verdict: FactVerdict }) {
  const { chip, icon: Icon, label } = verdictTone[verdict];
  return <span className={cn("inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-medium sm:px-2", chip)}><Icon size={11} />{label}</span>;
}

function ClaimsTable({ claims, filter, onFilter, onClaim }: { claims: FactClaim[]; filter: Filter; onFilter: (filter: Filter) => void; onClaim: (id: string, trigger: HTMLElement) => void }) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const byCategory = new Map<string, FactClaim[]>();
  for (const claim of claims) {
    if (filter !== "全部" && claim.verdict !== filter) continue;
    const category = factFor(claim)?.category ?? "其他";
    const group = byCategory.get(category) ?? [];
    group.push(claim);
    byCategory.set(category, group);
  }
  const groups = [...byCategory].map(([category, rows]) => ({
    category,
    rows: rows.sort((a, b) => b.repeatChats - a.repeatChats),
    count: rows.reduce((sum, claim) => sum + claim.repeatChats, 0),
  })).sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, "zh"));
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title="说法明细" right={
        <div aria-label="按判定筛选" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-md border border-border bg-card p-0.5" role="group">
          {([...verdicts, "全部"] as const).map((value) => (
            <button aria-pressed={filter === value} className={cn("rounded px-2 py-1.5 text-xs font-medium active:scale-95 sm:px-3", filter === value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")} data-claim-focus-fallback={filter === value ? "" : undefined} key={value} onClick={() => { setOpenCategory(null); onFilter(value); }} type="button">
              {value === "全部" ? "全部" : verdictTone[value].label}
            </button>
          ))}
        </div>
      } />
      <Card className="min-w-0 overflow-hidden border-border/70 p-0 shadow-none">
        <div className={cn(groupCols, "border-b border-border/60 bg-muted/20 py-2.5 text-[11px] text-muted-foreground")}><span>类别</span><span className="text-right">次数</span></div>
        {groups.map(({ category, count, rows }) => {
          const expanded = category === openCategory;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={category}>
              <button aria-expanded={expanded} className={cn(groupCols, "w-full py-2.5 text-left text-xs hover:bg-muted/30 active:bg-muted/50")} onClick={() => setOpenCategory(expanded ? null : category)} type="button">
                <span className="flex items-start gap-1.5"><ChevronDown className={cn("mt-0.5 shrink-0 text-muted-foreground", !expanded && "-rotate-90")} size={13} /><span className="font-semibold">{category}<span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{rows.length} 条说法</span></span></span>
                <span className="text-right tabular-nums">{count}</span>
              </button>
              {expanded ? <div className="divide-y divide-border/40 border-t border-border/40 bg-muted/20">
                <div className={cn(claimCols, "py-2 text-[11px] text-muted-foreground")}><span className="pl-3">说法</span><span className="hidden sm:block">核对依据</span><span>判定</span><span className="text-right">次数</span></div>
                {rows.map((claim) => (
                  <button aria-haspopup="dialog" className={cn(claimCols, "w-full py-2.5 text-left text-xs hover:bg-muted/40 active:bg-muted/60")} key={claim.id} onClick={(e) => onClaim(claim.id, e.currentTarget)} type="button">
                    <span className="flex min-w-0 items-start gap-1 pl-3"><ChevronRight className="mt-0.5 shrink-0 text-muted-foreground" size={12} /><span className="break-words">{claim.text}</span></span>
                    <span className="hidden break-words text-muted-foreground sm:block">{claim.verdict === "未覆盖" ? "—" : factFor(claim)?.text ?? "—"}</span>
                    <VerdictChip verdict={claim.verdict} />
                    <span className="text-right tabular-nums">{claim.repeatChats}</span>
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
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><VerdictChip verdict={claim.verdict} /><span>{claim.repeatChats} 条回答 · {claim.repeatPlatforms} 个平台</span></div>
      <EvidenceMeta platform={claim.platform} prompt={claim.prompt} region={claim.region} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="min-w-0 border-border/70 p-3 shadow-none sm:p-4">
          <h3 className="m-0 mb-2 text-xs font-semibold">AI 原文</h3>
          <blockquote className="m-0 break-words text-sm leading-6">{claim.quote}</blockquote>
        </Card>
        <Card className="min-w-0 border-border/70 p-3 shadow-none sm:p-4">
          <h3 className="m-0 mb-2 text-xs font-semibold">核对依据</h3>
          <p className="m-0 break-words text-sm leading-6">{fact?.text ?? (linkedFact ? "当前判定未采用核对依据" : "事实库暂无对应事实")}</p>
          {fact ? <p className="m-0 mt-2 text-xs text-muted-foreground">品牌事实 · {fact.category} · {fact.origin}</p> : null}
        </Card>
      </div>
      <AnswerSources sources={claim.sources} />
    </>
  );
}

export function AccuracyContent({ notify }: { notify?: (message: string) => void }) {
  const drawer = useClaimDrawer();
  const [filter, setFilter] = useState<Filter>("矛盾");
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
      <PerceptionSummary title="准确性概览" metric="已核查说法的准确率" tooltip="正确说法出现次数 ÷（正确 + 错误说法出现次数）；不含无法判定和未覆盖。" points={points} trendLabel="原始判定趋势" snapshotLabel={Object.values(edited).some(Boolean) ? "含人工改判" : undefined} rate={rate} labels={["正确", "错误"]} counts={[correct, wrong]} groups={[{ label: "常见错误说法", items: wrongClaims.slice(0, 3).map((claim) => ({ id: claim.id, label: claim.text, count: claim.repeatChats })) }]} onClaim={drawer.open} min={90} />
      <ClaimCitations claimLabel="错误说法" hits={wrongClaims.flatMap((claim) => claim.sources.map((source) => ({ id: claim.id, label: claim.text, count: claim.repeatChats, source })))} onClaim={drawer.open} />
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
