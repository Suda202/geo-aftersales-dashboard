"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Card } from "@/ui";
import { AnswerSources, EvidenceMeta } from "./ClaimDrawer";
import { CitationKindBadge, useCitationKind } from "./CitationKindBadge";
import type { EvidenceSource } from "@/features/overview/data/perception.mock";

export type ClaimAnswer = { platform: string; region: string; qid: string; prompt: string; quote: string; sources: EvidenceSource[] };
export function claimAnswerKey(row: ClaimAnswer) {
  return `${row.platform}|${row.region}|${Number(row.qid)}`;
}

type Dimension = "引用" | "平台" | "提示词";
const dimensions: Dimension[] = ["引用", "平台", "提示词"];
type EvidenceRow = { key: string; label: string; answers: ClaimAnswer[]; source?: EvidenceSource };
type Chat = { qid: number; region: string; platform: string; answerHtml: string };
let answersRequest: Promise<Chat[]> | undefined;
function readAnswers() {
  return answersRequest ??= fetch("/data/bewinch-chats.json").then((r) => {
    if (!r.ok) throw new Error(`Answers: ${r.status}`);
    return r.json() as Promise<Chat[]>;
  }).catch((error) => { answersRequest = undefined; throw error; });
}

function buildRows(answers: ClaimAnswer[], dimension: Dimension) {
  const rows = new Map<string, EvidenceRow>();
  for (const answer of answers) {
    function add(key: string, label: string, source?: EvidenceSource) {
      const item = rows.get(key) ?? { key, label, source, answers: [] };
      if (!item.answers.some((a) => claimAnswerKey(a) === claimAnswerKey(answer))) item.answers.push(answer);
      rows.set(key, item);
    }
    if (dimension === "引用") for (const source of answer.sources) add(source.url, source.title && !/[-–]\s*$/.test(source.title) ? source.title : source.url.replace(/^https?:\/\//, ""), source);
    if (dimension === "平台") add(answer.platform, answer.platform);
    if (dimension === "提示词") add(answer.qid, answer.prompt || "无提示词原文");
  }
  return [...rows.values()].sort((a, b) => b.answers.length - a.answers.length || a.label.localeCompare(b.label));
}

function EvidenceOriginal({ answer }: { answer: ClaimAnswer }) {
  const [body, setBody] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    readAnswers().then((records) => {
      const match = records.find((r) => r.platform === answer.platform && r.region === answer.region && r.qid === Number(answer.qid));
      if (!active) return;
      if (!match?.answerHtml) { setFailed(true); return; }
      // Render stored HTML as text only; preserve paragraph and table boundaries.
      const doc = new DOMParser().parseFromString(match.answerHtml, "text/html");
      doc.querySelectorAll("script,style,template").forEach((n) => n.remove());
      doc.querySelectorAll("p,li,h1,h2,h3,h4,h5,h6,tr,br").forEach((n) => n.append("\n"));
      doc.querySelectorAll("td,th").forEach((n) => n.append(" · "));
      setBody(doc.body.textContent?.trim() || null);
      if (!doc.body.textContent?.trim()) setFailed(true);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [answer]);
  return (
    <div className="grid gap-2">
      <h4 className="m-0 text-xs font-semibold">AI 回答原文</h4>
      <div className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border/70 bg-card p-3 text-sm leading-6">{body ?? (failed ? "暂无完整回答，请查看右侧说法摘录。" : "正在加载回答原文…")}</div>
    </div>
  );
}

export function ClaimBreakdown({ answers, claim, appearanceCount, fact }: { answers: ClaimAnswer[]; claim: string; appearanceCount: number; fact?: string }) {
  const [dimension, setDimension] = useState<Dimension>(() => answers.some((a) => a.sources.length) ? "引用" : "平台");
  const [selected, setSelected] = useState<EvidenceRow | null>(null);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [limit, setLimit] = useState(12);
  const opener = useRef<string | null>(null);
  const rowButtons = useRef(new Map<string, HTMLButtonElement>());
  const back = useRef<HTMLButtonElement | null>(null);
  const refocus = useRef(false);
  const rows = buildRows(answers, dimension);
  const kindOf = useCitationKind();
  const cols = dimension === "引用"
    ? "grid grid-cols-[minmax(0,1fr)_48px_12px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)_48px_12px] sm:gap-3"
    : "grid grid-cols-[minmax(0,1fr)_48px_12px] items-center gap-2";
  useEffect(() => {
    if (selected) back.current?.focus();
    else if (refocus.current) { if (opener.current) rowButtons.current.get(opener.current)?.focus(); refocus.current = false; }
  }, [selected]);
  if (selected) {
    const answer = selected.answers[answerIndex];
    return (
      <section aria-label="证据详情" className="grid min-w-0 gap-4">
        <button className="flex w-fit items-center gap-1 text-xs text-primary hover:underline" onClick={() => { refocus.current = true; setSelected(null); }} ref={back} type="button"><ChevronLeft size={13} />返回说法详情</button>
        <h3 className="m-0 break-words text-sm font-semibold">{selected.label}</h3>
        {selected.source ? <div className="grid gap-1 text-xs text-muted-foreground"><a className="flex w-fit items-center gap-1 text-primary hover:underline" href={selected.source.url} target="_blank" rel="noreferrer">查看引用网页<ExternalLink size={11} /></a><span>暂无引用网页正文快照。下方展示引用该网页的 AI 回答。</span></div> : null}
        {selected.answers.length > 1 ? <label className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">回答<select className="max-w-full rounded-md border border-border bg-card p-1.5 text-foreground" value={answerIndex} onChange={(e) => setAnswerIndex(Number(e.target.value))}>{selected.answers.map((a, i) => <option key={claimAnswerKey(a)} value={i}>{i + 1} · {a.platform} · {a.region}</option>)}</select></label> : null}
        <EvidenceMeta platform={answer.platform} region={answer.region} prompt={answer.prompt} />
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <EvidenceOriginal answer={answer} key={claimAnswerKey(answer)} />
          <Card className="grid h-fit min-w-0 gap-2 border-border/70 p-3 shadow-none"><h4 className="m-0 text-xs font-semibold">对应说法</h4><p className="m-0 break-words text-sm font-medium">{claim}</p><blockquote className="m-0 break-words text-xs leading-5 text-muted-foreground">{answer.quote || "暂无可定位的原文摘录"}</blockquote>{fact && <p className="m-0 break-words text-xs leading-5"><strong>核对依据：</strong>{fact}</p>}</Card>
        </div>
        <AnswerSources sources={answer.sources} />
      </section>
    );
  }
  return (
    <section aria-label="说法证据" className="grid min-w-0 gap-3">
      <h3 className="m-0 text-sm font-semibold">说法证据</h3>
      {answers.length < appearanceCount && <p className="m-0 text-xs text-muted-foreground">已收录 {answers.length} 条可查看的回答</p>}
      <div aria-label="查看证据维度" className="flex gap-1 border-b border-border/60" role="group">{dimensions.map((item) => <button aria-pressed={item === dimension} className={`rounded-t px-3 py-2 text-xs ${item === dimension ? "border-b-2 border-primary text-foreground" : "text-muted-foreground hover:text-foreground"}`} key={item} onClick={() => { setDimension(item); setLimit(12); }} type="button">{item}</button>)}</div>
      <div className="divide-y divide-border/50 overflow-hidden rounded-md border border-border/60 bg-card">
        <div className={`${cols} bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground`}>
          <span>{dimension === "引用" ? "引用网页" : dimension}</span>
          {dimension === "引用" && <><span className="hidden sm:block">类别</span><span className="hidden sm:block">说法摘录</span></>}
          <span className="text-right">回答数</span><span />
        </div>
        {rows.slice(0, limit).map((row) => {
          const quote = row.answers.find((answer) => answer.quote)?.quote;
          const badge = row.source ? <CitationKindBadge kind={kindOf(row.source.host)} /> : null;
          return (
            <button className={`${cols} w-full px-3 py-2.5 text-left text-xs hover:bg-muted/40`} key={row.key} onClick={() => { opener.current = row.key; setAnswerIndex(0); setSelected(row); }} ref={(node) => { if (node) rowButtons.current.set(row.key, node); else rowButtons.current.delete(row.key); }} type="button">
              <span className="min-w-0 break-words">
                <span className={row.source ? "block truncate" : undefined} title={row.label}>{row.label}</span>
                {row.source && <><span className="block truncate text-[11px] text-muted-foreground">{row.source.host}</span><span className="mt-1 block sm:hidden">{badge}</span>{quote && <span className="mt-1 block truncate text-[11px] text-muted-foreground sm:hidden" title={quote}>{quote}</span>}</>}
              </span>
              {row.source && <><span className="hidden sm:block">{badge}</span><span className="hidden truncate text-muted-foreground sm:block" title={quote}>{quote || "—"}</span></>}
              <span className="text-right tabular-nums">{row.answers.length}</span><ChevronRight className="shrink-0 text-muted-foreground" size={13} />
            </button>
          );
        })}
        {!rows.length && <p className="m-0 p-4 text-center text-xs text-muted-foreground">暂无{dimension}记录</p>}
        {rows.length > limit && <button className="w-full p-2.5 text-xs text-primary hover:bg-muted/40" onClick={() => setLimit(rows.length)} type="button">查看全部 {rows.length} 条</button>}
      </div>
    </section>
  );
}
