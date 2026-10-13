"use client";

import { cn } from "@/lib/utils";

/**
 * 环比（演示模拟）：原型还没有上一周期的真实数据。大数字用 overviewMetrics 里的演示值，
 * 排名里其余各行按名称生成稳定的演示值；数值为 0 或无数据的行记为不变。
 */
const MOCK_DELTA_STEPS = [-1.6, -0.8, -0.3, 0, 0, 0.4, 0.9, 1.5, 2.1];

export function mockDelta(name: string, metric: string, current: number, unit: string) {
  if (!Number.isFinite(current) || current <= 0 || current >= 99) return 0;
  let hash = 0;
  for (const ch of `${metric}:${name}`) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const step = MOCK_DELTA_STEPS[hash % MOCK_DELTA_STEPS.length];
  // 平均提及位置这类小数指标，按 1/10 缩放
  return unit === "%" ? step : Number((step / 10).toFixed(1));
}

/** 环比：上升绿色、下降红色、不变灰色「–」；lowerIsBetter（如平均提及位置）时颜色反过来，变小为绿 */
export function DeltaText({
  delta,
  unit = "%",
  lowerIsBetter = false,
  digits = 1,
}: {
  delta?: number;
  unit?: string;
  lowerIsBetter?: boolean;
  /** 小数位数；计数类指标传 0 */
  digits?: number;
}) {
  if (!delta) return <span className="font-medium tabular-nums text-muted-foreground">–</span>;
  const up = delta > 0;
  const good = lowerIsBetter ? !up : up;
  return (
    <span className={cn("font-medium tabular-nums", good ? "text-emerald-600" : "text-red-500")}>
      {up ? "+" : ""}
      {delta.toFixed(digits)}
      {unit}
    </span>
  );
}
