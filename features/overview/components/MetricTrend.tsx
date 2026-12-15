"use client";

import { Card } from "@/ui";
import { SectionIntro } from "@/features/overview/components/primitives";
import { MultiLineTrendChart, type TrendPoint } from "@/features/shared/components/charts";

export function MetricTrend({ title, points }: { title: string; points: TrendPoint[] }) {
  const chartData = points.map(({ date, value }) => ({ date: date.slice(5), value }));

  return (
    <section className="grid gap-3">
      <SectionIntro title={title} />
      <Card className="rounded-lg border border-border/70 bg-card p-4 shadow-none">
        {points.length ? (
          <>
            <MultiLineTrendChart data={chartData} height={180} min={0} max={100} series={[{ key: "value", label: title, color: "#3366FF", area: false }]} showLegend={false} />
            <details className="text-xs text-muted-foreground">
              <summary className="w-fit cursor-pointer">查看数据</summary>
              <table className="mt-2 w-full max-w-xs text-left tabular-nums">
                <thead><tr><th scope="col">采集日期</th><th scope="col">{title}</th></tr></thead>
                <tbody>{points.map(({ date, value }) => <tr key={date}><td>{date}</td><td>{value}%</td></tr>)}</tbody>
              </table>
            </details>
          </>
        ) : <p className="m-0 py-8 text-center text-xs text-muted-foreground">暂无已核实数据</p>}
      </Card>
    </section>
  );
}
