"use client";

import { useMemo } from "react";
import { BaseEChart } from "./BaseEChart";
import { chartTheme, tooltipStyle } from "./chart-theme";
import type { MultiLineTrendChartProps } from "./types";

/**
 * MultiLineTrendChart —— 多系列趋势折线图
 * 支持同时显示多条折线，每条可配置颜色与渐变面积。
 * 用于洞察页的"可见性 + 域名覆盖"等双系列场景。
 */
export function MultiLineTrendChart({
  data,
  series,
  max,
  min,
  unit = "%",
  invert = false,
  height = 260,
  showLegend = true,
}: MultiLineTrendChartProps) {
  const option = useMemo(() => {
    const t = chartTheme();
    // 传入的 min/max 只是默认刻度；数据超出时自动放宽，避免折线画在可视区外
    const values = data.flatMap((d) => series.map((s) => d[s.key])).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const dataMin = values.length ? Math.min(...values) : min;
    const dataMax = values.length ? Math.max(...values) : max;
    const lower = dataMin < min ? niceFloor(dataMin) : min;
    const upper = dataMax > max ? niceCeil(dataMax * 1.1) : max;
    const range = upper - lower || 1;

    return {
      grid: {
        left: 42,
        right: 20,
        top: showLegend ? 36 : 18,
        bottom: showLegend ? 48 : 28,
        containLabel: false,
      },
      tooltip: {
        trigger: "axis" as const,
        confine: true,
        ...tooltipStyle(),
        formatter: (params: any) => {
          const items = params as Array<{ seriesName: string; value: number; color: string; axisValue?: string }>;
          const date = items[0]?.axisValue ?? "";
          const lines = items.map(
            (item) =>
              `<span style="display:inline-block;margin-right:5px;border-radius:50%;width:8px;height:8px;background:${item.color};"></span>${item.seriesName}: ${formatValue(item.value, unit)}`
          );
          return `${date}<br/>${lines.join("<br/>")}`;
        },
      },
      legend: {
        show: showLegend,
        bottom: 0,
        icon: "roundRect" as const,
        itemWidth: 8,
        itemHeight: 8,
        textStyle: {
          color: t.mutedForeground,
          fontSize: 11,
        },
        data: series.map((s) => s.label),
      },
      xAxis: {
        type: "category" as const,
        data: data.map((d) => String(d.date)),
        boundaryGap: false,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: t.mutedForeground,
          fontSize: 10,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value" as const,
        min: lower,
        max: upper,
        inverse: invert,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: t.mutedForeground,
          fontSize: 10,
          formatter: (val: number) => formatValue(val, unit),
        },
        splitLine: {
          lineStyle: {
            color: t.border,
            type: "dashed" as const,
            opacity: 0.8,
          },
        },
        interval: range / 2,
      },
      series: series.map((s) => {
        const seriesColor = s.color;
        const rgb = seriesColor.startsWith("#")
          ? hexToRgba(seriesColor, 0.14)
          : "rgba(51,102,255,0.14)";
        const rgbFade = seriesColor.startsWith("#")
          ? hexToRgba(seriesColor, 0.02)
          : "rgba(51,102,255,0.02)";
        const showArea = s.area !== false;

        return {
          type: "line" as const,
          name: s.label,
          data: data.map((d) => d[s.key] as number),
          smooth: true,
          symbol: "circle",
          symbolSize: 5,
          // 只有一个点（如选中单日）时显示圆点，否则看不到数据
          showSymbol: data.length === 1,
          lineStyle: {
            color: seriesColor,
            width: 2,
          },
          itemStyle: {
            color: seriesColor,
            borderColor: t.card,
            borderWidth: 2,
          },
          emphasis: {
            focus: "series" as const,
          },
          areaStyle: showArea
            ? {
                color: {
                  type: "linear" as const,
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: rgb },
                    { offset: 1, color: rgbFade },
                  ],
                },
              }
            : undefined,
        };
      }),
    };
  }, [data, series, max, min, unit, invert, showLegend]);

  return <BaseEChart option={option} height={height} />;
}

function niceStep(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.abs(value) || 1));
  return magnitude / 2;
}

function niceCeil(value: number) {
  const step = niceStep(value);
  return Math.ceil(value / step) * step;
}

function niceFloor(value: number) {
  if (value <= 0) return value;
  const step = niceStep(value);
  return Math.floor(value / step) * step;
}

function formatValue(val: number, unit: string) {
  const num = Number.isInteger(val) ? val : val.toFixed(1);
  return `${num}${unit}`;
}

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export default MultiLineTrendChart;
