"use client";

import { useState } from "react";
import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsUpDown, Plus, Settings2 } from "lucide-react";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { ProjectEditorDialog } from "./ProjectEditorDialog";

/** 左上角项目切换：项目 = 产品线，切换后「品牌与项目」页、提示词页按该项目取数 */
export function ProjectSwitcher() {
  const { projects, currentProject, setCurrentProjectId } = useDashboard();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left transition-colors hover:bg-muted/50 data-[state=open]:bg-muted/50"
            type="button"
          >
            <span className="min-w-0">
              <span className="block text-[10px] text-muted-foreground">项目</span>
              <span className="block truncate text-xs font-semibold text-foreground">{currentProject.name}</span>
            </span>
            <ChevronsUpDown className="shrink-0 text-muted-foreground" size={14} />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            className="z-50 w-[220px] rounded-lg border border-border bg-popover p-1.5 text-xs text-popover-foreground shadow-lg"
            sideOffset={6}
          >
            <p className="m-0 px-2 py-1.5 text-[10px] text-muted-foreground">一个项目对应一条产品线</p>
            {projects.map((project) => (
              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 outline-none hover:bg-muted focus:bg-muted"
                key={project.id}
                onSelect={() => setCurrentProjectId(project.id)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">{project.name}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {project.markets.join("、")} · {project.platforms.length} 个平台
                    {project.dataReady ? "" : " · 未采集"}
                  </span>
                </span>
                {project.id === currentProject.id ? <Check className="shrink-0 text-primary" size={13} /> : null}
              </DropdownMenu.Item>
            ))}
            <div className="my-1 h-px bg-border/70" />
            <DropdownMenu.Item
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 font-medium text-foreground outline-none hover:bg-muted focus:bg-muted"
              onSelect={() => setCreating(true)}
            >
              <Plus size={13} />
              新建项目
            </DropdownMenu.Item>
            <DropdownMenu.Item asChild>
              <Link
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-muted-foreground no-underline outline-none hover:bg-muted hover:text-foreground focus:bg-muted"
                href="/settings#projects"
              >
                <Settings2 size={13} />
                项目设置
              </Link>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {creating ? (
        <ProjectEditorDialog onClose={() => setCreating(false)} onSaved={() => setCreating(false)} />
      ) : null}
    </>
  );
}

export { MarketChips } from "./ProjectEditorDialog";
