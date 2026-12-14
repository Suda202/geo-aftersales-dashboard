"use client";

import { useState } from "react";
import { Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { InfoTooltip, SectionIntro } from "@/features/overview/components/primitives";
import { daily, landingPages, platforms, rangeDays, rangeLabel, type RangeKey } from "../data/attribution.mock";

const count = (n: number) => n.toLocaleString("en-SG");
const money = (n: number) => `S$${count(n)}`;
const rate = (n: number, total: number) => total ? `${((n / total) * 100).toFixed(1)}%` : "—";

type MetricRow = { name: string; sessions: number; engaged: number; converted: number; revenue: number; color?: string };

function MetricsTable({ rows, dimension }: { rows: MetricRow[]; dimension: string }) {
  return (
    <Card className="dashboard-scroll p-0">
      <table className="w-full min-w-[720px] text-xs">
        <thead className="border-b border-border/70 text-muted-foreground">
          <tr>
            <th scope="col" className="px-5 py-3 text-left font-medium">{dimension}</th>
            {["会话", "互动率", "转化会话", "会话转化率", "购买收入"].map((label) => (
              <th key={label} scope="col" className="px-4 py-3 text-right font-medium">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-b border-border/50 last:border-0">
              <th scope="row" className="px-5 py-3 text-left font-medium">
                <span className="inline-flex items-center gap-2">
                  {row.color && <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />}
                  {row.name}
                </span>
              </th>
              {[count(row.sessions), rate(row.engaged, row.sessions), count(row.converted), rate(row.converted, row.sessions), money(row.revenue)].map((value, index) => (
                <td key={index} className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

const TOP_PAGES = 5;

// Carry rounding across rows so that page rows add up to the report total.
function allocate(total: number, weights: number[]) {
  const sum = weights.reduce((n, weight) => n + weight, 0);
  if (!sum) return weights.map(() => 0);
  let cumulative = 0;
  return weights.map((weight) => {
    const before = Math.round(total * cumulative / sum);
    cumulative += weight;
    return Math.round(total * cumulative / sum) - before;
  });
}

export function AttributionPage() {
  const [range, setRange] = useState<RangeKey>("30d");
  const selectedDays = daily.slice(-rangeDays[range]);
  const rows = platforms.map((platform) => {
    const sessions = selectedDays.reduce((n, day) => n + day.sessions[platform.name], 0);
    const converted = Math.round(sessions * platform.cvr);
    return { name: platform.name, color: platform.color, sessions, converted, engaged: Math.round(sessions * platform.engagement), revenue: Math.round(converted * platform.revenuePerConversion) };
  });
  const total = rows.reduce((a, b) => ({
    sessions: a.sessions + b.sessions,
    engaged: a.engaged + b.engaged,
    converted: a.converted + b.converted,
    revenue: a.revenue + b.revenue,
  }), { sessions: 0, engaged: 0, converted: 0, revenue: 0 });
  const tiles = [
    { label: "AI 来源会话", value: count(total.sessions), tip: "来源可识别为 AI 助手的 GA4 会话。" },
    { label: "转化会话", value: count(total.converted), tip: "至少触发一次关键事件的会话，例如表单提交或购买。同一会话只计一次。" },
    { label: "会话转化率", value: rate(total.converted, total.sessions), tip: "转化会话占 AI 来源会话的比例。" },
    { label: "互动率", value: rate(total.engaged, total.sessions), tip: "GA4 互动会话占比。" },
    { label: "购买收入", value: money(total.revenue), tip: "按可识别的 AI 来源会话汇总的购买收入。" },
  ];
  const chartData = selectedDays.map((day) => ({ date: day.date, ...day.sessions }));
  const otherShare = 1 - landingPages.reduce((n, page) => n + page.share, 0);
  const pageSessions = allocate(total.sessions, [...landingPages.map((page) => page.share), otherShare]);
  const pageConversions = allocate(total.converted, [...landingPages.map((page, i) => pageSessions[i] * page.cvr), pageSessions[landingPages.length] * 0.03]);
  const topPages = landingPages
    .map((page, i) => ({ title: page.title, path: page.path, sessions: pageSessions[i], converted: pageConversions[i] }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, TOP_PAGES);

  return (
    <div className="grid min-w-0 gap-6">
      <header className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="m-0 text-xl font-bold tracking-tight">AI 来源转化</h1>
          <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Bewinch · GA4 演示数据</span>
        </div>
        <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label="日期范围">
          {(Object.keys(rangeLabel) as RangeKey[]).map((key) => (
            <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)} className={cn("rounded px-3 py-1.5 text-xs font-medium active:scale-[0.98]", range === key ? "bg-muted" : "text-muted-foreground hover:bg-muted/50")}>{rangeLabel[key]}</button>
          ))}
        </div>
      </header>

      <Card className="grid grid-cols-2 gap-0 p-0 lg:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="px-5 py-4 lg:border-r lg:border-border/60 lg:last:border-0">
            <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground">{tile.label}<InfoTooltip text={tile.tip} /></p>
            <p className="m-0 mt-1.5 text-2xl font-semibold tabular-nums">{tile.value}</p>
          </div>
        ))}
      </Card>

      <section className="grid gap-3">
        <SectionIntro title="AI 来源会话趋势" description={`${rangeLabel[range]} · 按日统计（演示）`} />
        <Card className="px-4 py-3">
          <MultiLineTrendChart data={chartData} series={platforms.map((p) => ({ key: p.name, label: p.name, color: p.color, area: false }))} min={0} max={5} unit="" height={250} />
        </Card>
      </section>

      <section className="grid gap-3">
        <SectionIntro title="按 AI 助手" />
        <MetricsTable rows={rows} dimension="AI 助手" />
      </section>

      <section className="grid gap-3">
        <SectionIntro title={`AI 来源落地页 · 前 ${TOP_PAGES}`} description="按会话进入网站的第一页统计，看 AI 带来的访客先到了哪一页。" />
        <Card className="dashboard-scroll p-0">
          <table className="w-full min-w-[560px] text-xs">
            <thead className="border-b border-border/70 text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 text-left font-medium">落地页</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">会话</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">转化会话</th>
              </tr>
            </thead>
            <tbody>
              {topPages.map((page) => (
                <tr key={page.path} className="border-b border-border/50 last:border-0">
                  <th scope="row" className="max-w-[420px] px-5 py-3 text-left font-medium">
                    {page.title}
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground" title={page.path}>{page.path}</span>
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{count(page.sessions)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{count(page.converted)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}
