"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, CircleCheck, CircleHelp, CircleX, RotateCcw } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { DeltaText } from "@/features/shared/components/DeltaText";
import {
  brandFacts,
  factCheckTrend,
  factClaims,
  type BrandFact,
  type FactClaim,
  type FactVerdict,
} from "@/features/overview/data/perception.mock";
import { SearchInput, SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import { EvidenceMeta, SourceLink, uniqueSources } from "@/features/overview/components/SentimentDrilldown";

// 准确性：品牌事实库 × AI 说法逐条核对（对齐 Profound FactCheck、Peec Fact-checking）
// 说法原文、提示词、平台与引用页取自 Bewinch 2026-09-15 真实采集；事实库与判定为演示示例。

const verdictTone: Record<FactVerdict, { chip: string; icon: typeof CircleCheck; label: string }> = {
  支持: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CircleCheck, label: "支持" },
  矛盾: { chip: "bg-rose-50 text-rose-700 border-rose-200", icon: CircleX, label: "矛盾" },
  未覆盖: { chip: "bg-muted text-muted-foreground border-border", icon: CircleHelp, label: "未覆盖" },
};

function VerdictChip({ verdict }: { verdict: FactVerdict }) {
  const tone = verdictTone[verdict];
  const Icon = tone.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", tone.chip)}>
      <Icon size={11} />
      {tone.label}
    </span>
  );
}

type FactRow = BrandFact & { supported: number; contradicted: number; claims: FactClaim[] };

function useFactRows() {
  return useMemo<FactRow[]>(
    () =>
      brandFacts.map((f) => {
        const claims = factClaims.filter((c) => c.factId === f.id);
        return {
          ...f,
          supported: claims.filter((c) => c.verdict === "支持").length,
          contradicted: claims.filter((c) => c.verdict === "矛盾").length,
          claims,
        };
      }),
    []
  );
}

export function AccuracyMetrics() {
  const counts = useMemo(() => {
    const checked = factClaims.filter((c) => c.verdict !== "未覆盖");
    const contradicted = factClaims.filter((c) => c.verdict === "矛盾");
    const uncovered = factClaims.filter((c) => c.verdict === "未覆盖");
    return {
      contradictionRate: checked.length ? Math.round((contradicted.length / checked.length) * 1000) / 10 : 0,
      contradictionChats: contradicted.reduce((n, c) => n + c.repeatChats, 0),
      uncovered: uncovered.length,
      checked: checked.length,
    };
  }, []);

  const tiles = [
    {
      label: "矛盾率",
      value: `${counts.contradictionRate}%`,
      note: `${counts.checked - factClaims.filter((c) => c.verdict === "矛盾").length} 条支持 / ${factClaims.filter((c) => c.verdict === "矛盾").length} 条矛盾`,
      delta: -1.8,
      lowerBetter: true,
    },
    {
      label: "被矛盾说法波及的回答",
      value: `${counts.contradictionChats}`,
      note: "同一条说法在多少条回答里重复出现",
      delta: 3,
      lowerBetter: true,
    },
    {
      label: "没有对应事实的说法",
      value: `${counts.uncovered}`,
      note: "事实库没写到的说法，先补事实再看判定",
      delta: 0,
      lowerBetter: true,
    },
    {
      label: "已启用事实",
      value: `${brandFacts.filter((f) => f.active).length} / ${brandFacts.length}`,
      note: "停用的事实不参与核对",
      delta: 0,
      lowerBetter: false,
    },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {tiles.map((t) => (
        <Card className="rounded-lg border border-border/70 bg-card p-5 shadow-none" key={t.label}>
          <p className="m-0 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {t.label}
          </p>
          <p className="m-0 mt-2 flex items-baseline gap-2 text-2xl font-semibold tracking-tight">
            {t.value}
            {t.delta !== 0 ? <span className="text-sm"><DeltaText delta={t.delta} digits={t.label === "矛盾率" ? 1 : 0} lowerIsBetter={t.lowerBetter} unit={t.label === "矛盾率" ? "%" : ""} /></span> : null}
          </p>
          <p className="m-0 mt-1 text-[11px] leading-5 text-muted-foreground">{t.note}</p>
        </Card>
      ))}
    </section>
  );
}

