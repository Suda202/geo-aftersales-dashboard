"use client";

import { Building2, Check, ChevronDown, Database, Globe, Hash, Layers, Link2, Medal, Percent, Tag, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/ui";
import { visibilityMatrixData, visibilityMatrixPlatforms, visibilityMatrixTopics } from "@/features/overview/data/overview.mock";
import { personas } from "@/features/shared/data/personas";
import { cn } from "@/lib/utils";

// ── 维度 ──

export type MatrixDim = "brand" | "website" | "platform" | "topic" | "tag" | "region" | "persona" | "theme";

const dimMeta: Record<MatrixDim, { label: string; icon: LucideIcon; members: string[] }> = {
  brand: { label: "竞品", icon: Building2, members: ["Bewinch", "Coway", "Novita", "Sterra"] },
  website: {
    label: "网站",
    icon: Link2,
    members: ["bewinch.com", "forbes.com", "coway.com.my", "vritimes.com", "waterpurifier.sg", "sterra.sg", "youtube.com"],
  },
  platform: { label: "平台", icon: Layers, members: ["ChatGPT", "AIO", "Gemini", "Perplexity"] },
  topic: { label: "主题", icon: Hash, members: ["台式净饮机", "小户型净饮机"] },
  tag: { label: "标签", icon: Tag, members: ["发现型", "竞品型", "评价型", "品类认知"] },
  region: { label: "地区", icon: Globe, members: ["马来西亚", "新加坡"] },
  persona: { label: "用户画像", icon: Users, members: personas.map((p) => p.name) },
  theme: { label: "评价项", icon: Database, members: ["安装便利", "机身尺寸", "滤芯成本", "水温控制", "净化效果", "综合评价"] },
};

const brandColors: Record<string, string> = { Bewinch: "#4bb62f", Coway: "#2769d8", Novita: "#d9822b", Sterra: "#884fe6" };
const platformColors: Record<string, string> = { ChatGPT: "#10A37F", AIO: "#4285F4", Gemini: "#8E75FF", Perplexity: "#10B981" };
const OWNED = new Set(["Bewinch", "bewinch.com"]);
const metricsFallback = 72;

// ── 数值（演示模拟，Bewinch 主题×平台提及率为真实采集值） ──

type MetricKey = "mention" | "citation" | "sentiment";

/** 各维度成员相对 Bewinch 整体水平的系数 */
const factors: Partial<Record<MatrixDim, Record<string, number>>> = {
  platform: { ChatGPT: 1.1, AIO: 2.6, Gemini: 0.35, Perplexity: 0.25 },
  topic: { 台式净饮机: 0.95, 小户型净饮机: 1.08 },
  tag: { 发现型: 1, 竞品型: 1.3, 评价型: 0.82, 品类认知: 0.9 },
  region: { 马来西亚: 1.05, 新加坡: 0.95 },
  persona: { 小户型公寓住户: 1.12, 租房家庭: 0.96, "婴幼儿/老人家庭": 0.86 },
};

/** 评价主题的正向占比取自分主题判读，不再乘系数 */
const sentimentThemeShare: Record<string, number> = {
  安装便利: 95.3,
  机身尺寸: 98.1,
  滤芯成本: 33.3,
  水温控制: 100,
  净化效果: 80,
  综合评价: 100,
};
const sentimentBrandShare: Record<string, number> = { Bewinch: 95.2, Coway: 81.7, Novita: 69.7, Sterra: 58.7 };

const sentimentFactors: Partial<Record<MatrixDim, Record<string, number>>> = {
  theme: {},
  platform: { ChatGPT: 1.02, AIO: 1.06, Gemini: 0.95, Perplexity: 0.98 },
  topic: { 台式净饮机: 0.97, 小户型净饮机: 1.04 },
  tag: { 发现型: 1.03, 竞品型: 0.96, 评价型: 0.92, 品类认知: 1 },
  region: { 马来西亚: 1.02, 新加坡: 0.98 },
  persona: { 小户型公寓住户: 1.05, 租房家庭: 1, "婴幼儿/老人家庭": 0.94 },
};

const metricBase: Record<MetricKey, { anchor: Partial<Record<MatrixDim, Record<string, number>>>; fallback: number }> = {
  mention: { anchor: { brand: { Bewinch: 15.9, Coway: 22.4, Novita: 12.5, Sterra: 11 } }, fallback: 15.9 },
  citation: {
    anchor: {
      website: {
        "bewinch.com": 6.8,
        "forbes.com": 8.6,
        "coway.com.my": 2.0,
        "vritimes.com": 3.8,
        "waterpurifier.sg": 3.1,
        "sterra.sg": 2.5,
        "youtube.com": 2.0,
      },
    },
    fallback: 7.7,
  },
  sentiment: { anchor: { brand: { Bewinch: 95.2, Coway: 81.7, Novita: 69.7, Sterra: 58.7 } }, fallback: 95.2 },
};

/** Bewinch 主题 × 平台提及率（真实采集，来自概览 mock 的矩阵数据） */
const realTopicPlatform: Record<string, Record<string, number>> = Object.fromEntries(
  visibilityMatrixTopics.map((topic, r) => [
    topic,
    Object.fromEntries(visibilityMatrixPlatforms.map((platform, c) => [platform, visibilityMatrixData[r][c]])),
  ])
);

function jitter(a: string, b: string, wide = false) {
  let hash = 0;
  for (const ch of `${a}|${b}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  // 品牌 / 网站各自在不同平台、主题上的强弱不同，波动放宽，避免每一列排名都一样
  return wide ? 0.65 + (hash % 71) / 100 : 0.88 + (hash % 25) / 100;
}

function cellValue(metric: MetricKey, rowDim: MatrixDim, row: string, colDim: MatrixDim, col: string) {
  if (metric === "mention") {
    const topic = rowDim === "topic" ? row : colDim === "topic" ? col : null;
    const platform = rowDim === "platform" ? row : colDim === "platform" ? col : null;
    if (topic && platform) return realTopicPlatform[topic]?.[platform] ?? 0;
  }
  const { anchor, fallback } = metricBase[metric];
  let base = fallback;
  for (const [dim, member] of [
    [rowDim, row],
    [colDim, col],
  ] as const) {
    if (anchor[dim]?.[member] !== undefined) base = anchor[dim]![member];
  }
  const table = metric === "sentiment" ? sentimentFactors : factors;
  if (metric === "sentiment") {
    // 主题 × 竞品：主题真实占比 × 该品牌占比 ÷ Bewinch 占比，Bewinch 一列保持真实值
    const theme = rowDim === "theme" ? row : colDim === "theme" ? col : null;
    const brand = rowDim === "brand" ? row : colDim === "brand" ? col : null;
    if (theme && brand) {
      const share = sentimentThemeShare[theme] ?? metricsFallback;
      return Math.min(100, Math.round(share * ((sentimentBrandShare[brand] ?? 72) / 95.2) * 10) / 10);
    }
    if (theme) {
      let v = sentimentThemeShare[theme] ?? metricsFallback;
      for (const [dim, member] of [[rowDim, row], [colDim, col]] as const) {
        if (dim !== "theme") v *= sentimentFactors[dim]?.[member] ?? 1;
      }
      return Math.min(100, Math.max(0, Number((v * (0.97 + (jitter(row, col) - 0.88) / 4)).toFixed(1))));
    }
  }
  let value = base;
  for (const [dim, member] of [
    [rowDim, row],
    [colDim, col],
  ] as const) {
    value *= table[dim]?.[member] ?? 1;
  }
  const wide = [rowDim, colDim].some((d) => d === "brand" || d === "website");
  value *= metric === "sentiment" ? 0.97 + (jitter(row, col) - 0.88) / 4 : jitter(row, col, wide);
  return Math.min(100, Math.max(0, Number(value.toFixed(1))));
}

// ── 下拉 ──

function PillSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon: LucideIcon }[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function handle(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handle);
    return () => document.removeEventListener("pointerdown", handle);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs transition-colors hover:border-primary/50"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{current?.label}</span>
        <ChevronDown className="text-muted-foreground" size={12} />
      </button>
      {open ? (
        <div className="absolute right-0 top-[calc(100%+6px)] z-30 w-44 overflow-hidden rounded-md border border-border/80 bg-popover p-1 shadow-xl shadow-slate-950/10">
          {options.map((opt) => {
            const Icon = opt.icon;
            const active = opt.value === value;
            return (
              <button
                className={cn(
                  "flex h-8 w-full items-center justify-between rounded px-2.5 text-left text-xs transition-colors",
                  active ? "bg-muted/60 text-foreground" : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                type="button"
              >
                <span className="flex items-center gap-2">
                  <Icon size={13} />
                  {opt.label}
                </span>
                {active ? <Check size={12} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function MemberMark({ dim, name }: { dim: MatrixDim; name: string }) {
  const color = dim === "brand" ? brandColors[name] : dim === "platform" ? platformColors[name] : undefined;
  if (!color && dim !== "website") return null;
  return (
    <span
      className="grid h-4 w-4 shrink-0 place-items-center rounded-[4px] text-[9px] font-semibold text-white"
      style={{ background: color ?? (OWNED.has(name) ? brandColors.Bewinch : "#64748B") }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

// ── 矩阵 ──

export function DimensionMatrix({
  title,
  metric,
  valueOptions,
  rowDims,
  colDims,
  defaultRow,
  defaultCol,
}: {
  title: string;
  metric: MetricKey;
  /** 数值选项：第一个为数值本身，第二个（可选）为排名 */
  valueOptions?: { value: "value" | "rank"; label: string }[];
  rowDims: MatrixDim[];
  colDims: MatrixDim[];
  defaultRow: MatrixDim;
  defaultCol: MatrixDim;
}) {
  const [valueMode, setValueMode] = useState<"value" | "rank">("value");
  const [rowDim, setRowDim] = useState<MatrixDim>(defaultRow);
  const [colDim, setColDim] = useState<MatrixDim>(defaultCol);

  // 行列不能是同一个维度：选到对方正在用的维度时互换
  function changeRow(next: MatrixDim) {
    if (next === colDim) setColDim(rowDim);
    setRowDim(next);
  }
  function changeCol(next: MatrixDim) {
    if (next === rowDim) setRowDim(colDim);
    setColDim(next);
  }

  const rows = dimMeta[rowDim].members;
  const cols = dimMeta[colDim].members;

  const values = useMemo(
    () => rows.map((row) => cols.map((col) => cellValue(metric, rowDim, row, colDim, col))),
    [metric, rowDim, colDim, rows, cols]
  );

  // 排名：每一列内按数值从高到低排
  const ranks = useMemo(
    () =>
      values.map((rowValues, r) =>
        rowValues.map((v, c) => 1 + values.filter((other, r2) => r2 !== r && other[c] > v).length)
      ),
    [values]
  );

  const flat = values.flat();
  const max = Math.max(...flat, 0.0001);
  const min = Math.min(...flat);

  function intensity(r: number, c: number) {
    if (valueMode === "rank") return rows.length <= 1 ? 1 : 1 - (ranks[r][c] - 1) / (rows.length - 1);
    return max === min ? 0.5 : (values[r][c] - min) / (max - min);
  }

  const dimOption = (d: MatrixDim) => ({ value: d, label: dimMeta[d].label, icon: dimMeta[d].icon });
  const RowIcon = dimMeta[rowDim].icon;

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="m-0 text-base font-semibold text-foreground">{title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {valueOptions && valueOptions.length > 1 ? (
            <PillSelect
              label="数值"
              onChange={setValueMode}
              options={valueOptions.map((o) => ({ ...o, icon: o.value === "rank" ? Medal : Percent }))}
              value={valueMode}
            />
          ) : null}
          <PillSelect label="行" onChange={changeRow} options={rowDims.map(dimOption)} value={rowDim} />
          <PillSelect label="列" onChange={changeCol} options={colDims.map(dimOption)} value={colDim} />
        </div>
      </div>
      <Card className="overflow-hidden rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="scrollbar-none overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
                <th className="w-[200px] px-4 py-3 text-left font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <RowIcon size={12} />
                    {dimMeta[rowDim].label}
                  </span>
                </th>
                {cols.map((col) => (
                  <th className="px-3 py-3 text-center font-medium" key={col}>
                    <span className="inline-flex max-w-[160px] items-center justify-center gap-1.5">
                      <MemberMark dim={colDim} name={col} />
                      <span className="truncate text-foreground">{col}</span>
                      {OWNED.has(col) ? (
                        <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">自有</span>
                      ) : null}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr className="border-b border-border/50 last:border-b-0" key={row}>
                  <td className="px-4 py-3 font-medium text-foreground">
                    <span className="inline-flex items-center gap-2">
                      <MemberMark dim={rowDim} name={row} />
                      <span className="truncate">{row}</span>
                      {OWNED.has(row) ? (
                        <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">自有</span>
                      ) : null}
                    </span>
                  </td>
                  {cols.map((col, c) => {
                    const t = intensity(r, c);
                    return (
                      <td
                        className={cn("px-3 py-3 text-center font-semibold tabular-nums", t > 0.55 ? "text-white" : "text-foreground")}
                        key={col}
                        style={{ background: `rgba(37, 99, 235, ${(0.06 + t * 0.8).toFixed(2)})` }}
                      >
                        {valueMode === "rank" ? `#${ranks[r][c]}` : `${values[r][c]}%`}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
