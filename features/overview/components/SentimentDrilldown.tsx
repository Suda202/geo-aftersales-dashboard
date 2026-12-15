"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, MessageSquareText } from "lucide-react";
import { Card } from "@/ui";
import { cn } from "@/lib/utils";
import { sentimentThemes, type SentimentClaim } from "@/features/overview/data/perception.mock";
import { ClaimDrawer, useClaimDrawer } from "@/features/overview/components/ClaimDrawer";
import evidence from "@/features/overview/data/bewinch-claim-evidence.json";
import { ClaimBreakdown, claimAnswerKey, type ClaimAnswer } from "@/features/overview/components/ClaimBreakdown";
import { CitedWebsites, ClaimOccurrence, occurrenceDefinition } from "@/features/overview/components/ClaimOccurrence";
import { PerceptionSummary } from "@/features/overview/components/MetricTrend";
import { ClaimCitations } from "@/features/overview/components/ProfoundInsights";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import type { TrendPoint } from "@/features/shared/components/charts";

type Polarity = "全部" | SentimentClaim["polarity"];
type ThemeClaim = SentimentClaim & { id: string; theme: string; answers: ClaimAnswer[] };
const claimSummaries: Record<string, string> = {
  免安装零管线: "AI 认为 Bewinch 台式净饮机无需接水管或打孔，注水插电即可使用，适合不方便改动厨房管线的家庭和租客。",
  机身超薄省空间: "AI 常把机身较浅、占用台面空间少列为 Bewinch G3 的优点，尤其是在台面纵深有限时。",
  矿化净水口感: "AI 提到，部分 Bewinch 机型在反渗透净化后还会补充矿物质，并把这一设计与饮水口感联系起来。",
  多档控温冲奶: "AI 把多档出水温度列为常见优点，认为它能满足冲奶、泡茶等不同用水需求。",
  小户型租房适配: "AI 常向小户型租客推荐 Bewinch，理由是机身紧凑且无需改动水路。",
  水箱便携摆放: "AI 认为侧置原水箱便于从侧面加水，也能留出台面的主要使用空间。",
  综合推荐首选: "在对比台式净饮机时，有回答把 Bewinch 作为首选，尤其看重免安装和小空间适配。",
  滤芯成本透明: "AI 肯定了 Bewinch 公开滤芯年度费用估算，认为用户可以提前了解维护开支。",
  加水耗材负担: "AI 提到，免接管的台式设计需要手动给水箱加水，用水量大的家庭会更频繁地补水。也有回答提醒，定期更换滤芯会带来持续开支。",
  污染物去除较差: "AI 指出，主流测评更常将其他品牌列为污染物去除方面的首选；这条回答没有给出 Bewinch 的同条件实测数据。",
  滤芯寿命较差: "AI 指出，主流测评更常将其他品牌列为滤芯寿命方面的首选；回答没有给出 Bewinch 的实际滤芯寿命。",
  性价比较差: "AI 指出，主流测评更常把其他品牌列为性价比首选；回答没有列出可直接对照的费用。",
  机身紧凑度较差: "当买家特别在意台面占用时，AI 更倾向于推荐 Sterra 等小占地机型。",
  矿化控温数据有限: "AI 认为 Bewinch 的矿化和可调热水功能缺少足够的第三方数据，因此难以横向比较。",
};
const answerMap: Record<string, ClaimAnswer[]> = evidence.claims;
const themes = sentimentThemes.map(({ theme, claims }, i) => ({
  theme,
  claims: claims.map((claim, j): ThemeClaim => ({ ...claim, theme, id: `${i}:${j}`, answers: answerMap[claim.label] ?? [] })).sort((a, b) => b.answers.length - a.answers.length),
})).map((t) => {
  const count = t.claims.reduce((sum, claim) => sum + claim.count, 0);
  const positive = t.claims.reduce((sum, claim) => sum + (claim.polarity === "正向" ? claim.count : 0), 0);
  const answers = t.claims.flatMap((claim) => claim.answers);
  return { ...t, answers, occurrence: new Set(answers.map(claimAnswerKey)).size, rate: count ? Math.round(1000 * positive / count) / 10 : null };
}).sort((a, b) => b.occurrence - a.occurrence);
const allClaims = themes.flatMap((theme) => theme.claims).sort((a, b) => b.answers.length - a.answers.length);
const citationHits = allClaims.filter((claim) => claim.polarity === "负向").flatMap(({ id, label, answers }) =>
  answers.flatMap((answer) => answer.sources.map((source) => ({ id, label, count: answers.length, source, quote: answer.quote }))),
);
const summaryGroups = (["正向", "负向"] as const).map((kind) => ({ label: `常见${kind}说法`, items: allClaims.filter((claim) => claim.polarity === kind).slice(0, 3).map(({ id, label, answers }) => ({ id, label, occurrence: answers.length })) }));
const rowCols = "grid grid-cols-[minmax(0,1fr)_68px_70px] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1.5fr)_105px_minmax(84px,1fr)_100px] sm:gap-4 sm:px-4";

