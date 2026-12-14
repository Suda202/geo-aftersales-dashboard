"use client";

import { AttributionPage } from "@/features/attribution/components/AttributionPage";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function AttributionRoute() {
  const { notify } = useDashboard();

  return <AttributionPage notify={notify} />;
}
