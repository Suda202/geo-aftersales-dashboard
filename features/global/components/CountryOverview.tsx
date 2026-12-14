"use client";

import { useEffect, useState } from "react";
import { countryRows, displayMarketMetric, marketMetricColumns, type MarketMetrics, type QuestionsJson } from "@/features/global/data/global.mock";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export function CountryOverview({ country }: { country: string }) {
  const { visibleProjects } = useDashboard();
  const row = countryRows.find((item) => item.country === country);
  const code = row?.code;
  const [result, setResult] = useState<{ code: string; kpis?: MarketMetrics; failed?: boolean }>();
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    fetch("/data/bewinch-questions.json").then((res) => {
      if (!res.ok) throw new Error("读取失败");
      return res.json() as Promise<QuestionsJson>;
    }).then((data) => {
      if (!cancelled) setResult({ code, kpis: data.metrics[`${code}||`]?.kpis });
    }).catch(() => {
      if (!cancelled) setResult({ code, failed: true });
    });
    return () => { cancelled = true; };
  }, [code]);
  const kpis = result?.code === code ? result?.kpis : undefined;
  const showDemo = row?.demo;
  const status = showDemo ? "演示数据" : kpis ? "台式净饮机 · 采集日期：2026-09-14" : code && result?.code !== code ? "正在加载采集数据" : code && result?.failed ? "暂时无法读取采集数据" : "暂无采集数据";
  return (
    <section className="grid gap-4">
      <header className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="m-0 text-xl font-bold">{country}概览</h1><p className="m-0 mt-1 text-xs text-muted-foreground">{status}</p></div>
      </header>
      <dl className="m-0 grid gap-3 rounded-lg border border-border bg-card p-5 sm:grid-cols-3">
        {marketMetricColumns.map(([key, label]) => <div key={key}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="m-0 mt-1 text-xl font-semibold tabular-nums">{displayMarketMetric(key, kpis ?? row?.metrics)}</dd></div>)}
      </dl>
      <div className="rounded-lg border border-border bg-card p-5"><h2 className="m-0 text-sm font-semibold">覆盖该市场的项目</h2><p className="m-0 mt-2 text-sm text-muted-foreground">{visibleProjects.filter((project) => project.markets.includes(country)).map((project) => project.name).join("、") || "暂未配置"}</p></div>
    </section>
  );
}
