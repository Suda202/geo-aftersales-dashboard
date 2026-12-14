"use client";

import { PromptsPage } from "@/features/prompts/components";
import { marketCode } from "@/features/shared/data/projects";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function PromptsRoute() {
  const { globalFilters, setGlobalFilters, notify, identity, visibleCountries, currentProject, visibleProjects } = useDashboard();

  // 全局筛选条由 PromptsPage 渲染：设计器整页视图下要隐藏它
  if (!visibleProjects.length) return <p className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">当前市场范围没有项目。</p>;
  const markets = currentProject.markets.filter((country) => visibleCountries.includes(country)).map((country) => marketCode[country]);
  const selected = globalFilters.regions.filter((region) => markets.includes(region));
  const filters = { ...globalFilters, regions: selected.length ? selected : markets };
  return <PromptsPage key={identity.id} filters={filters} notify={notify} onFiltersChange={setGlobalFilters} />;
}
