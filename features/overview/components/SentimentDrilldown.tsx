"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/ui";
import { cn } from "@/lib/utils";
import { sentimentThemes, type SentimentClaim } from "@/features/overview/data/perception.mock";
import { AnswerSources, ClaimDrawer, EvidenceMeta, useClaimDrawer } from "@/features/overview/components/ClaimDrawer";
import { PerceptionSummary } from "@/features/overview/components/MetricTrend";
import { ClaimCitations } from "@/features/overview/components/ProfoundInsights";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import type { TrendPoint } from "@/features/shared/components/charts";

type Polarity = "全部" | SentimentClaim["polarity"];
type ThemeClaim = SentimentClaim & { id: string; theme: string };
const themes = sentimentThemes.map(({ theme, claims }, i) => ({
  theme,
  claims: claims.map((claim, j): ThemeClaim => ({ ...claim, theme, id: `${i}:${j}` })).sort((a, b) => b.count - a.count),
})).map((t) => {
  const count = t.claims.reduce((sum, claim) => sum + claim.count, 0);
  const positive = t.claims.reduce((sum, claim) => sum + (claim.polarity === "正向" ? claim.count : 0), 0);
  return { ...t, count, rate: count ? Math.round(1000 * positive / count) / 10 : null };
}).sort((a, b) => b.count - a.count);
const allClaims = themes.flatMap((theme) => theme.claims).sort((a, b) => b.count - a.count);
const citationHits = allClaims.filter((claim) => claim.polarity === "负向").flatMap(({ id, label, count, examples }) =>
  examples.flatMap((example) => example.sources.map((source) => ({ id, label, count, source }))),
);
const summaryGroups = (["正向", "负向"] as const).map((kind) => ({ label: `常见${kind}说法`, items: allClaims.filter((claim) => claim.polarity === kind).slice(0, 2) }));
const rowCols = "grid grid-cols-[minmax(0,1fr)_58px_50px] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1fr)_110px_82px] sm:gap-4 sm:px-4";

function PolarityLabel({ polarity }: { polarity: SentimentClaim["polarity"] }) {
  return <span className={cn("w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", polarity === "正向" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300")}>{polarity}</span>;
}

function SentimentThemeBreakdown({ onClaim }: { onClaim: (id: string, trigger: HTMLElement) => void }) {
  const [polarity, setPolarity] = useState<Polarity>("全部");
  const [openTheme, setOpenTheme] = useState<string | null>(null);
  const visibleThemes = themes.map((t) => ({ ...t, visibleClaims: t.claims.filter((c) => polarity === "全部" || c.polarity === polarity) })).filter((t) => t.visibleClaims.length > 0);
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title="全部主题" tooltip="主题的占比与次数按全部说法计算，筛选只控制下方显示哪些说法。" right={<SegmentPills value={polarity} onChange={setPolarity} options={[{ value: "全部", label: "全部" }, { value: "正向", label: "正向" }, { value: "负向", label: "负向" }]} />} />
      <Card className="min-w-0 overflow-hidden border-border/70 p-0 shadow-none">
        <div className={cn(rowCols, "border-b border-border/60 bg-muted/20 py-2.5 text-[11px] text-muted-foreground")}><span>主题</span><span>正向占比</span><span className="text-right">次数</span></div>
        {visibleThemes.map(({ theme, count, rate, visibleClaims }) => {
          const expanded = theme === openTheme;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={theme}>
              <button aria-expanded={expanded} className={cn(rowCols, "w-full py-2.5 text-left text-xs hover:bg-muted/30 active:bg-muted/50")} onClick={() => setOpenTheme(expanded ? null : theme)} type="button">
                <span className="flex min-w-0 items-start gap-1.5"><ChevronDown className={cn("mt-0.5 shrink-0 text-muted-foreground", !expanded && "-rotate-90")} size={13} /><span className="break-words font-semibold">{theme}<span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{visibleClaims.length} 条说法</span></span></span>
                <span aria-label={rate === null ? undefined : `正向 ${rate}%`} className="grid w-fit gap-1 tabular-nums"><span>{rate === null ? "—" : `${rate}%`}</span>{rate !== null ? <span aria-hidden="true" className="flex h-1 w-11 overflow-hidden rounded-full bg-rose-600 dark:bg-rose-400 sm:w-20"><span className="bg-emerald-600 dark:bg-emerald-400" style={{ width: `${rate}%` }} /></span> : null}</span>
                <span className="text-right tabular-nums">{count}</span>
              </button>
              {expanded ? <div className="divide-y divide-border/40 border-t border-border/40 bg-muted/20">
                {visibleClaims.map((claim) => (
                  <button aria-haspopup="dialog" className={cn(rowCols, "w-full py-2.5 text-left text-xs hover:bg-muted/40 active:bg-muted/60")} key={claim.id} onClick={(e) => onClaim(claim.id, e.currentTarget)} type="button">
                    <span className="flex min-w-0 items-start gap-1.5 pl-3"><ChevronRight className="mt-0.5 shrink-0 text-muted-foreground" size={12} /><span className="break-words">{claim.label}</span></span>
                    <PolarityLabel polarity={claim.polarity} />
                    <span className="text-right tabular-nums">{claim.count}</span>
                  </button>
                ))}
              </div> : null}
            </div>
          );
        })}
        {visibleThemes.length === 0 ? <p className="m-0 px-4 py-7 text-center text-xs text-muted-foreground">暂无匹配的说法</p> : null}
      </Card>
    </section>
  );
}

export function SentimentContent({ points, rate, snapshotDate }: { points: TrendPoint[]; rate: number | null; snapshotDate?: string }) {
  const drawer = useClaimDrawer();
  const selected = allClaims.find((claim) => claim.id === drawer.selectedId);
  return (
    <>
      <PerceptionSummary title="情感概览" metric="正向情感占比" tooltip="正向说法数 ÷（正向 + 负向说法数）" points={points} snapshotLabel={snapshotDate ? `截至 ${snapshotDate} 的统计` : undefined} rate={rate} labels={["正向", "负向"]} groups={summaryGroups} onClaim={drawer.open} min={85} />
      <ClaimCitations claimLabel="负向说法" hits={citationHits} onClaim={drawer.open} />
      <SentimentThemeBreakdown onClaim={drawer.open} />
      {selected ? <ClaimDrawer title="说法详情" label={selected.label} onClose={drawer.close} returnFocus={drawer.returnFocus}>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><PolarityLabel polarity={selected.polarity} /><span>{selected.theme} · {selected.count} 次</span>{selected.platforms.length > 0 && <span>· {selected.platforms.join(" / ")}</span>}</div>
        <section className="grid gap-2.5">
          <h3 className="m-0 text-sm font-semibold">AI 原文</h3>
          {selected.examples.length > 0 && selected.count > selected.examples.length ? <p className="m-0 text-xs text-muted-foreground">共 {selected.count} 次判读，此处展示 {selected.examples.length} 条回答原文</p> : null}
          {selected.examples.map((example, i) => (
            <Card className="grid gap-2.5 border-border/70 p-3 shadow-none sm:p-4" key={i}>
              <EvidenceMeta platform={example.platform} region={example.region} prompt={example.question} />
              <blockquote className="m-0 break-words text-sm leading-6">{example.sentence}</blockquote>
              <AnswerSources sources={example.sources} />
            </Card>
          ))}
          {selected.examples.length === 0 ? <p className="m-0 text-xs text-muted-foreground">暂无可查看的原文</p> : null}
        </section>
      </ClaimDrawer> : null}
    </>
  );
}
