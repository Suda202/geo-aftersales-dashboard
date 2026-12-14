"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { MultiLineTrendChart } from "@/features/shared/components/charts";
import { DeltaText } from "@/features/shared/components/DeltaText";
import { InfoTooltip, SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import {
  aiSummary,
  channelRows,
  dailyTrend,
  landingPages,
  marketFactor,
  platformColors,
  platformReported,
  platformRows,
  rangeFactor,
  rangeLabel,
  type MarketKey,
  type RangeKey,
} from "@/features/attribution/data/attribution.mock";

// AI 来源转化（海尔需求第 6 条：业务引流与线索归因）——全部为演示数据
// 结构参考 Peec AI Referrals：KPI 一排 → 按平台趋势 → 平台拆分；Details 里看落地页与渠道对比。
// GSC、Bing、ChatGPT Business Hub 的平台自报数据单独成块，原值展示，不和 GA4 相加。

type Tab = "overview" | "pages";

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const money = (n: number) => `S$${fmt(n)}`;
const rate = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "—");

function SourceTag({ source }: { source: string }) {
  return <span className="rounded border border-border bg-muted/40 px-1 py-px text-[10px] font-medium text-muted-foreground">{source}</span>;
}

function Th({ children, right, className }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <th className={cn("px-3 py-3 first:pl-5 last:pr-5", right ? "text-right" : "text-left", className)}>{children}</th>;
}

function Td({ children, right, className }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={cn("px-3 py-3 first:pl-5 last:pr-5", right && "text-right tabular-nums", className)}>{children}</td>;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="h-1.5 flex-1 rounded-full bg-muted/60">
      <div className="h-1.5 rounded-full" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />
    </div>
  );
}

// ── 总览 ──

function KpiTiles({ scale }: { scale: number }) {
  const c = aiSummary.current;
  const p = aiSummary.previous;
  const growth = (a: number, b: number) => Number((((a - b) / b) * 100).toFixed(1));
  const tiles = [
    { label: "AI 来源会话", value: fmt(c.sessions * scale), delta: growth(c.sessions, p.sessions), unit: "%", tip: "GA4 里来源（referrer）或 UTM 是 AI 平台的会话" },
    { label: "AI 流量占比", value: `${c.share}%`, delta: Number((c.share - p.share).toFixed(1)), unit: "pp", tip: "AI 来源会话 ÷ 全站会话" },
    { label: "关键事件", value: fmt(c.keyEvents * scale), delta: growth(c.keyEvents, p.keyEvents), unit: "%", tip: "GA4 关键事件：表单提交、WhatsApp 点击、购买" },
    { label: "会话转化率", value: `${c.cvr}%`, delta: Number((c.cvr - p.cvr).toFixed(1)), unit: "pp", tip: "至少发生一次关键事件的 AI 来源会话占比" },
    { label: "收入", value: money(c.revenue * scale), delta: growth(c.revenue, p.revenue), unit: "%", tip: "AI 来源会话上的购买金额，扣除退款" },
  ];
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {tiles.map((t) => (
        <Card className="rounded-lg border border-border/70 bg-card p-4 shadow-none" key={t.label}>
          <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            {t.label}
            <InfoTooltip text={t.tip} />
          </p>
          <p className="m-0 mt-2 text-2xl font-semibold tracking-tight tabular-nums">{t.value}</p>
          <p className="m-0 mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <DeltaText delta={t.delta} unit={t.unit} />
            较上一周期
          </p>
        </Card>
      ))}
    </section>
  );
}

function TrendByPlatform({ marketScale, range }: { marketScale: number; range: RangeKey }) {
  const keys = ["ChatGPT", "Perplexity", "Copilot", "Gemini"] as const;
  // 7 天看最近 7 天；30、90 天都画最近 30 天的日数据（演示数据只有 30 天）
  const days = range === "7d" ? 7 : 30;
  const data = dailyTrend.slice(-days).map((d) => ({
    date: d.date,
    ...Object.fromEntries(keys.map((k) => [k, Math.round(d[k] * marketScale)])),
  }));
  return (
    <section className="grid gap-3">
      <SectionIntro title="AI 来源会话趋势" description={range === "90d" ? "按日，最近 30 天" : "按日"} right={<SourceTag source="GA4" />} />
      <Card className="rounded-lg border border-border/70 bg-card px-4 pb-3 pt-4 shadow-none">
        <MultiLineTrendChart
          data={data}
          height={260}
          max={10}
          min={0}
          series={keys.map((k) => ({ key: k, label: k, color: platformColors[k], area: k === "ChatGPT" }))}
          unit=""
        />
      </Card>
    </section>
  );
}

