"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Card } from "@/ui";
import { cn } from "@/lib/utils";
import { objections, sentimentThemes, type ClaimExample, type EvidenceSource, type SentimentClaim } from "@/features/overview/data/perception.mock";
import { SearchInput, SectionIntro, SegmentPills } from "@/features/overview/components/primitives";

// 情感下钻：主题 → 说法 → 回答原文与引用页（对齐 Profound Theme / Attribute / Claim 与 Negative Sentiment Drivers）
// 反对理由：AI 劝买家别选本品牌的理由（对齐 Peec Brand Perception · Objections）

type Polarity = "全部" | "正向" | "负向";

function pct(pos: number, neg: number) {
  return pos + neg > 0 ? Math.round((pos / (pos + neg)) * 1000) / 10 : 0;
}

/** 同一条回答可能多次引用同一域名，按域名去重后展示 */
export function uniqueSources(sources: EvidenceSource[]) {
  const seen = new Set<string>();
  return sources.filter((s) => {
    if (seen.has(s.host)) return false;
    seen.add(s.host);
    return true;
  });
}

export function SourceLink({ source }: { source: EvidenceSource }) {
  return (
    <a
      className="inline-flex max-w-full items-center gap-1 rounded border border-border/60 bg-card px-1.5 py-0.5 text-[11px] text-primary hover:border-primary/40"
      href={source.url}
      rel="noreferrer"
      target="_blank"
      title={source.title || source.url}
    >
      <span className="truncate">{source.host}</span>
      <ExternalLink className="shrink-0" size={10} />
    </a>
  );
}

export function EvidenceMeta({ platform, region, qid, prompt }: { platform: string; region: string; qid: string; prompt: string }) {
  return (
    <p className="m-0 text-[11px] leading-5 text-muted-foreground">
      <span className="font-medium text-foreground/80">{platform}</span> · {region} · 提示词 {qid}
      {prompt ? <span className="ml-1">「{prompt}」</span> : null}
    </p>
  );
}

function ClaimEvidence({ example }: { example: ClaimExample }) {
  return (
    <div className="grid gap-1.5 rounded-md border border-border/50 bg-muted/30 px-3 py-2.5">
      <EvidenceMeta platform={example.platform} prompt={example.question} qid={example.qid} region={example.region} />
      <blockquote className="m-0 border-l-2 border-border pl-2.5 text-xs leading-5 text-foreground">{example.sentence}</blockquote>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-muted-foreground">回答引用：</span>
        {example.sources.length > 0 ? (
          uniqueSources(example.sources).map((s) => <SourceLink key={s.url} source={s} />)
        ) : (
          <span className="text-[11px] text-muted-foreground/70">这条回答没有引用来源</span>
        )}
      </div>
    </div>
  );
}

