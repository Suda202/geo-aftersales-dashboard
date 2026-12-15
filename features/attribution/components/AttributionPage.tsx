"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { InfoTooltip, SectionIntro } from "@/features/overview/components/primitives";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { daily, landingPages, platforms, rangeDays, rangeLabel, type RangeKey } from "../data/attribution.mock";
import type { Ga4Connection } from "../data/ga4.mock";
import { useGa4Connection } from "../hooks/useGa4Connection";
import { Ga4ConnectDialog } from "./Ga4ConnectDialog";

const count = (n: number) => n.toLocaleString("en-SG");
const money = (n: number) => `S$${count(n)}`;
const rate = (n: number, total: number) => total ? `${((n / total) * 100).toFixed(1)}%` : "—";

type MetricRow = { name: string; sessions: number; engaged: number; converted: number; keyEvents: number; revenue: number; color?: string };

function MetricsTable({ rows, dimension }: { rows: MetricRow[]; dimension: string }) {
  return (
    <Card className="dashboard-scroll p-0">
      <table className="w-full min-w-[760px] text-xs">
        <thead className="border-b border-border/70 text-muted-foreground">
          <tr>
            <th scope="col" className="px-5 py-3 text-left font-medium">{dimension}</th>
            {["会话", "互动率", "关键事件次数", "转化会话", "会话转化率", "购买收入"].map((label) => (
              <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">{label}</th>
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
              {[count(row.sessions), rate(row.engaged, row.sessions), count(row.keyEvents), count(row.converted), rate(row.converted, row.sessions), money(row.revenue)].map((value, index) => (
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
const pageSorts = [
  { key: "sessions", label: "会话" },
  { key: "keyEvents", label: "关键事件次数" },
] as const;

type PageSort = (typeof pageSorts)[number]["key"];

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

const primaryButton = "h-8 bg-foreground px-3 text-xs text-background hover:bg-foreground/90 active:scale-[0.98]";
const IMPORT_MS = 2400;

const syncTime = (iso: string) =>
  new Date(iso).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export function AttributionPage() {
  const { currentProject, notify } = useDashboard();
  const { ready, connection, save } = useGa4Connection(currentProject.id);
  const [dialog, setDialog] = useState<null | "connect" | "property">(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // 首次导入完成后记下同步时间
  useEffect(() => {
    if (!connection || connection.syncedAt) return;
    const timer = window.setTimeout(() => save({ ...connection, syncedAt: new Date().toISOString() }), IMPORT_MS);
    return () => window.clearTimeout(timer);
  }, [connection, save]);

  function connected(next: Ga4Connection) {
    setDialog(null);
    setConfirmDisconnect(false);
    save(next);
    notify(`已连接 ${next.propertyName}，正在导入数据。`);
  }

  function disconnect() {
    save(null);
    setConfirmDisconnect(false);
    notify("已断开 GA4，导入的数据已删除。");
  }

  return (
    <div className="grid min-w-0 gap-6">
      <header className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-xl font-bold tracking-tight">AI 来源转化</h1>
      </header>

      {!ready ? null : !connection ? (
        <Card className="grid justify-items-start gap-4 px-6 py-8">
          <div className="grid gap-1.5">
            <h2 className="m-0 text-[15px] font-semibold">连接 GA4，查看 AI 助手带来的访问和转化</h2>
            <p className="m-0 max-w-[560px] text-xs leading-5 text-muted-foreground">授权后选择网站对应的 GA4 媒体资源。系统按会话来源识别 ChatGPT、Perplexity、Copilot、Gemini、Claude，导入近 90 天的会话、关键事件和购买收入。</p>
          </div>
          <ul className="m-0 grid list-none gap-1.5 p-0 text-xs text-muted-foreground">
            <li>只读权限，不修改 GA4 设置</li>
            <li>每个项目连接一个媒体资源，可随时更换或断开</li>
            <li>转化按 GA4 里设为关键事件的事件统计</li>
            <li>Google AI Overviews 和 AI Mode 的访问在 GA4 里归入自然搜索，不计入这里</li>
          </ul>
          <Button className={primaryButton} onClick={() => setDialog("connect")} size="sm" type="button">连接 GA4</Button>
        </Card>
      ) : (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", connection.syncedAt ? "bg-emerald-500" : "bg-amber-500")} />
                {connection.syncedAt ? "已连接" : "导入中"}
              </span>
              <span className="text-foreground">{connection.propertyName}</span>
              <span className="text-muted-foreground">{connection.streamName} · {connection.measurementId}</span>
              <span className="text-muted-foreground">{connection.accountEmail}</span>
              {connection.syncedAt && <span className="text-muted-foreground">最近同步 {syncTime(connection.syncedAt)}</span>}
            </div>
            {confirmDisconnect ? (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="确认断开 GA4">
                <span className="text-muted-foreground">断开后删除已导入的数据</span>
                <Button className="h-7 px-2.5 text-xs" onClick={() => setConfirmDisconnect(false)} size="sm" type="button" variant="secondary">取消</Button>
                <Button className="h-7 px-2.5 text-xs" onClick={disconnect} size="sm" type="button" variant="destructive">确认断开</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button className="h-7 px-2.5 text-xs" onClick={() => setDialog("property")} size="sm" type="button" variant="secondary">更换媒体资源</Button>
                <Button className="h-7 px-2.5 text-xs" onClick={() => setConfirmDisconnect(true)} size="sm" type="button" variant="ghost">断开</Button>
              </div>
            )}
          </Card>
          {connection.syncedAt ? <AttributionReport /> : <ImportProgress key={connection.connectedAt} />}
        </>
      )}

      {dialog && (
        <Ga4ConnectDialog
          currentPropertyId={connection?.propertyId}
          initialStep={dialog === "property" ? "property" : "authorize"}
          onClose={() => setDialog(null)}
          onConnected={connected}
        />
      )}
    </div>
  );
}

const importSteps = ["读取 AI 助手来源会话", "汇总关键事件与购买收入", "整理落地页"];

function ImportProgress() {
  const [done, setDone] = useState(0);
  useEffect(() => {
    const timers = importSteps.map((_, i) => window.setTimeout(() => setDone(i + 1), ((i + 1) * IMPORT_MS) / (importSteps.length + 0.5)));
    return () => timers.forEach(window.clearTimeout);
  }, []);
  return (
    <Card className="grid gap-4 px-6 py-8" aria-live="polite">
      <div className="flex items-center gap-2">
        <Loader2 aria-hidden="true" className="animate-spin text-muted-foreground" size={16} />
        <h2 className="m-0 text-[15px] font-semibold">正在导入近 90 天数据</h2>
      </div>
      <ol className="m-0 grid list-none gap-2 p-0 text-xs">
        {importSteps.map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2", i < done ? "text-foreground" : "text-muted-foreground")}>
            <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", i < done ? "bg-emerald-500" : "bg-border")} />
            {label}
            {i < done && <span className="sr-only">（已完成）</span>}
          </li>
        ))}
      </ol>
    </Card>
  );
}

function AttributionReport() {
  const [range, setRange] = useState<RangeKey>("30d");
  const [expanded, setExpanded] = useState(false);
  const [sortBy, setSortBy] = useState<PageSort>("sessions");
  const selectedDays = daily.slice(-rangeDays[range]);
  const rows = platforms.map((platform) => {
    const sessions = selectedDays.reduce((n, day) => n + day.sessions[platform.name], 0);
    const converted = Math.round(sessions * platform.cvr);
    return {
      name: platform.name,
      color: platform.color,
      sessions,
      converted,
      keyEvents: converted + Math.round(converted * platform.repeatKeyEvents),
      engaged: Math.round(sessions * platform.engagement),
      revenue: Math.round(converted * platform.revenuePerConversion),
    };
  });
  const total = rows.reduce((a, b) => ({
    sessions: a.sessions + b.sessions,
    converted: a.converted + b.converted,
    keyEvents: a.keyEvents + b.keyEvents,
    revenue: a.revenue + b.revenue,
  }), { sessions: 0, converted: 0, keyEvents: 0, revenue: 0 });
  const tiles = [
    { label: "AI 来源会话", value: count(total.sessions), tip: "来源可识别为 AI 助手的 GA4 会话。" },
    { label: "关键事件次数", value: count(total.keyEvents), tip: "被标记为关键事件的触发次数。同一会话可计多次。" },
    { label: "转化会话", value: count(total.converted), tip: "至少触发一次关键事件的会话。同一会话只计一次。" },
    { label: "会话转化率", value: rate(total.converted, total.sessions), tip: "转化会话占 AI 来源会话的比例。" },
    { label: "购买收入", value: money(total.revenue), tip: "按可识别的 AI 来源会话汇总的购买收入。" },
  ];
  const chartData = selectedDays.map((day) => ({ date: day.date, ...day.sessions }));
  const otherIndex = landingPages.length;
  const otherShare = 1 - landingPages.reduce((n, page) => n + page.share, 0);
  const pageSessions = allocate(total.sessions, [...landingPages.map((page) => page.share), otherShare]);
  const pageConversions = allocate(total.converted, [...landingPages.map((page, i) => pageSessions[i] * page.cvr), pageSessions[otherIndex] * 0.03]);
  const pageRepeatEvents = allocate(total.keyEvents - total.converted, pageConversions);
  const namedPages = landingPages.map((page, i) => ({
    title: page.title,
    path: page.path,
    sessions: pageSessions[i],
    converted: pageConversions[i],
    keyEvents: pageConversions[i] + pageRepeatEvents[i],
  })).sort((a, b) => b[sortBy] - a[sortBy] || b.sessions - a.sessions);
  const shownPages = expanded ? namedPages : namedPages.slice(0, TOP_PAGES);

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex justify-end">
        <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label="日期范围">
          {(Object.keys(rangeLabel) as RangeKey[]).map((key) => (
            <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)} className={cn("rounded px-3 py-1.5 text-xs font-medium active:scale-[0.98]", range === key ? "bg-muted" : "text-muted-foreground hover:bg-muted/50")}>{rangeLabel[key]}</button>
          ))}
        </div>
      </div>

      <Card className="grid grid-cols-2 gap-0 p-0 lg:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="px-5 py-4 lg:border-r lg:border-border/60 lg:last:border-0">
            <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground">{tile.label}<InfoTooltip text={tile.tip} /></p>
            <p className="m-0 mt-1.5 text-2xl font-semibold tabular-nums">{tile.value}</p>
          </div>
        ))}
      </Card>

      <section className="grid min-w-0 gap-3">
        <SectionIntro title="AI 来源会话趋势" description={`${rangeLabel[range]} · 按日统计`} />
        <Card className="overflow-hidden px-4 py-3">
          <MultiLineTrendChart data={chartData} series={platforms.map((p) => ({ key: p.name, label: p.name, color: p.color, area: false }))} min={0} max={5} unit="" height={250} />
        </Card>
      </section>

      <section className="grid min-w-0 gap-3">
        <SectionIntro title="按 AI 助手" />
        <MetricsTable rows={rows} dimension="AI 助手" />
      </section>

      <section className="grid min-w-0 gap-3">
        <SectionIntro
          title={expanded ? "AI 来源落地页" : `AI 来源落地页 · 前 ${TOP_PAGES}`}
          right={landingPages.length > TOP_PAGES ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="ai-landing-pages"
              className="h-8 w-fit rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground active:scale-[0.98]"
              onClick={() => {
                setExpanded(!expanded);
                setSortBy("sessions");
              }}
            >
              {expanded ? "收起" : `查看全部 ${landingPages.length} 个已列出页面`}
            </button>
          ) : null}
        />
        <Card className="dashboard-scroll p-0">
          <table id="ai-landing-pages" className="w-full min-w-[600px] text-xs">
            <thead className="border-b border-border/70 text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3 text-left font-medium">落地页</th>
                {pageSorts.map(({ key, label }) => (
                  <th key={key} scope="col" aria-sort={sortBy === key ? "descending" : undefined} className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    {expanded ? (
                      <button type="button" onClick={() => setSortBy(key)} className="rounded font-medium hover:text-foreground hover:underline active:scale-[0.98]" aria-label={`按${label}降序排列`}>
                        {label}{sortBy === key && <span aria-hidden="true"> ↓</span>}
                      </button>
                    ) : label}
                  </th>
                ))}
                <th scope="col" className="whitespace-nowrap px-5 py-3 text-right font-medium">转化会话</th>
              </tr>
            </thead>
            <tbody>
              {shownPages.map((page) => (
                <tr key={page.path} className="border-b border-border/50 last:border-0">
                  <th scope="row" className="max-w-[min(52vw,420px)] px-5 py-3 text-left font-medium">
                    {page.title}
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground" title={page.path}>{page.path}</span>
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{count(page.sessions)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{count(page.keyEvents)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{count(page.converted)}</td>
                </tr>
              ))}
            </tbody>
            {expanded && pageSessions[otherIndex] > 0 && (
              <tfoot className="border-t border-border/70 text-muted-foreground">
                <tr>
                  <th scope="row" className="px-5 py-3 text-left font-medium">未单列的落地页</th>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{count(pageSessions[otherIndex])}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{count(pageConversions[otherIndex] + pageRepeatEvents[otherIndex])}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{count(pageConversions[otherIndex])}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </Card>
      </section>
    </div>
  );
}
