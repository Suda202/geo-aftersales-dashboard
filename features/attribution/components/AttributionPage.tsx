"use client";

import { useState } from "react";
import { Check, Download, Upload, X } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { InfoTooltip, SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import {
  aiReferrerRules,
  attributionLimits,
  dataSources,
  funnelBase,
  hiddenAiTraffic,
  landingPages,
  marketFactor,
  metricDefinitions,
  platformRows,
  rangeFactor,
  rangeLabel,
  weeklyTrend,
  type MarketKey,
  type RangeKey,
} from "@/features/attribution/data/attribution.mock";

// AI 来源转化（对应海尔需求第 6 条：业务引流与线索归因）
// 参考 Peec AI Referrals：GA4 拆出 AI 来源会话，GSC、Bing 补平台侧数据，按落地页并排展示。
// 只展示各平台自己能报的数，不做订单到提示词的逐条归因（拿不到用户问了什么）。全部为演示数据。

type Tab = "overview" | "pages" | "setup";

const tabs: { id: Tab; label: string }[] = [
  { id: "overview", label: "总览" },
  { id: "pages", label: "落地页" },
  { id: "setup", label: "数据接入与口径" },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");

function SourceTag({ source }: { source: string }) {
  return <span className="rounded border border-border bg-muted/40 px-1 py-px text-[10px] font-medium text-muted-foreground">{source}</span>;
}

function DemoNote({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-[11px] leading-5 text-muted-foreground">{children}</p>;
}

// ── 总览 ──

function KpiTiles({ scale }: { scale: number }) {
  const gsc = platformRows.find((r) => r.platform.startsWith("Google"))!.platformSide!;
  const bing = platformRows.find((r) => r.platform === "Copilot")!.platformSide![0];
  const ai = funnelBase.ai;
  const tiles = [
    { label: "Google AI 展示", value: fmt(gsc[0].value * scale), sub: `点击 ${fmt(gsc[1].value * scale)}`, source: "GSC", tip: "Google AI Overviews 与 AI Mode 里出现官网链接的次数，来自 GSC 生成式 AI 报告" },
    { label: "Bing AI 引用", value: fmt(bing.value * scale), sub: "Copilot 与 Bing", source: "Bing", tip: "Bing AI Performance 报告的引用次数；只说明被引用，不代表有点击" },
    { label: "AI 来源会话", value: fmt(ai.sessions * scale), sub: `有效访问 ${fmt(ai.engaged * scale)}`, source: "GA4", tip: "GA4 里来源或 UTM 命中 AI 平台识别规则的会话；Google AI 的点击记在自然搜索里，不在此数" },
    { label: "咨询 / 留资", value: fmt(ai.leads * scale), sub: `转化率 ${pct(ai.leads, ai.sessions)}`, source: "GA4", tip: "AI 来源会话里的表单提交或 WhatsApp 点击" },
    { label: "下单", value: fmt(ai.orders * scale), sub: `S$${fmt(ai.revenue * scale)}`, source: "Shopify", tip: "GA4 记到 AI 来源会话上的购买（最终点击归因），金额取 Shopify" },
  ];
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {tiles.map((t) => (
        <Card className="rounded-lg border border-border/70 bg-card p-4 shadow-none" key={t.label}>
          <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            {t.label}
            <InfoTooltip text={t.tip} />
            <span className="ml-auto">
              <SourceTag source={t.source} />
            </span>
          </p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight tabular-nums">{t.value}</p>
          <p className="m-0 mt-1 text-xs tabular-nums text-muted-foreground">{t.sub}</p>
        </Card>
      ))}
    </section>
  );
}

function FunnelCompare({ scale }: { scale: number }) {
  const steps = [
    { key: "sessions", label: "会话" },
    { key: "engaged", label: "有效访问" },
    { key: "leads", label: "咨询 / 留资" },
    { key: "orders", label: "下单" },
  ] as const;
  const groups = [
    { name: "AI 来源", data: funnelBase.ai, color: "bg-primary" },
    { name: "自然搜索（对照）", data: funnelBase.organic, color: "bg-slate-400" },
  ];
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="转化漏斗：AI 来源 vs 自然搜索"
        tooltip="两组都用 GA4 会话做分母，条长是相对本组会话的比例"
        description="看 AI 带来的访客是不是更接近成交。下面每一步的百分比是相对上一步的转化率。"
      />
      <Card className="grid gap-5 rounded-lg border border-border/70 bg-card p-5 shadow-none lg:grid-cols-2">
        {groups.map((g) => (
          <div className="grid gap-2.5" key={g.name}>
            <p className="m-0 text-xs font-semibold">{g.name}</p>
            {steps.map((s, i) => {
              const v = g.data[s.key];
              const prev = i ? g.data[steps[i - 1].key] : null;
              return (
                <div className="grid grid-cols-[72px_minmax(0,1fr)_88px] items-center gap-2 text-xs" key={s.key}>
                  <span className="text-muted-foreground">{s.label}</span>
                  <div className="h-5 rounded bg-muted/50">
                    <div className={cn("h-5 rounded", g.color)} style={{ width: `${Math.max((v / g.data.sessions) * 100, 1.5)}%` }} />
                  </div>
                  <span className="text-right tabular-nums">
                    {fmt(v * scale)}
                    {prev !== null ? <span className="ml-1.5 text-muted-foreground">{pct(v, prev)}</span> : null}
                  </span>
                </div>
              );
            })}
            <p className="m-0 text-xs text-muted-foreground">
              会话到下单 <strong className="text-foreground">{pct(g.data.orders, g.data.sessions)}</strong>
            </p>
          </div>
        ))}
      </Card>
    </section>
  );
}

function PlatformTable({ scale }: { scale: number }) {
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="按 AI 平台"
        description="平台侧数据只有 Google（GSC）和 Bing 提供；ChatGPT、Perplexity、Gemini 只能看进站后的 GA4 数据。Google AI 的点击在 GA4 里记作自然搜索，单拆不出来。"
      />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <table className="w-full min-w-[760px] text-xs">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] font-medium text-muted-foreground">
              <th className="px-5 py-3">AI 平台</th>
              <th className="px-3 py-3">平台侧数据</th>
              <th className="px-3 py-3 text-right">AI 来源会话</th>
              <th className="px-3 py-3 text-right">咨询 / 留资</th>
              <th className="px-3 py-3 text-right">下单</th>
              <th className="px-5 py-3">识别方式</th>
            </tr>
          </thead>
          <tbody>
            {platformRows.map((r) => (
              <tr className="border-b border-border/40 last:border-0" key={r.platform}>
                <td className="px-5 py-3 font-medium">{r.platform}</td>
                <td className="px-3 py-3">
                  {r.platformSide ? (
                    <span className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                      {r.platformSide.map((p) => (
                        <span className="inline-flex items-center gap-1" key={p.label}>
                          {p.label} {fmt(p.value * scale)} <SourceTag source={p.source} />
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">平台不提供</span>
                  )}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{r.sessions === null ? <span className="text-muted-foreground">计入自然搜索</span> : fmt(r.sessions * scale)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{r.leads === null ? "—" : fmt(r.leads * scale)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{r.orders === null ? "—" : fmt(r.orders * scale)}</td>
                <td className="px-5 py-3 text-muted-foreground">{r.detect}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

function TrendAndHidden({ scale, trendScale }: { scale: number; trendScale: number }) {
  // 周趋势固定显示近 12 周，只随市场缩放，不随时间范围缩放
  const data = weeklyTrend.map((d) => ({ date: d.date, sessions: Math.round(d.sessions * trendScale), gscClicks: Math.round(d.gscClicks * trendScale) }));
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid gap-3">
        <SectionIntro title="周趋势（近 12 周）" description="GA4 AI 来源会话与 GSC 的 Google AI 点击分开画，不相加" />
        <Card className="rounded-lg border border-border/70 bg-card px-4 pb-3 pt-4 shadow-none">
          <MultiLineTrendChart
            data={data}
            height={240}
            max={10}
            min={0}
            series={[
              { key: "sessions", label: "AI 来源会话（GA4）", color: "#3366FF", area: true },
              { key: "gscClicks", label: "Google AI 点击（GSC）", color: "#F59E0B", area: false },
            ]}
            unit=""
          />
        </Card>
      </div>
      <div className="grid content-start gap-3">
        <SectionIntro title="未单列的 AI 流量" tooltip="这些流量很可能来自 AI，但拿不到会话级证据，不计入上面的转化" />
        <Card className="grid gap-3 rounded-lg border border-border/70 bg-card p-4 shadow-none">
          {hiddenAiTraffic.map((h) => (
            <div className="grid gap-0.5" key={h.label}>
              <p className="m-0 flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium">{h.label}</span>
                <span className="text-base font-semibold tabular-nums">{fmt(h.value * scale)}</span>
              </p>
              <p className="m-0 text-[11px] leading-5 text-muted-foreground">{h.note}</p>
            </div>
          ))}
        </Card>
      </div>
    </section>
  );
}

// ── 落地页 ──

function LandingPagesTab({ scale }: { scale: number }) {
  const rows = [...landingPages].sort((a, b) => b.ga4.sessions - a.ga4.sessions);
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="落地页"
        tooltip="同一篇文章的 en-hk、zh-hk、en-au 等语言版本按路径合并为一页"
        description="三个来源各报各的数，并排放在一起看：哪些页在 AI 里被展示或引用得多，哪些页实际带来了访问和转化。不同来源的数字不相加。"
      />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <table className="w-full min-w-[860px] text-xs">
          <thead>
            <tr className="border-b border-border/60 text-left text-[11px] font-medium text-muted-foreground">
              <th className="px-5 py-3">页面</th>
              <th className="px-3 py-3 text-right">
                <span className="inline-flex items-center gap-1">Google AI 展示 / 点击 <SourceTag source="GSC" /></span>
              </th>
              <th className="px-3 py-3 text-right">
                <span className="inline-flex items-center gap-1">Bing AI 引用 <SourceTag source="Bing" /></span>
              </th>
              <th className="px-3 py-3 text-right">
                <span className="inline-flex items-center gap-1">AI 来源会话 <SourceTag source="GA4" /></span>
              </th>
              <th className="px-3 py-3 text-right">咨询 / 留资</th>
              <th className="px-5 py-3 text-right">下单</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr className="border-b border-border/40 last:border-0" key={p.id}>
                <td className="max-w-[360px] px-5 py-3">
                  <p className="m-0 flex items-center gap-1.5 font-medium">
                    {p.title}
                    <span className="rounded bg-muted px-1 text-[10px] font-normal text-muted-foreground">{p.kind}</span>
                  </p>
                  <p className="m-0 mt-0.5 truncate text-[11px] text-muted-foreground" title={p.path}>{p.path}</p>
                </td>
                <td className="px-3 py-3 text-right tabular-nums">
                  {fmt(p.gsc.impressions * scale)} / {fmt(p.gsc.clicks * scale)}
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{fmt(p.bingCitations * scale)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{fmt(p.ga4.sessions * scale)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{fmt(p.ga4.leads * scale)}</td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(p.ga4.orders * scale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <DemoNote>
        Google AI 的点击在 GA4 里记作自然搜索，所以同一页的「Google AI 点击」不包含在「AI 来源会话」里。
      </DemoNote>
    </section>
  );
}

// ── 数据接入与口径 ──

function SetupTab({ notify }: { notify?: (m: string) => void }) {
  const statusTone = { 已连接: "text-emerald-700 bg-emerald-50 border-emerald-200", 已上传: "text-sky-700 bg-sky-50 border-sky-200", 未接入: "text-muted-foreground bg-muted border-border" } as const;
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionIntro title="数据接入" description="所有接入都是只读，由品牌方授权或导出。GSC 和 Bing 没有公开 API，按月导出上传，页面会提示数据覆盖到哪天。" />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {dataSources.map((d) => (
            <Card className="grid content-start gap-2 rounded-lg border border-border/70 bg-card p-4 shadow-none" key={d.name}>
              <div className="flex items-start justify-between gap-2">
                <p className="m-0 text-sm font-semibold">{d.name}</p>
                <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium", statusTone[d.status])}>{d.status}</span>
              </div>
              <p className="m-0 text-xs leading-5 text-muted-foreground">{d.provides}</p>
              <p className="m-0 text-xs">
                {d.method}
                {d.lastSync ? <span className="text-muted-foreground"> · 最近 {d.lastSync}</span> : null}
                {d.coverage ? <span className="text-muted-foreground"> · {d.coverage}</span> : null}
              </p>
              {d.note ? <p className="m-0 text-[11px] leading-5 text-muted-foreground">{d.note}</p> : null}
              <div>
                <Button
                  className="h-7 gap-1.5 px-2.5 text-xs"
                  onClick={() => notify?.(d.method === "手动上传" ? `已打开 ${d.name} 上传窗口（演示）` : `已发起 ${d.name} 授权（演示）`)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {d.method === "手动上传" ? <Upload size={12} /> : null}
                  {d.method === "手动上传" ? "上传新一期" : d.status === "未接入" ? "发起授权" : "管理授权"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <SectionIntro title="能说明什么、不能说明什么" description="AI 来源的流量只能做到平台和落地页这一层，做不到单个订单对应哪条 AI 回答。" />
        <Card className="grid gap-5 rounded-lg border border-border/70 bg-card p-5 shadow-none md:grid-cols-2">
          <div className="grid content-start gap-2">
            <p className="m-0 text-xs font-semibold">能说明</p>
            {attributionLimits.can.map((t) => (
              <p className="m-0 flex gap-2 text-xs leading-5" key={t}>
                <Check className="mt-0.5 shrink-0 text-emerald-600" size={14} />
                {t}
              </p>
            ))}
          </div>
          <div className="grid content-start gap-2">
            <p className="m-0 text-xs font-semibold">不能说明</p>
            {attributionLimits.cannot.map((t) => (
              <p className="m-0 flex gap-2 text-xs leading-5" key={t}>
                <X className="mt-0.5 shrink-0 text-rose-500" size={14} />
                {t}
              </p>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-3">
          <SectionIntro title="AI 来源识别规则" description="会话来源或 UTM 命中任一规则即算 AI 来源，同一会话只计一次" />
          <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60 text-left text-[11px] font-medium text-muted-foreground">
                  <th className="px-5 py-3">平台</th>
                  <th className="px-3 py-3">referrer</th>
                  <th className="px-5 py-3">UTM</th>
                </tr>
              </thead>
              <tbody>
                {aiReferrerRules.map((r) => (
                  <tr className="border-b border-border/40 last:border-0" key={r.platform}>
                    <td className="px-5 py-2.5 font-medium">{r.platform}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">{r.referrer}</td>
                    <td className="px-5 py-2.5 font-mono text-[11px]">{r.utm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className="grid content-start gap-3">
          <SectionIntro title="指标口径" description="不同来源的数字不相加" />
          <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
            <table className="w-full text-xs">
              <tbody>
                {metricDefinitions.map((m) => (
                  <tr className="border-b border-border/40 last:border-0" key={m.metric}>
                    <td className="whitespace-nowrap px-5 py-2.5 align-top font-medium">{m.metric}</td>
                    <td className="px-3 py-2.5 leading-5">{m.definition}</td>
                    <td className="whitespace-nowrap px-5 py-2.5 align-top"><SourceTag source={m.source} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </section>
    </div>
  );
}

// ── 页面 ──

export function AttributionPage({ notify }: { notify?: (message: string) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [market, setMarket] = useState<MarketKey>("全部");
  const [range, setRange] = useState<RangeKey>("30d");
  const scale = marketFactor[market] * rangeFactor[range];

  return (
    <div className="grid min-w-0 gap-5">
      <div className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="m-0 text-xl font-bold tracking-tight text-foreground">AI 来源转化</h1>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">流量与转化为演示数据</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentPills
            onChange={setMarket}
            options={[
              { value: "全部", label: "全部市场" },
              { value: "新加坡", label: "新加坡" },
              { value: "马来西亚", label: "马来西亚" },
            ]}
            value={market}
          />
          <SegmentPills onChange={setRange} options={(["7d", "30d", "90d"] as const).map((r) => ({ value: r, label: rangeLabel[r] }))} value={range} />
        </div>
      </div>

      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-[hsl(var(--workspace-line))]">
        <div className="scrollbar-none flex min-w-0 items-center gap-4 overflow-x-auto sm:gap-6">
          {tabs.map((t) => (
            <button
              className={cn("relative h-10 shrink-0 text-sm font-medium transition-colors", tab === t.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              key={t.id}
              onClick={() => setTab(t.id)}
              type="button"
            >
              {t.label}
              <span className={cn("absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary transition-opacity", tab === t.id ? "opacity-100" : "opacity-0")} />
            </button>
          ))}
        </div>
        <Button className="h-8 shrink-0 gap-1.5 rounded-md px-2 text-xs sm:px-3" onClick={() => notify?.("导出任务已创建，完成后会发送到您的邮箱")} size="sm" type="button" variant="secondary">
          <Download size={12} />
          导出
        </Button>
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6">
          <KpiTiles scale={scale} />
          <FunnelCompare scale={scale} />
          <PlatformTable scale={scale} />
          <TrendAndHidden scale={scale} trendScale={marketFactor[market]} />
        </div>
      ) : null}
      {tab === "pages" ? <LandingPagesTab scale={scale} /> : null}
      {tab === "setup" ? <SetupTab notify={notify} /> : null}
    </div>
  );
}
