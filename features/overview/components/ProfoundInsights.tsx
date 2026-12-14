"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, ExternalLink, FileText, Search, X } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { SectionIntro, SegmentPills } from "@/features/overview/components/primitives";
import { factClaims, sentimentThemes, type EvidenceSource, type FactClaim, type SentimentClaim } from "@/features/overview/data/perception.mock";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { SentimentThemeBreakdown } from "@/features/overview/components/SentimentDrilldown";

type ChatRecord = { qid: string; platform: string; region: string; answerHtml: string };
type SourceKind = "自有官网" | "竞品官网" | "社交媒体" | "第三方";
type DriverRow = { url: string; title: string; host: string; kind: SourceKind; claim: string; quote: string; count: number; share: number; prompt: string; platform: string };

const SOCIAL = new Set(["youtube.com", "instagram.com", "facebook.com", "reddit.com", "tiktok.com"]);
const ACTION: Record<SourceKind, string> = { 自有官网: "更新页面", 竞品官网: "新建内容", 社交媒体: "回应讨论", 第三方: "联系发布方" };
let chatsPromise: Promise<ChatRecord[]> | undefined;

function normalize(text: string) {
  return text.replace(/\s+([,.;:!?’'])/g, "$1").replace(/\s+/g, " ").trim().toLowerCase();
}

function htmlText(html: string) {
  const node = document.createElement("div");
  node.innerHTML = html;
  return node.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

function useChats() {
  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    chatsPromise ??= fetch("/data/bewinch-chats.json").then((response) => (response.ok ? response.json() : Promise.reject(response.status)));
    chatsPromise.then(setChats).catch(() => setError(true));
  }, []);
  return { chats, error };
}

function findAnswer(chats: ChatRecord[], qid: string, platform: string, region: string, quote: string) {
  const target = normalize(quote);
  const candidates = chats.filter((chat) => Number(chat.qid) === Number(qid) && chat.platform === platform && chat.region === region);
  return candidates.map((chat) => htmlText(chat.answerHtml)).find((text) => normalize(text).includes(target)) ?? candidates.map((chat) => htmlText(chat.answerHtml))[0] ?? "";
}

function HighlightedAnswer({ answer, quote }: { answer: string; quote: string }) {
  const index = answer.toLowerCase().indexOf(quote.toLowerCase());
  if (!answer) return <p className="m-0 text-xs text-muted-foreground">原回答加载失败</p>;
  if (index < 0) return <p className="m-0 max-h-56 overflow-y-auto whitespace-pre-wrap text-xs leading-5">{answer}</p>;
  return (
    <p className="m-0 max-h-56 overflow-y-auto whitespace-pre-wrap text-xs leading-5">
      {answer.slice(0, index)}
      <mark className="rounded bg-amber-100 px-0.5 text-foreground">{answer.slice(index, index + quote.length)}</mark>
      {answer.slice(index + quote.length)}
    </p>
  );
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div aria-label={title} aria-modal="true" className="fixed inset-0 z-[70]" role="dialog">
      <button aria-label="关闭详情背景" className="absolute inset-0 cursor-default bg-black/30" onClick={onClose} type="button" />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[720px] flex-col border-l border-border bg-card shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="m-0 text-base font-semibold">{title}</h2>
          <button aria-label="关闭" className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted" onClick={onClose} type="button"><X size={16} /></button>
        </header>
        <div className="grid content-start gap-4 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

function sourceKind(host: string, ownDomains: string[], competitorDomains: string[]): SourceKind {
  const matches = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  if (ownDomains.some(matches)) return "自有官网";
  if (competitorDomains.some(matches)) return "竞品官网";
  return SOCIAL.has(host.replace(/^www\./, "")) ? "社交媒体" : "第三方";
}

function useSourceKinds() {
  const { brandProfile, brands, currentProject } = useDashboard();
  return useMemo(() => {
    const competitors = brands.filter((brand) => brand.projectId === currentProject.id && !brand.isCurrent).flatMap((brand) => brand.domains);
    return (host: string) => sourceKind(host, brandProfile.domains, competitors);
  }, [brandProfile.domains, brands, currentProject.id]);
}

function aggregateDrivers(rows: Omit<DriverRow, "share">[]) {
  const byUrl = new Map<string, Omit<DriverRow, "share">>();
  rows.forEach((row) => {
    const current = byUrl.get(row.url);
    byUrl.set(row.url, current ? { ...current, count: current.count + row.count } : row);
  });
  const total = [...byUrl.values()].reduce((sum, row) => sum + row.count, 0) || 1;
  return [...byUrl.values()].map((row) => ({ ...row, share: Math.round((row.count / total) * 1000) / 10 })).sort((a, b) => b.count - a.count);
}

function DriverTable({ title, claimLabel, rows }: { title: string; claimLabel: string; rows: DriverRow[] }) {
  return (
    <section className="grid gap-3">
      <SectionIntro right={<span className="text-xs text-muted-foreground">演示数据</span>} title={title} />
      <Card className="dashboard-scroll rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-[minmax(240px,1.2fr)_96px_minmax(220px,1fr)_96px_112px] gap-3 border-b border-border/60 bg-muted/20 px-5 py-3 text-[11px] font-medium text-muted-foreground">
            <span>来源页面</span><span>类别</span><span>{claimLabel}</span><span className="text-right">出现占比</span><span>建议动作</span>
          </div>
          {rows.map((row) => (
            <div className="grid grid-cols-[minmax(240px,1.2fr)_96px_minmax(220px,1fr)_96px_112px] items-center gap-3 border-b border-border/50 px-5 py-3 text-xs last:border-b-0" key={`${row.url}-${row.claim}`}>
              <a className="flex min-w-0 items-center gap-1.5 font-medium text-primary hover:underline" href={row.url} rel="noreferrer" target="_blank" title={row.url}>
                <FileText className="shrink-0" size={13} /><span className="truncate">{row.host}{new URL(row.url).pathname}</span><ExternalLink className="shrink-0" size={11} />
              </a>
              <span className="text-muted-foreground">{row.kind}</span>
              <span className="min-w-0"><span className="block truncate font-medium">{row.claim}</span><span className="block truncate text-[11px] text-muted-foreground">「{row.quote}」</span></span>
              <span className="text-right font-semibold tabular-nums">{row.share}%</span>
              <span><span className="rounded-md border border-border bg-muted/30 px-2 py-1 text-[11px]">{ACTION[row.kind]}</span></span>
            </div>
          ))}
          {rows.length === 0 ? <p className="m-0 px-5 py-8 text-center text-xs text-muted-foreground">暂无引用页面</p> : null}
        </div>
      </Card>
    </section>
  );
}

export function SentimentHighlights() {
  const claims = sentimentThemes.flatMap((theme) => theme.claims);
  const positive = claims.filter((claim) => claim.polarity === "正向").sort((a, b) => b.count - a.count).slice(0, 3);
  const negative = claims.filter((claim) => claim.polarity === "负向").sort((a, b) => b.count - a.count).slice(0, 3);
  const total = claims.reduce((sum, claim) => sum + claim.count, 0) || 1;
  const pos = claims.filter((claim) => claim.polarity === "正向").reduce((sum, claim) => sum + claim.count, 0);
  return (
    <Card className="grid gap-4 rounded-lg border border-border/70 bg-card p-5 shadow-none lg:grid-cols-[1fr_1fr_1fr]">
      <div><p className="m-0 text-xs text-muted-foreground">正负说法比例</p><div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted"><span className="bg-emerald-500" style={{ width: `${(pos / total) * 100}%` }} /><span className="bg-rose-500" style={{ width: `${((total - pos) / total) * 100}%` }} /></div><p className="m-0 mt-2 text-xs tabular-nums text-muted-foreground">正向 {pos} · 负向 {total - pos}</p></div>
      {[{ title: "主要正面说法", items: positive, tone: "bg-emerald-500" }, { title: "主要负面说法", items: negative, tone: "bg-rose-500" }].map((group) => (
        <div key={group.title}><p className="m-0 text-xs font-semibold">{group.title}</p><ol className="m-0 mt-2 grid gap-1.5 pl-0 text-xs">{group.items.map((claim) => <li className="flex items-center gap-2" key={claim.label}><span className={cn("h-1.5 w-1.5 rounded-full", group.tone)} /><span className="min-w-0 flex-1 truncate">{claim.label}</span><span className="tabular-nums text-muted-foreground">{claim.count}</span></li>)}</ol></div>
      ))}
    </Card>
  );
}

export function SentimentThemeExplorer() {
  const [view, setView] = useState<"列表" | "下钻">("列表");
  const viewSwitcher = <SegmentPills onChange={setView} options={[{ value: "列表", label: "列表" }, { value: "下钻", label: "下钻" }]} value={view} />;
  return view === "列表" ? <SentimentThemeBreakdown viewSwitcher={viewSwitcher} /> : <SentimentThemeDetail viewSwitcher={viewSwitcher} />;
}

function SentimentThemeDetail({ viewSwitcher }: { viewSwitcher: React.ReactNode }) {
  const { chats, error } = useChats();
  const [theme, setTheme] = useState(sentimentThemes[0]?.theme ?? "");
  const [attribute, setAttribute] = useState<SentimentClaim | null>(sentimentThemes[0]?.claims[0] ?? null);
  const current = sentimentThemes.find((item) => item.theme === theme) ?? sentimentThemes[0];
  const example = attribute?.examples[0];
  const answer = example ? findAnswer(chats, example.qid, example.platform, example.region, example.sentence) : "";
  return (
    <section className="grid gap-3">
      <SectionIntro right={viewSwitcher} title="评价主题" />
      <Card className="grid min-h-[360px] overflow-hidden rounded-lg border border-border/70 bg-card p-0 shadow-none lg:grid-cols-[220px_260px_minmax(0,1fr)]">
        <div className="border-b border-border/60 p-3 lg:border-b-0 lg:border-r">
          {sentimentThemes.map((item) => <button className={cn("flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs", item.theme === theme ? "bg-primary/10 font-semibold text-primary" : "hover:bg-muted/50")} key={item.theme} onClick={() => { setTheme(item.theme); setAttribute(item.claims[0] ?? null); }} type="button">{item.theme}<ChevronRight size={13} /></button>)}
        </div>
        <div className="border-b border-border/60 p-3 lg:border-b-0 lg:border-r">
          {current.claims.map((claim) => <button className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-md px-3 py-2 text-left text-xs", attribute?.label === claim.label ? "bg-muted font-semibold" : "hover:bg-muted/50")} key={claim.label} onClick={() => setAttribute(claim)} type="button"><span className="truncate">{claim.label}</span><span className={claim.polarity === "正向" ? "text-emerald-600" : "text-rose-600"}>{claim.count}</span></button>)}
        </div>
        <div className="grid content-start gap-3 p-4">
          {example ? <><p className="m-0 text-xs text-muted-foreground">{example.platform} · {example.region} · 提示词 {example.qid}</p><p className="m-0 text-sm font-medium">{example.question}</p><HighlightedAnswer answer={error ? "" : answer} quote={example.sentence} /><div className="flex flex-wrap gap-1.5">{example.sources.map((source) => <a className="text-[11px] text-primary hover:underline" href={source.url} key={source.url} rel="noreferrer" target="_blank">{source.host}</a>)}</div></> : <p className="m-0 text-xs text-muted-foreground">暂无原回答</p>}
        </div>
      </Card>
    </section>
  );
}

export function NegativeSentimentDrivers() {
  const kindOf = useSourceKinds();
  const rows = aggregateDrivers(sentimentThemes.flatMap((theme) => theme.claims.filter((claim) => claim.polarity === "负向").flatMap((claim) => claim.examples.flatMap((example) => example.sources.map((source) => ({ ...source, kind: kindOf(source.host), claim: claim.label, quote: example.sentence, count: claim.count, prompt: example.question, platform: example.platform }))))));
  return <DriverTable claimLabel="负面说法" rows={rows} title="负面来源" />;
}

export function TopInaccurateClaims({ onOpen }: { onOpen: (claim: FactClaim) => void }) {
  const rows = factClaims.filter((claim) => claim.verdict === "矛盾").sort((a, b) => b.repeatChats - a.repeatChats);
  return <section className="grid gap-3"><SectionIntro title="主要错误说法" /><Card className="rounded-lg border border-border/70 bg-card p-0 shadow-none">{rows.map((claim, index) => <button className="flex w-full items-center gap-3 border-b border-border/50 px-5 py-3 text-left text-xs last:border-b-0 hover:bg-muted/30" key={claim.id} onClick={() => onOpen(claim)} type="button"><span className="text-muted-foreground">{index + 1}.</span><span className="min-w-0 flex-1 truncate font-medium">{claim.text}</span><span className="text-rose-600 tabular-nums">{claim.repeatChats} 次</span></button>)}</Card></section>;
}

export function InaccuracyDrivers() {
  const kindOf = useSourceKinds();
  const rows = aggregateDrivers(factClaims.filter((claim) => claim.verdict === "矛盾").flatMap((claim) => claim.sources.map((source) => ({ ...source, kind: kindOf(source.host), claim: claim.text, quote: claim.quote, count: claim.repeatChats, prompt: claim.prompt, platform: claim.platform }))));
  return <DriverTable claimLabel="错误说法" rows={rows} title="错误来源" />;
}

export function ClaimAnalysisDrawer({ claim, onClose }: { claim: FactClaim | null; onClose: () => void }) {
  const { facts } = useDashboard();
  const [tab, setTab] = useState<"引用" | "平台" | "提示词">("引用");
  const [query, setQuery] = useState("");
  if (!claim) return null;
  const fact = facts.find((item) => item.id === claim.factId);
  const rows = tab === "引用" ? claim.sources.map((source) => [source.host, source.title || source.url, source.url]) : tab === "平台" ? [[claim.platform, claim.region, ""]] : [[claim.qid, claim.prompt, ""]];
  const visible = rows.filter((row) => row.join(" ").toLowerCase().includes(query.toLowerCase()));
  return (
    <Drawer onClose={onClose} title="说法分析">
      <div><span className="rounded bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700">错误说法</span><h3 className="m-0 mt-3 text-lg font-semibold">{claim.text}</h3><p className="m-0 mt-1 text-xs text-muted-foreground">{claim.repeatChats} 条回答提到</p></div>
      <div className="grid gap-3 sm:grid-cols-2"><Card className="rounded-lg border p-4 shadow-none"><h4 className="m-0 text-xs font-semibold">为什么不准确</h4><p className="m-0 mt-2 text-xs leading-5">AI 原文「{claim.quote}」与核对依据不一致。</p></Card><Card className="rounded-lg border p-4 shadow-none"><h4 className="m-0 text-xs font-semibold">事实库依据</h4><p className="m-0 mt-2 text-xs leading-5">{fact?.text ?? "未找到事实"}</p><p className="m-0 mt-2 text-[11px] text-muted-foreground">{fact ? `${fact.id} · ${fact.origin}` : ""}</p></Card></div>
      <section className="grid gap-3"><div className="flex flex-wrap items-center justify-between gap-3"><SegmentPills onChange={setTab} options={["引用", "平台", "提示词"].map((value) => ({ value: value as typeof tab, label: value }))} value={tab} /><label className="relative"><Search className="absolute left-2 top-2 text-muted-foreground" size={13} /><input aria-label="搜索来源明细" className="h-8 rounded-md border border-border pl-7 pr-2 text-xs" onChange={(event) => setQuery(event.target.value)} value={query} /></label></div><Card className="rounded-lg border p-0 shadow-none">{visible.map(([name, detail, href]) => <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 border-b border-border/50 px-4 py-3 text-xs last:border-b-0" key={`${name}-${detail}`}><span className="font-medium">{name}</span>{href ? <a className="truncate text-primary hover:underline" href={href} rel="noreferrer" target="_blank">{detail}</a> : <span className="text-muted-foreground">{detail}</span>}</div>)}</Card></section>
      <Button className="w-fit" onClick={onClose} size="sm" type="button" variant="secondary">关闭</Button>
    </Drawer>
  );
}
