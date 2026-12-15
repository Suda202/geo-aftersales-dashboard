"use client";

import { useMemo } from "react";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { cn } from "@/lib/utils";

const tones = {
  自有网站: "bg-emerald-100 text-emerald-700",
  竞品网站: "bg-rose-100 text-rose-700",
  企业网站: "bg-orange-100 text-orange-700",
  社交平台: "bg-purple-100 text-purple-700",
  媒体网站: "bg-blue-100 text-blue-700",
  新闻稿平台: "bg-cyan-100 text-cyan-700",
  机构网站: "bg-amber-100 text-amber-700",
  其他: "bg-muted text-muted-foreground",
};

export type CitationKind = keyof typeof tones;

const knownDomains: Record<string, CitationKind> = {
  "forbes.com": "媒体网站",
  "vritimes.com": "媒体网站",
  "waterpurifier.sg": "媒体网站",
  "voiceofasean.com": "媒体网站",
  "waterfilterguru.com": "媒体网站",
  "misslobang.com": "媒体网站",
  "cnet.com": "媒体网站",
  "consumerreports.org": "媒体网站",
  "coway.com.my": "竞品网站",
  "novita.com.sg": "竞品网站",
  "sterra.sg": "竞品网站",
  "velta.my": "企业网站",
  "velta.sg": "企业网站",
  "youtube.com": "社交平台",
  "instagram.com": "社交平台",
  "facebook.com": "社交平台",
  "reddit.com": "社交平台",
  "tiktok.com": "社交平台",
  "pub.gov.sg": "机构网站",
};

export function useCitationKind() {
  const { brandProfile, brands, currentProject } = useDashboard();
  return useMemo(() => {
    const ownDomains = brandProfile.domains;
    const competitors = brands.filter((brand) => brand.projectId === currentProject.id && !brand.isCurrent).flatMap((brand) => brand.domains);
    return (value: string): CitationKind => {
      const host = value.toLowerCase().replace(/^www\./, "");
      const matches = (domain: string) => host === domain || host.endsWith(`.${domain}`);
      if (ownDomains.some(matches)) return "自有网站";
      if (competitors.some(matches)) return "竞品网站";
      return Object.entries(knownDomains).find(([domain]) => matches(domain))?.[1] ?? "其他";
    };
  }, [brandProfile.domains, brands, currentProject.id]);
}

export function CitationKindBadge({ kind }: { kind: CitationKind }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", tones[kind])}>{kind}</span>;
}
