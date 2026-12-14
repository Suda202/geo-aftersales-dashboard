"use client";

import { FactsPage } from "@/features/facts/components/FactsPage";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function FactsRoute() {
  const { notify } = useDashboard();

  return <FactsPage notify={notify} />;
}
