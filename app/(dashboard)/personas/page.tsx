"use client";

import { PersonasPage } from "@/features/personas/components/PersonasPage";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export default function PersonasRoute() {
  const { notify } = useDashboard();

  return <PersonasPage notify={notify} />;
}
