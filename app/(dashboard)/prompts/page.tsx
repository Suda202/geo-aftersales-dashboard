"use client";

import { PromptsPage } from "@/features/prompts/components";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function PromptsRoute() {
  const { globalFilters, setGlobalFilters, notify } = useDashboard();

  // 全局筛选条由 PromptsPage 渲染：设计器整页视图下要隐藏它
  return <PromptsPage filters={globalFilters} notify={notify} onFiltersChange={setGlobalFilters} />;
}
