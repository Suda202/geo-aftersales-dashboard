"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Card } from "@/ui";
import { cn } from "@/lib/utils";
import { objections, sentimentThemes, type ClaimExample, type EvidenceSource, type SentimentClaim } from "@/features/overview/data/perception.mock";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";

// 情感下钻：主题 → 说法 → 回答原文与引用页（参考 Profound Theme / Attribute / Claim）
// 反对理由：AI 劝买家别选本品牌的理由（参考 Peec Brand Perception · Objections）

type Polarity = "全部" | "正向" | "负向";

const claimColumns = "grid grid-cols-[16px_minmax(0,1fr)_64px_224px_48px] gap-3 px-5 text-left";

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
        className={cn(claimColumns, "w-full items-center py-2.5 text-xs hover:bg-muted/30")}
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

export function SentimentThemeBreakdown({ viewSwitcher }: { viewSwitcher: React.ReactNode }) {
  const [polarity, setPolarity] = useState<Polarity>("全部");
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
            .sort((a, b) => b.count - a.count);
          return { theme: t.theme, pos, neg, claims };
        })
        .filter((t) => t.claims.length > 0)
        .sort((a, b) => b.pos + b.neg - (a.pos + a.neg)),
    [polarity]
  );

  return (
    <section className="grid gap-3">
      <SectionIntro
        right={
          <div className="flex flex-wrap items-center gap-2">
            {viewSwitcher}
            <SegmentPills
              onChange={setPolarity}
              options={[
                { value: "全部", label: "全部" },
                { value: "正向", label: "正向" },
                { value: "负向", label: "负向" },
              ]}
              value={polarity}
            />
          </div>
        }
        title="评价主题"
        tooltip="正向占比 = 正向次数 ÷（正向 + 负向）"
      />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-[560px]">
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
                    <div className={cn(claimColumns, "py-2 text-[11px] text-muted-foreground")}>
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
        title="反对理由"
      />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-[540px]">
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
        </div>
      </Card>
    </section>
  );
}
