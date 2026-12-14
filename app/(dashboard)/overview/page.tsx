"use client";

import { useState } from "react";
import Link from "next/link";
import { OverviewPage, type OverviewTab } from "@/features/overview/components";
import { CountryOverview } from "@/features/global/components/CountryOverview";
import { GlobalFilters } from "@/features/shared/components";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function OverviewRoute() {
  const { globalFilters, setGlobalFilters, notify, identity, visibleCountries, currentProject } = useDashboard();
  const [activeTab, setActiveTab] = useState<OverviewTab>("visibility");
  const country = identity.level === "国家" ? identity.scope : undefined;
  if (country && visibleCountries.includes(country)) return <CountryOverview key={country} country={country} />;
  if (identity.level !== "总部" || !currentProject.dataReady) {
    return (
      <div className="rounded-lg border border-border bg-card p-6">
        <h1 className="m-0 text-xl font-bold">概览分析</h1>
        <p className="mb-0 text-sm text-muted-foreground">
          {identity.level === "区域" ? <Link className="text-primary" href="/global">前往全球汇总查看本区域指标</Link> : "当前项目暂无采集数据。"}
        </p>
      </div>
    );
  }

  return (
    <>
      <GlobalFilters
        className="mb-6"
        onChange={setGlobalFilters}
        value={globalFilters}
      />
      <OverviewPage
        activeTab={activeTab}
        filters={globalFilters}
        notify={notify}
        onTabChange={setActiveTab}
      />
    </>
  );
}