function PolarityLabel({ polarity }: { polarity: SentimentClaim["polarity"] }) {
  return <span className={cn("w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", polarity === "正向" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300")}>{polarity}</span>;
}

function SentimentThemeBreakdown({ onClaim }: { onClaim: (id: string, trigger: HTMLElement) => void }) {
  const [polarity, setPolarity] = useState<Polarity>("全部");
  const [openTheme, setOpenTheme] = useState<string | null>(null);
  const visibleThemes = themes.map((t) => ({ ...t, visibleClaims: t.claims.filter((c) => polarity === "全部" || c.polarity === polarity) })).filter((t) => t.visibleClaims.length > 0);
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title="全部评价维度" tooltip={occurrenceDefinition} right={<SegmentPills value={polarity} onChange={setPolarity} options={[{ value: "全部", label: "全部" }, { value: "正向", label: "正向" }, { value: "负向", label: "负向" }]} />} />
      <Card className="min-w-0 overflow-hidden border-border/70 p-0 shadow-none">
        <div className={cn(rowCols, "border-b border-border/60 bg-muted/20 py-2.5 text-[11px] text-muted-foreground")}><span>评价维度</span><span className="text-right">出现率</span><span className="hidden sm:block">引用网站</span><span className="text-right">正向占比</span></div>
        {visibleThemes.map(({ theme, answers, occurrence, rate, visibleClaims }) => {
          const expanded = theme === openTheme;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={theme}>
              <button aria-expanded={expanded} className={cn(rowCols, "w-full py-2.5 text-left text-xs hover:bg-muted/30 active:bg-muted/50")} onClick={() => setOpenTheme(expanded ? null : theme)} type="button">
                <span className="flex min-w-0 items-start gap-1.5"><ChevronDown className={cn("mt-0.5 shrink-0 text-muted-foreground", !expanded && "-rotate-90")} size={13} /><span className="break-words font-semibold">{theme}<span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{visibleClaims.length} 条说法</span></span></span>
                <ClaimOccurrence count={occurrence} />
                <span className="hidden sm:block"><CitedWebsites sources={answers.flatMap((a) => a.sources)} /></span>
                <span className="grid justify-items-end gap-1"><ClaimOccurrence percentage={rate} />{rate !== null ? <span aria-hidden="true" className="flex h-1 w-11 overflow-hidden rounded-full bg-rose-600 dark:bg-rose-400 sm:w-20"><span className="bg-emerald-600 dark:bg-emerald-400" style={{ width: `${rate}%` }} /></span> : null}</span>
              </button>
              {expanded ? <div className="divide-y divide-border/40 border-t border-border/40 bg-muted/20">
                {visibleClaims.map((claim) => (
                  <button aria-haspopup="dialog" className={cn(rowCols, "w-full py-2.5 text-left text-xs hover:bg-muted/40 active:bg-muted/60")} key={claim.id} onClick={(e) => onClaim(claim.id, e.currentTarget)} type="button">
                    <span className="flex min-w-0 items-start gap-1.5 pl-3"><ChevronRight className="mt-0.5 shrink-0 text-muted-foreground" size={12} /><span className="min-w-0 break-words">{claim.label}<span className="mt-1 block sm:hidden"><CitedWebsites sources={claim.answers.flatMap((a) => a.sources)} /></span></span></span>
                    <ClaimOccurrence count={claim.answers.length} />
                    <span className="hidden sm:block"><CitedWebsites sources={claim.answers.flatMap((a) => a.sources)} /></span>
                    <span className="justify-self-end"><PolarityLabel polarity={claim.polarity} /></span>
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

export function SentimentContent({ points, rate }: { points: TrendPoint[]; rate: number | null }) {
  const drawer = useClaimDrawer();
  const selected = allClaims.find((claim) => claim.id === drawer.selectedId);
  return (
    <>
      <PerceptionSummary title="情感概览" metric="正向情感占比" tooltip="正向说法数 ÷（正向 + 负向说法数）" points={points} rate={rate} labels={["正向", "负向"]} groups={summaryGroups} onClaim={drawer.open} min={85} />
      <ClaimCitations claimLabel="负向说法" hits={citationHits} onClaim={drawer.open} />
      <SentimentThemeBreakdown onClaim={drawer.open} />
      {selected ? <ClaimDrawer title="说法详情" label={selected.label} onClose={drawer.close} returnFocus={drawer.returnFocus}>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><PolarityLabel polarity={selected.polarity} /><span>{selected.theme}</span></div>
        <Card className="grid min-w-0 divide-y divide-border/60 border-border/70 p-0 shadow-none sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:divide-x sm:divide-y-0">
          <section className="grid content-start gap-2 p-4">
            <h3 className="m-0 flex items-center gap-2 text-sm font-semibold"><MessageSquareText aria-hidden="true" size={15} />AI 怎么说</h3>
            <p className="m-0 break-words text-sm leading-6">{claimSummaries[selected.label] ?? "暂无说法摘要"}</p>
            <p className="m-0 text-xs text-muted-foreground">{[...new Set(selected.answers.map((answer) => answer.platform))].join(" / ")}</p>
          </section>
          <section className="grid content-center justify-items-start gap-1.5 p-4" aria-label="说法出现率">
            <div className="text-2xl font-semibold tracking-tight"><ClaimOccurrence count={selected.answers.length} /></div>
            <p className="m-0 text-xs text-muted-foreground">包含该说法的回答占比</p>
          </section>
        </Card>
        <ClaimBreakdown answers={selected.answers} appearanceCount={selected.answers.length} claim={selected.label} />
      </ClaimDrawer> : null}
    </>
  );
}
