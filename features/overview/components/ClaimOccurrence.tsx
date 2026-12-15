import evidence from "@/features/overview/data/bewinch-claim-evidence.json";
import { DeltaText } from "@/features/shared/components/DeltaText";
import type { EvidenceSource } from "@/features/overview/data/perception.mock";

export const answerCount = evidence.answerCount;
export const occurrenceDefinition = "出现率 = 出现相关说法的回答数 ÷ 本批有效回答数；同一回答在同一行只计一次。环比为与上一周期相差的百分点。";

export function ClaimOccurrence({ count, previous, percentage, showDelta = true }: { count?: number; previous?: number; percentage?: number | null; showDelta?: boolean }) {
  const rate = percentage !== undefined ? percentage : count === undefined ? null : (count / answerCount) * 100;
  const label = count === undefined ? undefined : `${count} 条回答 / ${answerCount} 条有效回答`;
  const delta = rate !== null && previous !== undefined ? Number((rate - previous).toFixed(2)) : null;
  const title = [label, showDelta && rate !== null && delta === null ? "暂无上一周期数据" : undefined].filter(Boolean).join("；");
  return (
    <span className="flex flex-wrap items-baseline justify-end gap-x-1.5 tabular-nums" title={title || undefined}>
      <span>{rate === null ? "—" : `${Math.round(rate * 100) / 100}%`}</span>
      {showDelta && delta !== null ? <DeltaText delta={delta} digits={2} unit="pp" /> : null}
    </span>
  );
}

export function CitedWebsites({ sources }: { sources: EvidenceSource[] }) {
  const hosts = [...new Set(sources.map(({ host }) => host.toLowerCase().replace(/^www\./, "")))].sort();
  return hosts.length ? (
    <span className="flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground" title={hosts.join("、")}>
      <span className="truncate">{hosts[0]}</span>{hosts.length > 1 && <span className="shrink-0 tabular-nums">+{hosts.length - 1}</span>}
    </span>
  ) : <span className="text-muted-foreground">—</span>;
}
