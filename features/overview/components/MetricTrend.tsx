"use client";

import { Card } from "@/ui";
import { SectionIntro } from "@/features/overview/components/primitives";
import { MultiLineTrendChart, type TrendPoint } from "@/features/shared/components/charts";

export function MetricTrend({ title, points, min = 0 }: { title: string; points: TrendPoint[]; min?: number }) {
  const chartData = points.map(({ date, value }) => ({ date: date.slice(5), value }));

  return (
    <section className="grid gap-3">
      <SectionIntro title={title} />
      <Card className="rounded-lg border border-border/70 bg-card p-4 shadow-none">
        {points.length ? (
          <MultiLineTrendChart data={chartData} height={180} min={min} max={100} series={[{ key: "value", label: title, color: "#3366FF", area: false }]} showLegend={false} />
        ) : <p className="m-0 py-8 text-center text-xs text-muted-foreground">暂无已核实数据</p>}
      </Card>
    </section>
  );
}
