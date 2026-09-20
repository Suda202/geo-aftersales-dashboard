// Citations feature mock 数据（Bewinch 真实采集，ChatGPT + Gemini）
import type { CitationSourceRow } from "@/types/analytics";

export const citationLevels = ["domain", "host", "url"] as const;

export const citationSources: CitationSourceRow[] = [
  { level: "domain", source: "forbes.com", retrieved: "63", citation: "8.6", type: "媒体" },
  { level: "url", source: "forbes.com/.../best-countertop-water-filters", retrieved: "12", citation: "5.5", type: "媒体" },
  { level: "domain", source: "bewinch.com", retrieved: "50", citation: "6.8", type: "企业站" },
  {
    level: "url",
    source: "bewinch.com/.../installation-free-countertop-water-purifier",
    retrieved: "9",
    citation: "4.1",
    type: "企业站",
  },
  { level: "domain", source: "vritimes.com", retrieved: "28", citation: "3.8", type: "媒体" },
  { level: "domain", source: "waterpurifier.sg", retrieved: "23", citation: "3.1", type: "媒体" },
  { level: "url", source: "waterpurifier.sg/compare/sterra-vs-novita", retrieved: "5", citation: "2.3", type: "媒体" },
  { level: "domain", source: "youtube.com", retrieved: "15", citation: "2.0", type: "UGC" },
  { level: "domain", source: "coway.com.my", retrieved: "15", citation: "2.0", type: "企业站" },
  { level: "domain", source: "sterra.sg", retrieved: "18", citation: "2.5", type: "企业站" },
  { level: "domain", source: "novita.com.sg", retrieved: "12", citation: "1.6", type: "企业站" },
];

export const citationTypeColors: Record<string, string> = {
  UGC: "#3366FF",
  媒体: "#22C55E",
  企业站: "#F59E0B",
  其他: "#94A3B8",
};

export const citationTypeCategory: Record<string, string> = {
  UGC: "UGC",
  媒体: "媒体",
  企业站: "企业站",
};
