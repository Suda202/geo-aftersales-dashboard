"use client";

import { useState } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { ClaimOccurrence, occurrenceDefinition } from "@/features/overview/components/ClaimOccurrence";
import { Card } from "@/ui";
import { SectionIntro } from "@/features/overview/components/primitives";
import { CitationKindBadge, useCitationKind } from "@/features/overview/components/CitationKindBadge";
import type { EvidenceSource } from "@/features/overview/data/perception.mock";

export type ClaimCitation = { id: string; label: string; count: number; quote?: string; source: EvidenceSource };
const PAGE_SIZE = 5;

export function ClaimCitations({ claimLabel, hits, onClaim }: { claimLabel: string; hits: ClaimCitation[]; onClaim: (id: string, trigger: HTMLElement) => void }) {
  const [expanded, setExpanded] = useState(false);
  const kindOf = useCitationKind();
  // A page can appear alongside several claims; preserve every distinct pair.
  const rows = [...new Map(hits.map((hit) => [JSON.stringify([hit.source.url, hit.id]), hit])).values()]
    .sort((a, b) => b.count - a.count || a.source.host.localeCompare(b.source.host) || a.source.url.localeCompare(b.source.url));
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title={`${claimLabel}的回答引用`} tooltip="这些网页出现在包含该说法的回答引用中；仅凭引用无法判断网页是否直接支持或导致该说法。" />
      <Card className="min-w-0 overflow-hidden border-border/70 p-0 shadow-none">
        <table className="w-full table-fixed text-left text-xs">
          <thead className="border-b border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
            <tr><th className="w-[33%] px-3 py-2.5 font-medium sm:px-4">引用网页</th><th className="hidden w-28 px-2 font-medium sm:table-cell">类别</th><th className="px-3 font-medium sm:px-4">{claimLabel}</th><th className="w-[78px] pr-3 text-right font-medium sm:w-28" title={occurrenceDefinition}>出现率</th></tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {(expanded ? rows : rows.slice(0, PAGE_SIZE)).map(({ id, label, source, count, quote }) => (
              <tr key={JSON.stringify([source.url, id])}>
                <td className="px-3 py-2.5 sm:px-4">
                  <a className="flex min-w-0 items-center gap-1 text-primary hover:underline" href={source.url} rel="noreferrer" target="_blank" title={source.url}>
                    <span className="truncate">{source.title && source.title !== `${source.host} -` ? source.title : source.host}</span><ExternalLink className="shrink-0" size={11} />
                  </a>
                  <div className="mt-1 sm:hidden"><CitationKindBadge kind={kindOf(source.host)} /></div>
                </td>
                <td className="hidden px-2 sm:table-cell"><CitationKindBadge kind={kindOf(source.host)} /></td>
                <td className="px-3 sm:px-4"><button aria-haspopup="dialog" className="flex w-full items-center justify-between gap-2 rounded py-2 text-left hover:text-primary active:bg-muted/50" onClick={(e) => onClaim(id, e.currentTarget)} type="button"><span className="min-w-0 break-words">{label}{quote ? <span className="block truncate text-[11px] text-muted-foreground" title={quote}>{quote}</span> : null}</span><ChevronRight className="shrink-0 text-muted-foreground" size={13} /></button></td>
                <td className="pr-3 text-right"><ClaimOccurrence count={count} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="m-0 px-4 py-7 text-center text-xs text-muted-foreground">暂无相关回答引用</p> : null}
        {rows.length > PAGE_SIZE ? <button aria-expanded={expanded} className="w-full border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground hover:bg-muted/30 hover:text-foreground active:bg-muted/50" onClick={() => setExpanded(!expanded)} type="button">{expanded ? "收起" : `查看全部 ${rows.length} 条引用关联`}</button> : null}
      </Card>
    </section>
  );
}
