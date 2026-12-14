"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  Brain,
  ChartColumn,
  ClipboardCheck,
  Globe2,
  ListChecks,
  MousePointerClick,
  Settings,
  Tags,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { NavGroupId, NavId, NavItem } from "@/types";
import { navItems } from "@/features/shared/data/nav.data";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { IdentitySwitcher } from "./IdentitySwitcher";
import { ProjectSwitcher } from "./ProjectSwitcher";

type AppShellProps = {
  children: React.ReactNode;
};

const navIcons: Record<NavId, LucideIcon> = {
  assistant: Bot,
  overview: ChartColumn,
  global: Globe2,
  prompts: Brain,
  attribution: MousePointerClick,
  knowledge: BookOpen,
  brands: Tags,
  personas: Users,
  facts: ListChecks,
  settings: Settings,
};

const navGroupLabels: Record<NavGroupId, string> = {
  assistant: "",
  general: "主菜单",
  setting: "系统设置",
};

function NavigationSection({
  currentPath,
  items,
  label,
}: {
  currentPath: string;
  items: NavItem[];
  label: string;
}) {
  return (
    <div className="grid gap-2">
      {label ? <p className="hidden px-3 text-xs font-medium text-muted-foreground/80 md:block">{label}</p> : null}
      <nav className="grid gap-1">
        {items.map((item) => {
          const Icon = navIcons[item.id];
          const isActive = item.href === currentPath;

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              aria-label={item.label}
              title={item.label}
              className={cn(
                "flex min-h-10 w-full items-center justify-center gap-3 rounded-md px-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-75 md:justify-start md:px-3",
                isActive
                  ? "bg-primary/10 font-medium text-primary"
                  : "bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
              href={item.href}
              key={item.id}
            >
              <span
                className={cn(
                  "shrink-0 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              </span>
              <span className="hidden text-sm md:inline">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();

  const { permissions } = useDashboard();
  const shown = navItems.filter((item) => item.id !== "global" || permissions.viewGlobal);
  const groupedItems = {
    assistant: shown.filter((item) => item.group === "assistant"),
    general: shown.filter((item) => item.group === "general"),
    setting: shown.filter((item) => item.group === "setting"),
  };

  return (
    <div className="grid min-h-screen grid-cols-[52px_minmax(0,1fr)] bg-card md:grid-cols-[208px_minmax(0,1fr)] text-foreground">
      <aside
        className="sticky top-0 z-40 flex h-dvh flex-col gap-4 overflow-y-auto border-r border-[hsl(var(--workspace-line))] bg-card px-1.5 py-4 md:gap-6 md:px-4 md:py-5"
        aria-label="主导航"
      >
        <div className="grid gap-3">
          <div className="flex min-h-[32px] items-center justify-center gap-3 md:justify-start">
            <div
              className="grid h-8 w-8 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
              aria-hidden="true"
            >
              G
            </div>
            <div>
              <strong className="hidden text-sm font-semibold tracking-tight md:block">海外GEO</strong>
            </div>
          </div>
          <ProjectSwitcher />
        </div>

        <div className="grid gap-6">
          <NavigationSection
            currentPath={pathname}
            items={groupedItems.assistant}
            label={navGroupLabels.assistant}
          />
          <NavigationSection
            currentPath={pathname}
            items={groupedItems.general}
            label={navGroupLabels.general}
          />
          <div className="mx-3 h-px bg-border/60" />
          <NavigationSection
            currentPath={pathname}
            items={groupedItems.setting}
            label={navGroupLabels.setting}
          />
        </div>
        <div className="mt-auto">
          <IdentitySwitcher />
        </div>
      </aside>

      <main className="dashboard-workspace min-w-0">
        <section className="dashboard-content" tabIndex={-1}>
          {children}
        </section>
      </main>
    </div>
  );
}
