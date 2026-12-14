"use client";

import { HelpCircle, Search } from "lucide-react";
import { cn } from "@/lib/utils";

// 概览各 Tab 共用的小组件

export function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <HelpCircle
        className="cursor-help text-muted-foreground/60 transition-colors hover:text-muted-foreground"
        size={13}
      />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden w-max max-w-xs -translate-x-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] font-normal leading-4 text-popover-foreground shadow-lg group-hover:block">
        {text}
      </span>
    </span>
  );
}

export function SectionIntro({
  title,
  tooltip,
  description,
  right,
}: {
  title: string;
  tooltip?: string;
  description?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-1.5">
          <h2 className="m-0 text-[15px] font-semibold tracking-tight text-foreground">{title}</h2>
          {tooltip ? <InfoTooltip text={tooltip} /> : null}
        </div>
        {description ? <p className="m-0 mt-1 text-xs leading-5 text-muted-foreground">{description}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function SearchInput({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative block w-full sm:w-56">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={13} />
      <input
        className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-3 text-xs outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60"
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </label>
  );
}

/** 小号分段切换（域名 / 页面 / 关注列表） */
export function SegmentPills<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-border bg-card p-0.5">
      {options.map((opt) => (
        <button
          className={cn(
            "h-7 rounded px-3 text-xs font-medium transition-colors",
            value === opt.value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          key={opt.value}
          onClick={() => onChange(opt.value)}
          type="button"
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