function PlatformTable({ scale }: { scale: number }) {
  const total = platformRows.reduce((n, r) => n + r.sessions, 0);
  return (
    <section className="grid gap-3">
      <SectionIntro title="按 AI 平台" right={<SourceTag source="GA4" />} />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <table className="w-full min-w-[720px] text-xs">
          <thead>
            <tr className="border-b border-border/60 text-[11px] font-medium text-muted-foreground">
              <Th>AI 平台</Th>
              <Th right>会话</Th>
              <Th className="w-[28%]">占 AI 会话</Th>
              <Th right>关键事件</Th>
              <Th right>转化率</Th>
              <Th right>收入</Th>
            </tr>
          </thead>
          <tbody>
            {platformRows.map((r) => (
              <tr className="border-b border-border/40 last:border-0" key={r.platform}>
                <Td>
                  <span className="inline-flex items-center gap-2 font-medium">
                    <span className="h-2 w-2 rounded-full" style={{ background: platformColors[r.platform] }} />
                    {r.platform}
                  </span>
                </Td>
                <Td right>{fmt(r.sessions * scale)}</Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <Bar color={platformColors[r.platform]} max={total} value={r.sessions} />
                    <span className="w-11 text-right tabular-nums text-muted-foreground">{rate(r.sessions, total)}</span>
                  </div>
                </Td>
                <Td right>{fmt(r.keyEvents * scale)}</Td>
                <Td right>{rate(r.keyEvents, r.sessions)}</Td>
                <Td right>{r.revenue ? money(r.revenue * scale) : "—"}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

function ReportedCard({ title, source, window, children }: { title: string; source: string; window: string; children: React.ReactNode }) {
  return (
    <Card className="grid content-start gap-3 rounded-lg border border-border/70 bg-card p-4 shadow-none">
      <div>
        <p className="m-0 text-sm font-semibold">{title}</p>
        <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">
          {source} · {window}
        </p>
      </div>
      {children}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="m-0 text-[11px] text-muted-foreground">{label}</p>
      <p className="m-0 mt-0.5 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function PlatformReported({ scale, range }: { scale: number; range: RangeKey }) {
  const { gsc, bing, chatgpt } = platformReported;
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="平台自报数据"
        tooltip="各平台后台导出或抄录的原值；统计口径各不相同，不和 GA4 会话相加"
        description="AI 平台自己报告的展示、引用和点击。Google AI 的点击在 GA4 里记作自然搜索，只能在这里看。"
      />
      <div className="grid gap-3 lg:grid-cols-3">
        <ReportedCard source={gsc.source} title="Google AI Overviews / AI Mode" window={rangeLabel[range]}>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="展示" value={fmt(gsc.impressions * scale)} />
            <Stat label="点击" value={fmt(gsc.clicks * scale)} />
            <Stat label="点击率" value={rate(gsc.clicks, gsc.impressions)} />
          </div>
        </ReportedCard>
        <ReportedCard source={bing.source} title="Copilot / Bing" window={rangeLabel[range]}>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="引用" value={fmt(bing.citations * scale)} />
            <Stat label="被引用页面" value={fmt(bing.citedPages)} />
          </div>
          <p className="m-0 text-[11px] leading-5 text-muted-foreground">Bing 不提供点击数</p>
        </ReportedCard>
        <ReportedCard source={chatgpt.source} title="ChatGPT" window={`${chatgpt.window} · ${chatgpt.capturedAt} 录入`}>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="提及" value={fmt(chatgpt.mentions)} />
            <Stat label="点击" value={fmt(chatgpt.clicks)} />
            <Stat label="点击率" value={rate(chatgpt.clicks, chatgpt.mentions)} />
          </div>
          <div className="grid gap-1.5">
            <p className="m-0 text-[11px] text-muted-foreground">前 5 个话题</p>
            {chatgpt.topics.map((t) => (
              <div className="grid grid-cols-[minmax(0,1fr)_64px_32px] items-center gap-2 text-[11px]" key={t.name}>
                <span className="truncate" title={t.name}>{t.name}</span>
                <Bar color="hsl(var(--primary))" max={100} value={t.share} />
                <span className="text-right tabular-nums text-muted-foreground">{t.share}%</span>
              </div>
            ))}
          </div>
          <p className="m-0 text-[11px] leading-5 text-muted-foreground">提及只算链接或引用了官网的回答。Business Hub 只有 7 / 28 天窗口、无导出，按周录入，不随上方筛选变化</p>
        </ReportedCard>
      </div>
    </section>
  );
}

// ── 落地页与渠道 ──

function LandingPagesTable({ scale }: { scale: number }) {
  return (
    <section className="grid gap-3">
      <SectionIntro
        title="落地页"
        tooltip="同一篇文章的 en-hk、zh-hk、en-au 等语言版本按路径合并为一页"
        description="AI 来源访客落在哪些页面、转化如何；右侧是同一页面在 Google AI 和 Bing 里的展示与引用。"
      />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <table className="w-full min-w-[1000px] text-xs">
          <thead>
            <tr className="border-b border-border/60 text-[11px] font-medium text-muted-foreground">
              <Th>页面</Th>
              <Th right>AI 来源会话</Th>
              <Th right>关键事件</Th>
              <Th right>转化率</Th>
              <Th right>收入</Th>
              <Th className="border-l border-border/60" right>
                <span className="inline-flex items-center gap-1">Google AI 展示 <SourceTag source="GSC" /></span>
              </Th>
              <Th right>点击</Th>
              <Th right>点击率</Th>
              <Th right>
                <span className="inline-flex items-center gap-1">Bing 引用 <SourceTag source="Bing" /></span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {landingPages.map((p) => (
              <tr className="border-b border-border/40 last:border-0" key={p.id}>
                <Td className="max-w-[300px]">
                  <p className="m-0 flex items-center gap-1.5 font-medium">
                    {p.title}
                    <span className="rounded bg-muted px-1 text-[10px] font-normal text-muted-foreground">{p.kind}</span>
                  </p>
                  <p className="m-0 mt-0.5 truncate text-[11px] text-muted-foreground" title={p.path}>{p.path}</p>
                </Td>
                <Td right>{fmt(p.ga4.sessions * scale)}</Td>
                <Td right>{fmt(p.ga4.keyEvents * scale)}</Td>
                <Td right>{rate(p.ga4.keyEvents, p.ga4.sessions)}</Td>
                <Td right>{p.ga4.revenue ? money(p.ga4.revenue * scale) : "—"}</Td>
                <Td className="border-l border-border/60" right>{fmt(p.gsc.impressions * scale)}</Td>
                <Td right>{fmt(p.gsc.clicks * scale)}</Td>
                <Td right>{rate(p.gsc.clicks, p.gsc.impressions)}</Td>
                <Td right>{fmt(p.bingCitations * scale)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
  );
}

function ChannelCompare({ scale }: { scale: number }) {
  const max = Math.max(...channelRows.map((r) => r.cvr));
  return (
    <section className="grid gap-3">
      <SectionIntro title="渠道对比" description="AI 助手和其他渠道的会话与转化率放在一起看" right={<SourceTag source="GA4" />} />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <table className="w-full min-w-[720px] text-xs">
          <thead>
            <tr className="border-b border-border/60 text-[11px] font-medium text-muted-foreground">
              <Th>渠道</Th>
              <Th right>会话</Th>
              <Th className="w-[30%]">会话转化率</Th>
              <Th>说明</Th>
            </tr>
          </thead>
          <tbody>
            {channelRows.map((r) => (
              <tr className={cn("border-b border-border/40 last:border-0", r.highlight && "bg-primary/[0.04]")} key={r.channel}>
                <Td className={cn(r.highlight && "font-semibold text-primary")}>{r.channel}</Td>
                <Td right>{fmt(r.sessions * scale)}</Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <Bar color={r.highlight ? "hsl(var(--primary))" : "#94A3B8"} max={max} value={r.cvr} />
                    <span className="w-10 text-right tabular-nums">{r.cvr}%</span>
                  </div>
                </Td>
                <Td className="text-muted-foreground">{r.note ?? ""}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </section>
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
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">演示数据</span>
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
        <div className="scrollbar-none flex min-w-0 items-center gap-6 overflow-x-auto">
          {(
            [
              { id: "overview", label: "总览" },
              { id: "pages", label: "落地页与渠道" },
            ] as const
          ).map((t) => (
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
        <Button className="h-8 shrink-0 gap-1.5 rounded-md px-3 text-xs" onClick={() => notify?.("导出任务已创建，完成后会发送到您的邮箱")} size="sm" type="button" variant="secondary">
          <Download size={12} />
          导出
        </Button>
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6">
          <KpiTiles scale={scale} />
          <TrendByPlatform marketScale={marketFactor[market]} range={range} />
          <PlatformTable scale={scale} />
          <PlatformReported range={range} scale={scale} />
        </div>
      ) : (
        <div className="grid gap-6">
          <LandingPagesTable scale={scale} />
          <ChannelCompare scale={scale} />
        </div>
      )}
    </div>
  );
}
