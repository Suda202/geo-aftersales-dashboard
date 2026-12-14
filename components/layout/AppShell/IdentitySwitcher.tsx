"use client";

import { identities } from "@/features/shared/data/org";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

export function IdentitySwitcher() {
  const { identity, setIdentityId } = useDashboard();

  return (
    <label className="grid gap-1 rounded-md border border-border bg-card p-1.5 md:px-2.5">
      <span className="hidden text-[10px] text-muted-foreground md:block">当前身份 · 演示</span>
      <select
        aria-label="切换身份"
        title={identity.title}
        className="min-w-0 rounded bg-card py-1 text-xs font-semibold text-foreground focus-visible:outline-primary"
        value={identity.id}
        onChange={(event) => setIdentityId(event.target.value)}
      >
        {(["总部", "区域", "国家"] as const).map((level) => (
          <optgroup key={level} label={level}>
            {identities.filter((item) => item.level === level).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