export function FactCheckSummary() {
  const rows = useFactRows();
  const trend = factCheckTrend.map((d) => ({ date: d.date, support: d.支持, conflict: d.矛盾 }));
  const counted = { support: 0, conflict: 0 };
  for (const c of factClaims) {
    if (c.verdict === "支持") counted.support += 1;
    if (c.verdict === "矛盾") counted.conflict += 1;
  }
  const rate = counted.support + counted.conflict ? Math.round((counted.conflict / (counted.support + counted.conflict)) * 1000) / 10 : 0;
  const contradicted = rows.filter((r) => r.contradicted > 0).sort((a, b) => b.contradicted - a.contradicted);
  const supported = rows.filter((r) => r.supported > 0 && r.contradicted === 0).sort((a, b) => b.supported - a.supported);
  const silent = rows.filter((r) => r.claims.length === 0);

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="说法来自带「准确性」分析类型的提示词；每条说法对照启用中的品牌事实，判定支持、矛盾或没有对应事实。"
        title="说法核对总览"
        tooltip="矛盾率 = 矛盾说法 ÷（支持 + 矛盾）。没有对应事实的说法不进分母：这类不是 AI 说错，而是我们没给可核对的事实。"
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.06fr)_minmax(360px,0.94fr)]">
        <Card className="flex min-h-[320px] flex-col rounded-lg border border-border/70 bg-card p-0 shadow-none">
          <div className="px-5 pt-4">
            <p className="m-0 text-xs font-medium text-muted-foreground">矛盾率</p>
            <p className="m-0 mt-1 text-2xl font-semibold tracking-tight">
              {rate}%
              <span className="ml-2 text-sm"><DeltaText delta={-1.8} lowerIsBetter unit="%" /></span>
            </p>
          </div>
          <div className="flex-1 px-4 pb-3 pt-2">
            <MultiLineTrendChart
              data={trend}
              height={220}
              max={40}
              min={0}
              series={[
                { key: "support", label: "支持", color: "#10B981", area: true },
                { key: "conflict", label: "矛盾", color: "#F43F5E", area: false },
              ]}
              showLegend={false}
              unit=""
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-border/50 px-5 py-3.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-emerald-500" />支持</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-rose-500" />矛盾</span>
            <span className="ml-auto">演示：9/08–9/14 逐日核对条数</span>
          </div>
        </Card>
        <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
          <div className="px-5 pt-4">
            <p className="m-0 text-xs font-medium text-muted-foreground">按事实看核对结果</p>
          </div>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_56px_56px] gap-2 border-b border-border/60 px-5 pb-2 text-[11px] font-medium text-muted-foreground">
            <span>事实</span>
            <span className="text-right">支持</span>
            <span className="text-right">矛盾</span>
          </div>
          <div className="max-h-[248px] overflow-auto px-5">
            {[...contradicted, ...supported, ...silent].map((r) => (
              <div className="grid grid-cols-[minmax(0,1fr)_56px_56px] items-center gap-2 border-b border-border/50 py-2 text-xs last:border-b-0" key={r.id}>
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 rounded bg-muted px-1 text-[10px] tabular-nums text-muted-foreground">{r.id}</span>
                  <span className="truncate" title={r.text}>{r.text}</span>
                </span>
                <span className="text-right tabular-nums">{r.supported || <span className="text-muted-foreground/50">–</span>}</span>
                <span className={cn("text-right tabular-nums", r.contradicted > 0 && "font-semibold text-rose-600")}>
                  {r.contradicted || <span className="text-muted-foreground/50">–</span>}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

function ClaimDetail({ claim }: { claim: FactClaim }) {
  const fact = brandFacts.find((f) => f.id === claim.factId);
  return (
    <div className="grid gap-2 rounded-md border border-border/50 bg-muted/30 px-3 py-2.5">
      <EvidenceMeta platform={claim.platform} prompt={claim.prompt} qid={claim.qid} region={claim.region} />
      <blockquote className="m-0 border-l-2 border-border pl-2.5 text-xs leading-5">{claim.quote}</blockquote>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
        <VerdictChip verdict={claim.verdict} />
        {fact ? (
          <span className="text-muted-foreground">
            依事实 <span className="font-medium text-foreground/80">{fact.id}</span>：{fact.text}
          </span>
        ) : (
          <span className="text-muted-foreground">事实库没有对应条目，先补事实</span>
        )}
        <span className="text-muted-foreground">
          同说法 {claim.repeatChats} 条回答 / {claim.repeatPlatforms} 个平台
        </span>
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

export function ContradictionsBlock({ notify }: { notify?: (message: string) => void }) {
  const [open, setOpen] = useState<string | null>(factClaims.find((c) => c.verdict === "矛盾")?.id ?? null);
  const [edited, setEdited] = useState<Record<string, FactVerdict>>({});
  const [query, setQuery] = useState("");
  const contradicted = factClaims
    .filter((c) => c.verdict === "矛盾")
    .filter((c) => !query.trim() || c.quote.toLowerCase().includes(query.trim().toLowerCase()) || c.text.includes(query.trim()));

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="与品牌事实冲突的说法，按是否可改、影响面排序。先核对 AI 引用的页面，再决定改自有内容还是联系第三方。"
        right={<SearchInput onChange={setQuery} placeholder="搜索说法或原文" value={query} />}
        title="矛盾说法"
        tooltip="判定由模型逐条对照事实得出，可以人工改判并留下标记。改判只影响看板，不改采集到的回答原文。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        {contradicted.map((c) => {
          const isOpen = open === c.id;
          const verdict = edited[c.id] ?? c.verdict;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={c.id}>
              <button
                className="grid w-full grid-cols-[16px_minmax(0,1fr)_140px_80px] items-center gap-3 px-5 py-3 text-left text-xs hover:bg-muted/30"
                onClick={() => setOpen(isOpen ? null : c.id)}
                type="button"
              >
                {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-medium">{c.text}</span>
                  <span className="truncate text-[11px] text-muted-foreground">「{c.quote}」</span>
                </span>
                <span className="truncate text-[11px] text-muted-foreground">{c.sources[0]?.host ?? "无引用来源"}</span>
                <span className="flex items-center justify-end gap-1.5"><VerdictChip verdict={verdict} /></span>
              </button>
              {isOpen ? (
                <div className="grid gap-2 px-5 pb-4 pl-12">
                  <ClaimDetail claim={c} />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">改判：</span>
                    {(["支持", "矛盾", "未覆盖"] as FactVerdict[]).map((v) => (
                      <Button
                        className={cn("h-7 px-2.5 text-[11px]", verdict === v && "border-primary/40 text-primary")}
                        key={v}
                        onClick={() => {
                          setEdited((cur) => ({ ...cur, [c.id]: v }));
                          notify?.(`已将「${c.text}」改判为${v}，改判记录保留在看板`);
                        }}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {v}
                      </Button>
                    ))}
                    {edited[c.id] ? (
                      <Button
                        className="h-7 gap-1 px-2 text-[11px] text-muted-foreground"
                        onClick={() => setEdited((cur) => { const next = { ...cur }; delete next[c.id]; return next; })}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <RotateCcw size={11} />
                        恢复判定
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
        {contradicted.length === 0 ? <div className="px-5 py-8 text-center text-xs text-muted-foreground">没有匹配的矛盾说法</div> : null}
      </Card>
    </section>
  );
}

export function ClaimsTable() {
  const [verdict, setVerdict] = useState<"全部" | FactVerdict>("全部");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const rows = factClaims
    .filter((c) => verdict === "全部" || c.verdict === verdict)
    .filter((c) => !query.trim() || c.text.includes(query.trim()) || c.quote.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="每条可核查说法单列一行：一条回答里讲价格、讲规格、讲售后的三句话，会各自判定。"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentPills
              onChange={setVerdict}
              options={[
                { value: "全部", label: "全部" },
                { value: "矛盾", label: "矛盾" },
                { value: "支持", label: "支持" },
                { value: "未覆盖", label: "未覆盖" },
              ]}
              value={verdict}
            />
            <SearchInput onChange={setQuery} placeholder="搜索说法" value={query} />
          </div>
        }
        title="所有说法"
        tooltip="按条核对，而不是按整段回答打分：一段话里价格说错了、其他都对，只有价格那条会进矛盾。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[16px_minmax(0,1.4fr)_minmax(0,1fr)_76px_88px_72px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span />
          <span>说法</span>
          <span>引用来源</span>
          <span className="text-right">回答数</span>
          <span>平台</span>
          <span className="text-right">判定</span>
        </div>
        {rows.map((c) => {
          const isOpen = open === c.id;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={c.id}>
              <button
                className="grid w-full grid-cols-[16px_minmax(0,1.4fr)_minmax(0,1fr)_76px_88px_72px] items-center gap-3 px-5 py-2.5 text-left text-xs hover:bg-muted/30"
                onClick={() => setOpen(isOpen ? null : c.id)}
                type="button"
              >
                {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <span className="truncate font-medium" title={c.quote}>{c.text}</span>
                <span className="truncate text-[11px] text-muted-foreground">{c.sources[0]?.host ?? "无"}</span>
                <span className="text-right tabular-nums">{c.repeatChats}</span>
                <span className="truncate text-[11px] text-muted-foreground">{c.platform}</span>
                <span className="flex justify-end"><VerdictChip verdict={c.verdict} /></span>
              </button>
              {isOpen ? <div className="px-5 pb-4 pl-12"><ClaimDetail claim={c} /></div> : null}
            </div>
          );
        })}
        {rows.length === 0 ? <div className="px-5 py-8 text-center text-xs text-muted-foreground">没有匹配的说法</div> : null}
      </Card>
    </section>
  );
}

export function ContradictionSources() {
  const rows = useMemo(() => {
    const byHost = new Map<string, { host: string; claims: Set<string>; chats: Set<string>; urls: Map<string, { url: string; title: string }> }>();
    for (const c of factClaims) {
      if (c.verdict !== "矛盾") continue;
      for (const s of c.sources) {
        const row = byHost.get(s.host) ?? { host: s.host, claims: new Set(), chats: new Set(), urls: new Map() };
        row.claims.add(c.text);
        row.chats.add(`${c.platform}|${c.region}|${c.qid}`);
        if (!row.urls.has(s.host)) row.urls.set(s.host, s);
        byHost.set(s.host, row);
      }
    }
    const hosts = [...byHost.values()].sort((a, b) => b.claims.size - a.claims.size || b.chats.size - a.chats.size);
    const uncited = factClaims.filter((c) => c.verdict === "矛盾" && c.sources.length === 0);
    return { hosts, uncited };
  }, []);

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="错误说法由哪些网页在传播。自营页面自己改，第三方页面按链接联系补充事实或纠错。"
        title="按来源看错误说法"
        tooltip="一条说法只有在其所在回答里确实引用了该站，才计入这个站。没有引用来源的错误说法单独列出，说明来自模型自身的旧知识。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span>引用域名</span>
          <span>正在传播的错误说法</span>
          <span className="text-right">说法数</span>
          <span className="text-right">回答数</span>
        </div>
        {rows.hosts.map((r) => (
          <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] items-start gap-3 border-b border-border/50 px-5 py-3 text-xs" key={r.host}>
            <span className="grid gap-1">
              <span className="font-medium">{r.host}</span>
              {[...r.urls.values()].map((s) => (
                <a className="truncate text-[11px] text-primary hover:underline" href={s.url} key={s.url} rel="noreferrer" target="_blank" title={s.url}>
                  {s.title || s.url}
                </a>
              ))}
            </span>
            <span className="flex flex-wrap gap-1">
              {[...r.claims].map((c) => (
                <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-700" key={c}>{c}</span>
              ))}
            </span>
            <span className="text-right font-semibold tabular-nums">{r.claims.size}</span>
            <span className="text-right tabular-nums text-muted-foreground">{r.chats.size}</span>
          </div>
        ))}
        {rows.uncited.length > 0 ? (
          <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] items-start gap-3 bg-muted/20 px-5 py-3 text-xs">
            <span className="font-medium text-muted-foreground">无引用来源</span>
            <span className="flex flex-wrap gap-1">
              {rows.uncited.map((c) => (
                <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground" key={c.id}>{c.text}</span>
              ))}
            </span>
            <span className="text-right font-semibold tabular-nums">{rows.uncited.length}</span>
            <span className="text-right tabular-nums text-muted-foreground">{rows.uncited.length}</span>
          </div>
        ) : null}
      </Card>
    </section>
  );
}

export function FactLibrary({ notify }: { notify?: (message: string) => void }) {
  const [facts, setFacts] = useState(brandFacts);
  const rows = useFactRows();
  return (
    <section className="grid gap-3">
      <SectionIntro
        description="品牌自己声明的可核查事实。AI 说法只和启用中的事实比对，停用的事实保留记录但不参与核对。"
        right={
          <Button className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={() => notify?.("演示环境：新增事实将进入品牌与项目设置 · 事实库")} size="sm" type="button" variant="secondary">
            管理事实
          </Button>
        }
        title="品牌事实库"
        tooltip="价格、规格、售后条款、认证这类买家会拿来决策、又最容易说错的，优先补进事实库。事实库没覆盖的说法不会出现矛盾，只会停在「未覆盖」。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[56px_88px_minmax(0,1.6fr)_84px_76px_84px_88px] items-center gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span>编号</span>
          <span>分类</span>
          <span>事实</span>
          <span>来源</span>
          <span className="text-right">支持</span>
          <span className="text-right">矛盾</span>
          <span className="text-right">状态</span>
        </div>
        {facts.map((f) => {
          const row = rows.find((r) => r.id === f.id);
          return (
            <div className="grid grid-cols-[56px_88px_minmax(0,1.6fr)_84px_76px_84px_88px] items-center gap-3 border-b border-border/50 px-5 py-2.5 text-xs last:border-b-0" key={f.id}>
              <span className="tabular-nums text-muted-foreground">{f.id}</span>
              <span className="truncate">{f.category}</span>
              <span className={cn("truncate", !f.active && "text-muted-foreground line-through")} title={f.text}>{f.text}</span>
              <span className="truncate text-[11px] text-muted-foreground">{f.origin}</span>
              <span className="text-right tabular-nums">{row?.supported || <span className="text-muted-foreground/50">–</span>}</span>
              <span className={cn("text-right tabular-nums", row && row.contradicted > 0 && "font-semibold text-rose-600")}>
                {row?.contradicted || <span className="text-muted-foreground/50">–</span>}
              </span>
              <span className="flex justify-end">
                <button
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    f.active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-border bg-muted text-muted-foreground"
                  )}
                  onClick={() => {
                    setFacts((cur) => cur.map((x) => (x.id === f.id ? { ...x, active: !x.active } : x)));
                    notify?.(`事实 ${f.id} 已${f.active ? "停用" : "启用"}，下一轮核对生效`);
                  }}
                  type="button"
                >
                  {f.active ? "启用中" : "已停用"}
                </button>
              </span>
            </div>
          );
        })}
      </Card>
    </section>
  );
}

export function AccuracyContent({ notify }: { notify?: (message: string) => void }) {
  return (
    <>
      <FactCheckSection notify={notify} />
      <ContradictionsBlock notify={notify} />
      <ClaimsTable />
      <ContradictionSources />
      <FactLibrary notify={notify} />
    </>
  );
}

function FactCheckSection({ notify }: { notify?: (message: string) => void }) {
  return (
    <div className="grid gap-6">
      <AccuracyMetrics />
      <FactCheckSummary />
    </div>
  );
}

export function AccuracyTabsHint() {
  return (
    <p className="m-0 text-[11px] text-muted-foreground">
      准确性只统计带「准确性」分析类型的提示词；在提示词页为验证类问题勾选该类型后，下一轮采集才会产生说法。
    </p>
  );
}
