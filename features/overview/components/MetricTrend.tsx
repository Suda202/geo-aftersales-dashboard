"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { ClaimOccurrence } from "@/features/overview/components/ClaimOccurrence";
import { Card } from "@/ui";
import { SectionIntro } from "@/features/overview/components/primitives";
import { MultiLineTrendChart, type TrendPoint } from "@/features/shared/components/charts";

type ClaimItem = { id: string; label: string; occurrence: number };

export function PerceptionSummary({ title, metric, tooltip, points, previousPoints, snapshotLabel, rate, labels, groups, onClaim, min = 0 }: {
  title: string;
  metric: string;
  tooltip: string;
  points: TrendPoint[];
  previousPoints?: TrendPoint[];
  snapshotLabel?: string;
  rate: number | null;
  labels: [string, string];
  groups: { label: string; items: ClaimItem[] }[];
  onClaim: (id: string, trigger: HTMLElement) => void;
  min?: number;
}) {
  const [showCurrent, setShowCurrent] = useState(true);
  const [showPrevious, setShowPrevious] = useState(false);
  const hasPrevious = Boolean(previousPoints?.length);
  const chartPoints = points.length ? points : previousPoints ?? [];
  const series = [
    ...(showCurrent && points.length ? [{ key: "value", label: "当前周期", color: "#3366FF", area: false }] : []),
    ...(showPrevious && hasPrevious ? [{ key: "previous", label: "上一周期", color: "#667085", area: false }] : []),
  ];
  return (
    <section className="grid min-w-0 gap-3">
      <SectionIntro title={title} />
      <Card className="grid min-w-0 overflow-hidden border-border/70 p-0 shadow-none lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 overflow-hidden p-4 sm:p-5">
          <p className="m-0 text-xs font-medium text-muted-foreground">{metric}</p>
          <p className="my-1 text-2xl font-semibold tabular-nums tracking-tight">{rate === null ? "—" : `${rate}%`}</p>
          {snapshotLabel ? <p className="m-0 text-[11px] text-muted-foreground">{snapshotLabel}</p> : null}
          {chartPoints.length > 0 && series.length > 0 ? (
            <div aria-label={`${metric}趋势`} role="img">
              <MultiLineTrendChart data={chartPoints.map((point, i) => ({ ...point, ...(previousPoints?.[i] ? { previous: previousPoints[i].value } : {}) }))} height={178} min={min} max={100} series={series} showLegend={false} />
            </div>
          ) : <p className="m-0 py-14 text-center text-xs text-muted-foreground">{chartPoints.length ? "暂无已选周期" : "暂无趋势数据"}</p>}
          <div aria-label="周期图例" className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" role="group">
            <button aria-pressed={showCurrent} className="flex items-center gap-1.5 text-muted-foreground" disabled={!points.length} onClick={() => setShowCurrent(!showCurrent)} type="button"><span className={showCurrent && points.length ? "size-2.5 rounded-sm bg-[#3366FF]" : "size-2.5 rounded-sm bg-muted-foreground/25"} />当前周期</button>
            <button aria-pressed={showPrevious && hasPrevious} className="flex items-center gap-1.5 text-muted-foreground disabled:opacity-60" disabled={!hasPrevious} onClick={() => setShowPrevious(!showPrevious)} title={hasPrevious ? undefined : "暂无上一周期数据"} type="button"><span className={showPrevious && hasPrevious ? "size-2.5 rounded-sm bg-[#667085]" : "size-2.5 rounded-sm bg-muted-foreground/25"} />上一周期</button>
          </div>
        </div>
        <div className="grid content-start gap-4 border-t border-border/60 p-4 sm:p-5 lg:border-l lg:border-t-0">
          <div className="grid gap-2" title={tooltip}>
            <h3 className="m-0 text-xs font-semibold">{labels.join("与")}分布</h3>
            <div aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-full bg-muted">
              {rate !== null ? <>
                <span className="bg-emerald-600 dark:bg-emerald-400" style={{ width: `${rate}%` }} />
                <span className="bg-rose-600 dark:bg-rose-400" style={{ width: `${100 - rate}%` }} />
              </> : null}
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs tabular-nums">
              {labels.map((label, i) => (
                <span className="inline-flex items-center gap-1.5 text-muted-foreground" key={label}>
                  <span aria-hidden="true" className={i === 0 ? "size-2 rounded-full bg-emerald-600 dark:bg-emerald-400" : "size-2 rounded-full bg-rose-600 dark:bg-rose-400"} />
                  {label} <strong className="font-medium text-foreground">{rate === null ? "—" : `${i === 0 ? rate : Number((100 - rate).toFixed(1))}%`}</strong>
                </span>
              ))}
            </div>
          </div>
          {groups.map(({ label, items }) => (
            <div className="grid min-w-0 gap-1 border-t border-border/60 pt-3" key={label}>
              <h3 className="m-0 text-xs font-semibold">{label}</h3>
              {items.length ? items.map((claim) => (
                <button aria-haspopup="dialog" className="flex min-w-0 items-center gap-2 rounded py-0.5 text-left text-xs text-muted-foreground hover:text-foreground active:bg-muted/50" key={claim.id} onClick={(e) => onClaim(claim.id, e.currentTarget)} type="button">
                  <span className="flex-1 break-words">{claim.label}</span><ClaimOccurrence count={claim.occurrence} showDelta={false} /><ChevronRight className="shrink-0" size={12} />
                </button>
              )) : <p className="m-0 text-xs text-muted-foreground">暂无相关说法</p>}
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