function ClaimRow({ claim, open, onToggle }: { claim: SentimentClaim; open: boolean; onToggle: () => void }) {
  const positive = claim.polarity === "正向";
  return (
    <div className="border-b border-border/50 last:border-b-0">
      <button
        className="grid w-full grid-cols-[16px_minmax(0,1fr)_64px_minmax(120px,auto)_48px] items-center gap-3 px-5 py-2.5 text-left text-xs hover:bg-muted/30"
        onClick={onToggle}
        type="button"
      >
        {open ? <ChevronDown className="text-muted-foreground" size={13} /> : <ChevronRight className="text-muted-foreground" size={13} />}
        <span className="flex min-w-0 items-center gap-2">
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", positive ? "bg-emerald-500" : "bg-rose-500")} />
          <span className="truncate font-medium">{claim.label}</span>
        </span>
        <span className={cn("text-[11px] font-medium", positive ? "text-emerald-600" : "text-rose-600")}>{claim.polarity}</span>
        <span className="truncate text-[11px] text-muted-foreground">{claim.platforms.join(" / ")}</span>
        <span className="text-right font-semibold tabular-nums">{claim.count}</span>
      </button>
      {open ? (
        <div className="grid gap-2 px-5 pb-4 pl-12">
          {claim.examples.map((e) => (
            <ClaimEvidence example={e} key={`${e.platform}-${e.region}-${e.qid}`} />
          ))}
          {claim.count > claim.examples.length ? (
            <p className="m-0 text-[11px] text-muted-foreground">
              共 {claim.count} 次判读，此处展示 {claim.examples.length} 条不同回答的原文
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SentimentThemeBreakdown() {
  const [polarity, setPolarity] = useState<Polarity>("全部");
  const [query, setQuery] = useState("");
  const [openTheme, setOpenTheme] = useState<string | null>(sentimentThemes[0]?.theme ?? null);
  const [openClaim, setOpenClaim] = useState<string | null>(null);

  const themes = useMemo(
    () =>
      sentimentThemes
        .map((t) => {
          const pos = t.claims.filter((c) => c.polarity === "正向").reduce((n, c) => n + c.count, 0);
          const neg = t.claims.filter((c) => c.polarity === "负向").reduce((n, c) => n + c.count, 0);
          const claims = t.claims
            .filter((c) => polarity === "全部" || c.polarity === polarity)
            .filter((c) => !query.trim() || c.label.includes(query.trim()) || c.examples.some((e) => e.sentence.toLowerCase().includes(query.trim().toLowerCase())))
            .sort((a, b) => b.count - a.count);
          return { theme: t.theme, pos, neg, claims };
        })
        .filter((t) => t.claims.length > 0)
        .sort((a, b) => b.pos + b.neg - (a.pos + a.neg)),
    [polarity, query]
  );

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="主题 → 说法 → 回答原文与引用页。说法与次数来自 Bewinch 售前诊断的句级判读，主题归类为演示划分。"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentPills
              onChange={setPolarity}
              options={[
                { value: "全部", label: "全部" },
                { value: "正向", label: "正向" },
                { value: "负向", label: "负向" },
              ]}
              value={polarity}
            />
            <SearchInput onChange={setQuery} placeholder="搜索说法或原文" value={query} />
          </div>
        }
        title="评价主题"
        tooltip="把 AI 对品牌的评价拆成单条说法，按语义归到主题下。每个主题的正向占比 = 正向次数 ÷（正向 + 负向）。点开说法可以看到 AI 回答里的原句和这条回答引用的网页。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[minmax(0,1fr)_220px_72px_72px] items-center gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span>主题</span>
          <span>正向 / 负向</span>
          <span className="text-right">正向占比</span>
          <span className="text-right">提及次数</span>
        </div>
        {themes.map((t) => {
          const open = openTheme === t.theme;
          const total = t.pos + t.neg;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={t.theme}>
              <button
                className="grid w-full grid-cols-[minmax(0,1fr)_220px_72px_72px] items-center gap-3 px-5 py-3 text-left text-xs hover:bg-muted/30"
                onClick={() => setOpenTheme(open ? null : t.theme)}
                type="button"
              >
                <span className="flex items-center gap-2 font-semibold">
                  {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  {t.theme}
                  <span className="font-normal text-muted-foreground">{t.claims.length} 条说法</span>
                </span>
                <span className="flex h-2 overflow-hidden rounded-full bg-muted">
                  <span className="bg-emerald-500" style={{ width: `${(t.pos / total) * 100}%` }} />
                  <span className="bg-rose-500" style={{ width: `${(t.neg / total) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{pct(t.pos, t.neg)}%</span>
                <span className="text-right tabular-nums text-muted-foreground">{total}</span>
              </button>
              {open ? (
                <div className="border-t border-border/40 bg-muted/10">
                  <div className="grid grid-cols-[16px_minmax(0,1fr)_64px_minmax(120px,auto)_48px] gap-3 px-5 py-2 text-[11px] text-muted-foreground">
                    <span />
                    <span>说法</span>
                    <span>倾向</span>
                    <span>出现平台</span>
                    <span className="text-right">次数</span>
                  </div>
                  {t.claims.map((c) => {
                    const key = `${t.theme}:${c.label}`;
                    return <ClaimRow claim={c} key={key} onToggle={() => setOpenClaim(openClaim === key ? null : key)} open={openClaim === key} />;
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
        {themes.length === 0 ? <div className="px-5 py-8 text-center text-xs text-muted-foreground">没有匹配的说法</div> : null}
      </Card>
    </section>
  );
}

/** 负向驱动来源：把负向说法所在回答的引用页按域名汇总，回答「该先去改哪些页面」 */
export function NegativeDrivers() {
  const rows = useMemo(() => {
    const byHost = new Map<string, { host: string; claims: Set<string>; chats: Set<string>; urls: Map<string, EvidenceSource> }>();
    let uncited = 0;
    const uncitedClaims = new Set<string>();
    for (const t of sentimentThemes) {
      for (const c of t.claims) {
        if (c.polarity !== "负向") continue;
        for (const e of c.examples) {
          const chat = `${e.platform}|${e.region}|${e.qid}`;
          if (e.sources.length === 0) {
            uncited += 1;
            uncitedClaims.add(c.label);
          }
          for (const s of e.sources) {
            const row = byHost.get(s.host) ?? { host: s.host, claims: new Set(), chats: new Set(), urls: new Map() };
            row.claims.add(c.label);
            row.chats.add(chat);
            if (!row.urls.has(s.host)) row.urls.set(s.host, s);
            byHost.set(s.host, row);
          }
        }
      }
    }
    return {
      hosts: [...byHost.values()].sort((a, b) => b.claims.size - a.claims.size || b.chats.size - a.chats.size),
      uncited,
      uncitedClaims: [...uncitedClaims],
    };
  }, []);

  return (
    <section className="grid gap-3">
      <SectionIntro
        description="负向说法出现的回答里，AI 引用了哪些网页。先改自有页面，再联系第三方页面补充事实。"
        title="负向驱动来源"
        tooltip="对齐 Profound 的 Negative Sentiment Drivers：按负向说法所在回答的引用页汇总到域名。没有引用来源的负向说法单独列出，这类说法来自模型自身判断，只能靠补充第三方内容去影响。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] gap-3 border-b border-border/60 px-5 py-3 text-[11px] font-medium text-muted-foreground">
          <span>引用域名</span>
          <span>关联的负向说法</span>
          <span className="text-right">负向说法</span>
          <span className="text-right">回答数</span>
        </div>
        {rows.hosts.map((r) => (
          <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] items-start gap-3 border-b border-border/50 px-5 py-3 text-xs" key={r.host}>
            <span className="grid gap-1">
              <span className="font-medium">{r.host}</span>
              <span className="flex flex-wrap gap-1">
                {[...r.urls.values()].map((s) => (
                  <a className="truncate text-[11px] text-primary hover:underline" href={s.url} key={s.url} rel="noreferrer" target="_blank" title={s.url}>
                    {s.title || s.url}
                  </a>
                ))}
              </span>
            </span>
            <span className="flex flex-wrap gap-1">
              {[...r.claims].map((c) => (
                <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] text-rose-700" key={c}>
                  {c}
                </span>
              ))}
            </span>
            <span className="text-right font-semibold tabular-nums">{r.claims.size}</span>
            <span className="text-right tabular-nums text-muted-foreground">{r.chats.size}</span>
          </div>
        ))}
        <div className="grid grid-cols-[minmax(180px,0.8fr)_minmax(0,1.6fr)_80px_80px] items-start gap-3 bg-muted/20 px-5 py-3 text-xs">
          <span className="font-medium text-muted-foreground">无引用来源</span>
          <span className="flex flex-wrap gap-1">
            {rows.uncitedClaims.map((c) => (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground" key={c}>
                {c}
              </span>
            ))}
          </span>
          <span className="text-right font-semibold tabular-nums">{rows.uncitedClaims.length}</span>
          <span className="text-right tabular-nums text-muted-foreground">{rows.uncited}</span>
        </div>
      </Card>
    </section>
  );
}

export function ObjectionsBlock() {
  const [open, setOpen] = useState<string | null>(null);
  const max = Math.max(...objections.map((o) => o.chats), 1);
  return (
    <section className="grid gap-3">
      <SectionIntro
        description="AI 在回答里提醒买家慎选 Bewinch 的理由，按意思归组，每组附原话、所在提示词和引用页。"
        title="反对理由"
        tooltip="对齐 Peec Brand Perception 的 Objections。区分两类：事实上成立的（如加水频率）是产品反馈；事实上不成立或缺少证据的（如缺少第三方测评）是内容和 PR 能解决的问题。"
      />
      <Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">
        {objections.map((o) => {
          const isOpen = open === o.label;
          return (
            <div className="border-b border-border/50 last:border-b-0" key={o.label}>
              <button
                className="grid w-full grid-cols-[16px_minmax(0,1fr)_minmax(120px,240px)_120px_64px] items-center gap-3 px-5 py-3 text-left text-xs hover:bg-muted/30"
                onClick={() => setOpen(isOpen ? null : o.label)}
                type="button"
              >
                {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <span className="truncate font-medium">{o.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-amber-500" style={{ width: `${(o.chats / max) * 100}%` }} />
                </span>
                <span className="truncate text-[11px] text-muted-foreground">{o.platforms.join(" / ")}</span>
                <span className="text-right tabular-nums">
                  <span className="font-semibold">{o.chats}</span>
                  <span className="text-muted-foreground"> 条回答</span>
                </span>
              </button>
              {isOpen ? (
                <div className="grid gap-2 px-5 pb-4 pl-12">
                  {o.phrasings.map((p) => (
                    <div className="grid gap-1.5 rounded-md border border-border/50 bg-muted/30 px-3 py-2.5" key={`${p.platform}-${p.region}-${p.qid}-${p.quote.slice(0, 16)}`}>
                      <EvidenceMeta platform={p.platform} prompt={p.prompt} qid={p.qid} region={p.region} />
                      <blockquote className="m-0 border-l-2 border-amber-400 pl-2.5 text-xs leading-5">{p.quote}</blockquote>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground">回答引用：</span>
                        {p.sources.length > 0 ? (
                          uniqueSources(p.sources).map((s) => <SourceLink key={s.url} source={s} />)
                        ) : (
                          <span className="text-[11px] text-muted-foreground/70">这条回答没有引用来源</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </Card>
    </section>
  );
}
