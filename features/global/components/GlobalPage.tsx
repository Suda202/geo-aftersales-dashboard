"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { orgRegions } from "@/features/shared/data/org";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { countryRows, displayMarketMetric, marketMetricColumns, type CountryRow, type QuestionsJson } from "@/features/global/data/global.mock";

/** 总部/区域视角：按区域 → 国家列指标 */
export function GlobalPage() {
  const { identity, permissions, visibleCountries } = useDashboard();
  const [rows, setRows] = useState<CountryRow[]>(countryRows);
  const [loadState, setLoadState] = useState<"加载中" | "成功" | "失败">("加载中");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  // 新加坡、马来西亚用采集数据的真实 KPI
  useEffect(() => {
    fetch("/data/bewinch-questions.json")
      .then((res) => {
        if (!res.ok) throw new Error("读取采集数据失败");
        return res.json() as Promise<QuestionsJson>;
      })
      .then((data) =>
        setRows((current) =>
          current.map((row) => {
            const kpis = row.code ? data.metrics[`${row.code}||`]?.kpis : undefined;
            if (!kpis) return row;
            return { ...row, metrics: kpis };
          })
        )
      )
      .then(() => setLoadState("成功"))
      .catch(() => setLoadState("失败"));
  }, []);

  const regions = useMemo(
    () =>
      orgRegions
        .map((region) => ({ ...region, rows: rows.filter((row) => row.metrics?.mention_rate && region.countries.includes(row.country) && visibleCountries.includes(row.country)) }))
        .filter((region) => region.rows.length > 0),
    [rows, visibleCountries]
  );
  const total = regions.flatMap((region) => region.rows);

  if (!permissions.viewGlobal) {
    return (
      <div className="grid place-items-center rounded-lg border border-dashed border-border px-6 py-16 text-center">
        <Lock className="mb-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <p className="m-0 text-sm font-medium text-foreground">「{identity.title}」没有全球汇总权限</p>
        <p className="m-0 mt-1 text-xs text-muted-foreground">国家团队在「概览分析」查看本国数据；切换到总部或区域身份可查看汇总。</p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="dashboard-toolbar flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-xl font-bold tracking-tight text-foreground">全球汇总</h1>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            {identity.level === "总部" ? "全部区域" : identity.title} · 数据截至 2026-09-14
          </p>
        </div>
      </div>

      <section className="min-w-0 rounded-lg border border-border bg-card">
        <div className="dashboard-scroll">
          {total.length ? <table className="w-full min-w-[700px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/60 text-xs text-muted-foreground">
                <th className="px-5 py-2.5 text-left font-medium">区域 / 国家</th>
                {marketMetricColumns.map(([key, label]) => <th key={key} className="whitespace-nowrap px-3 py-2.5 text-right font-medium">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {regions.map((region) => {
                const open = !collapsed.has(region.id);
                return [
                  <tr className="border-b border-border/50 bg-muted/30" key={region.id}>
                    <td className="px-5 py-2.5">
                      <button
                        aria-expanded={open}
                        className="flex items-center gap-1.5 font-semibold text-foreground"
                        onClick={() =>
                          setCollapsed((current) => {
                            const next = new Set(current);
                            if (next.has(region.id)) next.delete(region.id);
                            else next.add(region.id);
                            return next;
                          })
                        }
                        type="button"
                      >
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open ? "" : "-rotate-90")} aria-hidden="true" />
                        {region.name}
                        <span className="text-xs font-normal text-muted-foreground">{region.rows.length} 国</span>
                      </button>
                    </td>
                    <td colSpan={marketMetricColumns.length} />
                  </tr>,
                  ...(open
                    ? region.rows.map((row) => {
                        return (
                          <tr
                            className="border-b border-border/40 last:border-b-0"
                            key={row.country}
                          >
                            <td className="py-2.5 pl-11 pr-5">
                              <span className="text-foreground">{row.country}</span>
                              {row.demo ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-700">演示</span> : null}
                            </td>
                            {marketMetricColumns.map(([key]) => <td key={key} className="px-3 py-2.5 text-right tabular-nums">{displayMarketMetric(key, row.metrics)}</td>)}
                          </tr>
                        );
                      })
                    : []),
                ];
              })}
            </tbody>
          </table> : <p className="m-0 px-5 py-10 text-center text-sm text-muted-foreground">{loadState === "加载中" ? "正在加载市场指标" : loadState === "失败" ? "暂时无法读取市场指标" : "当前范围没有可展示的市场指标"}</p>}
        </div>
        <p className="m-0 border-t border-border/60 px-5 py-2.5 text-[11px] text-muted-foreground">
          新加坡、马来西亚使用现有采集切片；英国和美国为演示。现有切片未提供的指标以「—」显示。
        </p>
      </section>
    </div>
  );
}
