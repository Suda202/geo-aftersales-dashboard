"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Card } from "@/ui";
import { SectionIntro } from "@/features/overview/components/primitives";
import { factClaims, sentimentThemes, type EvidenceSource } from "@/features/overview/data/perception.mock";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

// 说法背后的来源网站：对齐 Peec「Sources behind the view / Contradicted · By source」与 Profound citation_sources。
// 只汇总已展示回答附带的引用；数据不能证明某个页面支持或导致该说法。

type SourceKind = "自有官网" | "竞品官网" | "社交媒体" | "第三方";
type SourceHit = EvidenceSource & { claim: string };
type SiteRow = { host: string; kind: SourceKind; claims: string[]; pages: EvidenceSource[] };

const SOCIAL = new Set(["youtube.com", "instagram.com", "facebook.com", "reddit.com", "tiktok.com"]);

function siteOf(host: string) {
  return host.replace(/^www\./, "");
}

function useSourceKind() {
  const { brandProfile, brands, currentProject } = useDashboard();
  return useMemo(() => {
    const competitors = brands.filter((b) => b.projectId === currentProject.id && !b.isCurrent).flatMap((b) => b.domains);
    const matches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);
    return (host: string): SourceKind => {
      if (brandProfile.domains.some((d) => matches(host, d))) return "自有官网";
      if (competitors.some((d) => matches(host, d))) return "竞品官网";
      return SOCIAL.has(host) ? "社交媒体" : "第三方";
    };
  }, [brandProfile.domains, brands, currentProject.id]);
}

/** 按网站汇总证据样例，同一说法仅计一次。 */
function groupBySite(hits: SourceHit[], kindOf: (host: string) => SourceKind): SiteRow[] {
  const sites = new Map<string, { claims: Set<string>; pages: Map<string, EvidenceSource> }>();
  for (const hit of hits) {
    const host = siteOf(hit.host);
    const site = sites.get(host) ?? { claims: new Set(), pages: new Map() };
    site.claims.add(hit.claim);
    site.pages.set(hit.url, hit);
    sites.set(host, site);
  }
  return [...sites.entries()]
    .map(([host, s]) => ({
      host,
      kind: kindOf(host),
      claims: [...s.claims],
      pages: [...s.pages.values()],
    }))
    .sort((a, b) => b.claims.length - a.claims.length || a.host.localeCompare(b.host));
}

function SourceSiteTable({ title, tooltip, claimLabel, rows }: { title: string; tooltip: string; claimLabel: string; rows: SiteRow[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const cols = "grid grid-cols-[16px_minmax(0,1fr)_88px_88px] items-center gap-3 px-5";
  return (
    <section className="grid gap-3">
      <SectionIntro title={title} tooltip={tooltip} />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-[380px]">
          <div className={`${cols} border-b border-border/60 bg-muted/20 py-3 text-[11px] font-medium text-muted-foreground`}>
            <span />
            <span>网站</span>
            <span>类别</span>
            <span className="text-right">{claimLabel}</span>
          </div>
          {rows.map((row) => {
            const isOpen = open === row.host;
            return (
              <Fragment key={row.host}>
                <button
                  aria-expanded={isOpen}
                  className={`${cols} w-full border-b border-border/50 py-2.5 text-left text-xs last:border-b-0 hover:bg-muted/30`}
                  onClick={() => setOpen(isOpen ? null : row.host)}
                  type="button"
                >
                  {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  <span className="truncate font-medium">{row.host}</span>
                  <span className="text-[11px] text-muted-foreground">{row.kind}</span>
                  <span className="text-right font-semibold tabular-nums">{row.claims.length}</span>
                </button>
                {isOpen ? (
                  <div className="grid gap-3 border-b border-border/50 bg-muted/10 px-5 py-3 pl-12 text-xs">
                    <div className="grid gap-1">
                      <p className="m-0 text-[11px] text-muted-foreground">相关说法</p>
                      {row.claims.map((c) => (
                        <p className="m-0" key={c}>· {c}</p>
                      ))}
                    </div>
                    <div className="grid gap-1">
                      <p className="m-0 text-[11px] text-muted-foreground">被引用页面</p>
                      {row.pages.map((p) => (
                        <a className="flex min-w-0 items-center gap-1 text-primary hover:underline" href={p.url} key={p.url} rel="noreferrer" target="_blank" title={p.url}>
                          <span className="truncate">{p.title && p.title !== `${p.host} -` ? p.title : p.url}</span>
                          <ExternalLink className="shrink-0" size={11} />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Fragment>
            );
          })}
          {rows.length === 0 ? <p className="m-0 px-5 py-8 text-center text-xs text-muted-foreground">这些说法所在的回答没有引用来源</p> : null}
        </div>
      </Card>
    </section>
  );
}

/** 情感：负面说法背后的来源网站（Profound Negative Sentiment Drivers / Peec Sources behind the view） */
export function NegativeSentimentSources() {
  const kindOf = useSourceKind();
  const rows = groupBySite(
    sentimentThemes.flatMap((t) =>
      t.claims
        .filter((c) => c.polarity === "负向")
        .flatMap((c) => c.examples.flatMap((e) => e.sources.map((s) => ({ ...s, claim: c.label }))))
    ),
    kindOf
  );
  return <SourceSiteTable claimLabel="负面说法" rows={rows} title="负向说法的回答引用" tooltip="仅统计已展示回答样例附带的引用。引用不代表页面支持该说法。" />;
}

/** 准确性：矛盾说法背后的来源网站（Peec Contradicted · By source / Profound citation_sources） */
export function ContradictionSources({ claims }: { claims: typeof factClaims }) {
  const kindOf = useSourceKind();
  const rows = groupBySite(
    claims.filter((c) => c.verdict === "矛盾").flatMap((c) => c.sources.map((s) => ({ ...s, claim: c.text }))),
    kindOf
  );
  return <SourceSiteTable claimLabel="矛盾说法" rows={rows} title="矛盾说法的回答引用" tooltip="仅统计已展示回答样例附带的引用。引用不代表页面是错误出处。" />;
}
