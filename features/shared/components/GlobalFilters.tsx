"use client";

import { Calendar, Check, ChevronDown, ChevronLeft, Download, PencilLine, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { zhCN } from "react-day-picker/locale";
import { Button } from "@/ui";
import {
  comparisonPresetOptions,
  defaultGlobalFilters,
  personaFilterOptions,
  platformFilterOptions,
  regionFilterOptions,
  resolveComparisonRange,
  resolveDateRange,
  tagFilterOptions,
  topicFilterOptions,
} from "@/features/shared/data/filter-options";
import { cn } from "@/lib/utils";
import type { ComparisonPreset, DateRangePreset, GlobalDateRange, GlobalFilterOption, GlobalFilterState } from "@/types/analytics";

const STUCK_OFFSET = 1;
const MONTH_NAV_START = new Date(2020, 0);
const MONTH_NAV_END = new Date(2030, 11);

type FilterKey = "date" | "comparison" | "platforms" | "topics" | "tags" | "regions" | "personas";

const datePresets: { preset: DateRangePreset; label: string }[] = [
  { preset: "last7Days", label: "近 7 天" },
  { preset: "last30Days", label: "近 30 天" },
  { preset: "last60Days", label: "近 60 天" },
  { preset: "last90Days", label: "近 90 天" },
  { preset: "last180Days", label: "近 180 天" },
  { preset: "last365Days", label: "近 365 天" },
];

/** 自定义范围面板左侧的快捷范围：以 anchorEnd 为最后一天往前数 */
const customQuickRanges: { label: string; days: number }[] = [
  { label: "近 2 天", days: 2 },
  { label: "近 7 天", days: 7 },
  { label: "近 14 天", days: 14 },
  { label: "近 4 周", days: 28 },
  { label: "近 3 个月", days: 90 },
];

type GlobalFiltersProps = {
  className?: string;
  value: GlobalFilterState;
  onChange: (value: GlobalFilterState) => void;
  onExport?: () => void;
};

function getSelectedLabel(options: GlobalFilterOption[], selected: string[], fallback: string) {
  if (selected.length === 0) return fallback;

  const first = options.find((option) => option.value === selected[0])?.label ?? selected[0];
  return selected.length === 1 ? first : `${first} +${selected.length - 1}`;
}

function parseDateValue(value?: string) {
  if (!value) return undefined;
  return new Date(`${value}T00:00:00`);
}

function formatDateValue(date?: Date) {
  if (!date) return "";
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateRange: GlobalDateRange) {
  if (dateRange.preset !== "custom") {
    const presetLabels: Record<string, string> = {
      last7Days: "近 7 天",
      last30Days: "近 30 天",
      last60Days: "近 60 天",
      last90Days: "近 90 天",
      last180Days: "近 180 天",
      last365Days: "近 365 天",
    };
    return presetLabels[dateRange.preset] ?? "选择日期";
  }

  if (!dateRange.startDate) return "选择日期";
  if (!dateRange.endDate) return `${dateRange.startDate} 起`;
  return formatRangeText(dateRange.startDate, dateRange.endDate);
}

function formatRangeText(start: string, end: string, withYear = false) {
  if (!start || !end) return "—";
  // 单日
  if (start === end) return start;
  // 同年省略年份，跨年保留；下拉选项里始终带年份，方便核对具体日期
  if (!withYear && start.slice(0, 4) === end.slice(0, 4)) return `${start.slice(5)} 至 ${end.slice(5)}`;
  return `${start} 至 ${end}`;
}

function isSameDateRange(left: GlobalDateRange, right: GlobalDateRange) {
  return left.preset === right.preset && left.startDate === right.startDate && left.endDate === right.endDate;
}

function getCalendarModifiers(dateRange: { startDate: string; endDate: string }) {
  const from = parseDateValue(dateRange.startDate);
  const to = parseDateValue(dateRange.endDate);

  return {
    range_end: to,
    range_middle: from && to && dateRange.startDate !== dateRange.endDate ? { after: from, before: to } : undefined,
    range_start: from,
    selected: from && !to ? from : undefined,
  };
}

function isDefaultFilters(value: GlobalFilterState) {
  return (
    value.dateRange.preset === defaultGlobalFilters.dateRange.preset &&
    value.comparison.preset === defaultGlobalFilters.comparison.preset &&
    value.platforms.length === 0 &&
    value.topics.length === 0 &&
    value.tags.length === 0 &&
    value.regions.length === 0 &&
    value.personas.length === 0
  );
}

function formatComparisonLabel(value: GlobalFilterState) {
  if (value.comparison.preset === "custom") {
    return value.comparison.startDate && value.comparison.endDate
      ? formatRangeText(value.comparison.startDate, value.comparison.endDate)
      : "自定义范围";
  }
  const preset = comparisonPresetOptions.find((opt) => opt.value === value.comparison.preset);
  return preset?.label ?? "上一周期";
}

function rangeEndingAt(endDate: string, days: number) {
  const end = parseDateValue(endDate) ?? new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  return { startDate: formatDateValue(start), endDate: formatDateValue(end) };
}

/** 自定义范围：只有进入这里才显示日历。左侧快捷范围，右侧日历（先点单日，再点另一天扩成范围） */
function CustomRangePanel({
  anchorEnd,
  hint,
  range,
  onBack,
  onChange,
}: {
  anchorEnd: string;
  hint?: string;
  range: { startDate: string; endDate: string };
  onBack: () => void;
  onChange: (range: { startDate: string; endDate: string }) => void;
}) {
  const [anchor, setAnchor] = useState<string | null>(null);

  function handleDayClick(date: Date) {
    const clicked = formatDateValue(date);
    if (anchor && anchor !== clicked) {
      const [startDate, endDate] = anchor < clicked ? [anchor, clicked] : [clicked, anchor];
      onChange({ startDate, endDate });
      setAnchor(null);
      return;
    }
    onChange({ startDate: clicked, endDate: clicked });
    setAnchor(anchor === clicked ? null : clicked);
  }

  return (
    <div>
      <button
        className="flex w-full items-center gap-1.5 border-b border-border/70 px-3 py-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        onClick={onBack}
        type="button"
      >
        <ChevronLeft size={14} />
        自定义范围
      </button>
      <div className="grid grid-cols-[120px_minmax(0,1fr)]">
        <div className="border-r border-border/70 p-1">
          {customQuickRanges.map((item) => {
            const quick = rangeEndingAt(anchorEnd, item.days);
            const active = quick.startDate === range.startDate && quick.endDate === range.endDate;
            return (
              <button
                className={cn(
                  "flex h-9 w-full items-center rounded-md px-3 text-left text-xs font-medium transition-colors",
                  active ? "bg-muted/60 text-foreground" : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
                key={item.label}
                onClick={() => {
                  onChange(quick);
                  setAnchor(null);
                }}
                type="button"
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="p-2">
          <DayPicker
            captionLayout="dropdown"
            className="rdp-range-calendar"
            defaultMonth={parseDateValue(range.endDate || range.startDate || anchorEnd) ?? new Date()}
            endMonth={MONTH_NAV_END}
            fixedWeeks
            formatters={{
              formatWeekdayName: (date) => ["日", "一", "二", "三", "四", "五", "六"][date.getDay()],
            }}
            locale={zhCN}
            modifiers={getCalendarModifiers(range)}
            modifiersClassNames={{
              range_end: "rdp-range_end",
              range_middle: "rdp-range_middle",
              range_start: "rdp-range_start",
              selected: "rdp-selected",
            }}
            navLayout="around"
            numberOfMonths={1}
            onDayClick={handleDayClick}
            showOutsideDays
            startMonth={MONTH_NAV_START}
          />
          <p className="m-0 mt-1 px-1 text-[10px] text-muted-foreground">
            {hint ?? "点击日期选中单日；再点另一天可扩展为日期范围"}
          </p>
        </div>
      </div>
    </div>
  );
}

/** 下拉里的单个选项：名称 + 对应日期 */
function RangeOption({
  active,
  icon,
  label,
  range,
  onClick,
}: {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  range?: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors",
        active ? "bg-muted/60" : "hover:bg-muted/40"
      )}
      onClick={onClick}
      type="button"
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon}
        <span className="min-w-0">
          <span className="block text-xs font-medium text-foreground">{label}</span>
          {range ? <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">{range}</span> : null}
        </span>
      </span>
      {active ? <Check className="shrink-0" size={13} /> : null}
    </button>
  );
}

function MultiFilterDropdown({
  emptyOption,
  options,
  selected,
  showMatchMode,
  footerAction,
  onChange,
}: {
  emptyOption?: GlobalFilterOption;
  options: GlobalFilterOption[];
  selected: string[];
  showMatchMode?: boolean;
  /** 下拉最底部的附加操作，如「管理用户画像」 */
  footerAction?: React.ReactNode;
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [matchMode, setMatchMode] = useState<"or" | "and">("or");

  const allAvailableOptions = useMemo(() => {
    return emptyOption ? [emptyOption, ...options] : options;
  }, [emptyOption, options]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allAvailableOptions;
    return allAvailableOptions.filter((opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q));
  }, [allAvailableOptions, query]);

  const isAllSelected = allAvailableOptions.length > 0 && allAvailableOptions.every((opt) => selected.includes(opt.value));

  function handleToggle(value: string) {
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  }

  function handleSelectAll() {
    if (isAllSelected) {
      onChange([]);
    } else {
      onChange(allAvailableOptions.map((opt) => opt.value));
    }
  }

  function handleSelectOnly(value: string) {
    onChange([value]);
  }

  function handleReset() {
    onChange([]);
  }

  return (
    <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-64 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-xl">
      {/* 搜索框 */}
      <div className="border-b border-border/70 p-2">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={13} />
          <input
            autoFocus
            className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2 text-xs outline-none focus:border-primary/60"
            placeholder="搜索..."
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {/* 全选 */}
      <div className="border-b border-border/50 px-1 py-1">
        <button
          className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          onClick={handleSelectAll}
          type="button"
        >
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "grid h-4 w-4 shrink-0 place-items-center rounded border",
                isAllSelected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-transparent"
              )}
            >
              <Check size={11} />
            </span>
            <span className="font-medium">全选</span>
          </span>
        </button>
      </div>

      {/* 选项列表 */}
      <div className="max-h-60 overflow-y-auto px-1 py-1">
        {filteredOptions.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">未找到匹配项</p>
        ) : (
          filteredOptions.map((option) => {
            const checked = selected.includes(option.value);
            return (
              <div
                className="group flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted/60"
                key={option.value}
              >
                <button
                  aria-checked={checked}
                  className="flex min-w-0 flex-1 items-center gap-2"
                  onClick={() => handleToggle(option.value)}
                  role="menuitemcheckbox"
                  type="button"
                >
                  <span
                    className={cn(
                      "grid h-4 w-4 shrink-0 place-items-center rounded border",
                      checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-transparent"
                    )}
                  >
                    <Check size={11} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left font-medium text-foreground">{option.label}</span>
                </button>
                <button
                  className="hidden rounded px-1.5 py-0.5 text-[10px] text-muted-foreground opacity-80 hover:bg-background hover:text-foreground hover:opacity-100 group-hover:inline-block"
                  onClick={() => handleSelectOnly(option.value)}
                  type="button"
                >
                  仅选
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* 底部匹配模式 + 重置 */}
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/20 px-3 py-2 text-[11px]">
        {showMatchMode ? (
          <div className="flex items-center gap-1">
            <span className="text-muted-foreground">匹配:</span>
            <div className="inline-flex rounded border border-border bg-background p-0.5">
              <button
                className={cn(
                  "rounded px-1.5 py-0.5 font-medium transition-colors",
                  matchMode === "or" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setMatchMode("or")}
                type="button"
              >
                任一
              </button>
              <button
                className={cn(
                  "rounded px-1.5 py-0.5 font-medium transition-colors",
                  matchMode === "and" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setMatchMode("and")}
                type="button"
              >
                全部
              </button>
            </div>
          </div>
        ) : (
          <span className="text-muted-foreground">已选 {selected.length} 项</span>
        )}
        <button
          className="text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
          onClick={handleReset}
          type="button"
        >
          重置筛选
        </button>
      </div>
      {footerAction ? <div className="border-t border-border/70 p-1">{footerAction}</div> : null}
    </div>
  );
}

export function GlobalFilters({ className, value, onChange, onExport }: GlobalFiltersProps) {
  const [openKey, setOpenKey] = useState<FilterKey | null>(null);
  const [isStuck, setIsStuck] = useState(false);
  // 两个日期下拉当前是列表还是「自定义范围」日历；关闭下拉时回到列表
  const [dateView, setDateView] = useState<"list" | "custom">("list");
  const [compareView, setCompareView] = useState<"list" | "custom">("list");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openKey !== "date") setDateView("list");
    if (openKey !== "comparison") setCompareView("list");
  }, [openKey]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpenKey(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  useEffect(() => {
    function updateStickyState() {
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      setIsStuck(top <= STUCK_OFFSET);
    }

    updateStickyState();
    window.addEventListener("scroll", updateStickyState, { passive: true });
    return () => window.removeEventListener("scroll", updateStickyState);
  }, []);

  const activeDateLabel = useMemo(() => formatDateLabel(value.dateRange), [value.dateRange]);

  function update(next: Partial<GlobalFilterState>) {
    onChange({ ...value, ...next });
  }

  function selectDatePreset(preset: DateRangePreset) {
    const range = resolveDateRange(preset);
    update({ dateRange: { preset, ...range } });
  }

  // 对比时段的快捷范围以「当前时段开始前一天」为终点，避免和当前时段重叠
  const compareAnchorEnd = useMemo(() => {
    const start = parseDateValue(value.dateRange.startDate);
    if (!start) return defaultGlobalFilters.dateRange.endDate;
    start.setDate(start.getDate() - 1);
    return formatDateValue(start);
  }, [value.dateRange.startDate]);

  function renderMultiDropdown(
    key: "platforms" | "topics" | "tags" | "regions" | "personas",
    options: GlobalFilterOption[],
    footerAction?: React.ReactNode
  ) {
    return (
      <MultiFilterDropdown
        footerAction={footerAction}
        options={options}
        selected={value[key]}
        showMatchMode={key === "tags"}
        onChange={(next) => {
          update({ [key]: next });
        }}
      />
    );
  }

  function selectComparisonPreset(preset: ComparisonPreset) {
    update({ comparison: { preset, startDate: "", endDate: "" } });
  }


  return (
    <div
      className={cn(
        "sticky top-0 z-30 flex flex-col gap-3 border border-border/70 bg-card px-4 py-3 shadow-none transition-[border-radius,box-shadow] duration-200 lg:flex-row lg:items-center lg:justify-between",
        isStuck ? "rounded-md shadow-sm" : "rounded-lg",
        className
      )}
      ref={rootRef}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-2.5 text-xs font-semibold text-foreground">
          <SlidersHorizontal size={13} />
          全局筛选
        </span>

        {/* 时间组：日期 vs. 对比时段，和后面的属性筛选用竖线隔开 */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Button
              aria-expanded={openKey === "date"}
              className="h-8 gap-1.5 rounded-md px-3 text-xs"
              onClick={() => setOpenKey(openKey === "date" ? null : "date")}
              type="button"
              variant="secondary"
            >
              <Calendar size={13} />
              {activeDateLabel}
              <ChevronDown size={12} />
            </Button>
            {openKey === "date" ? (
              <div
                className={cn(
                  "absolute left-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-md border border-border/80 bg-popover shadow-xl shadow-slate-950/10",
                  dateView === "custom" ? "w-[440px]" : "w-[260px]"
                )}
              >
                {dateView === "custom" ? (
                  <CustomRangePanel
                    anchorEnd={defaultGlobalFilters.dateRange.endDate}
                    onBack={() => setDateView("list")}
                    onChange={(range) => update({ dateRange: { preset: "custom", ...range } })}
                    range={value.dateRange.preset === "custom" ? value.dateRange : { startDate: "", endDate: "" }}
                  />
                ) : (
                  <>
                    <div className="p-1">
                      {datePresets.map((item) => {
                        const range = resolveDateRange(item.preset);
                        return (
                          <RangeOption
                            active={value.dateRange.preset === item.preset}
                            key={item.preset}
                            label={item.label}
                            onClick={() => {
                              selectDatePreset(item.preset);
                              setOpenKey(null);
                            }}
                            range={formatRangeText(range.startDate, range.endDate, true)}
                          />
                        );
                      })}
                    </div>
                    <div className="border-t border-border/60 p-1">
                      <RangeOption
                        active={value.dateRange.preset === "custom"}
                        icon={<Calendar className="shrink-0 text-muted-foreground" size={13} />}
                        label="自定义范围"
                        onClick={() => setDateView("custom")}
                        range={
                          value.dateRange.preset === "custom"
                            ? formatRangeText(value.dateRange.startDate, value.dateRange.endDate, true)
                            : undefined
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {/* 对比时段：每个选项下方直接写出推算出的日期 */}
          <span className="text-xs text-muted-foreground">vs.</span>
          <div className="relative">
            <Button
              aria-expanded={openKey === "comparison"}
              className="h-8 gap-1.5 rounded-md px-3 text-xs"
              onClick={() => setOpenKey(openKey === "comparison" ? null : "comparison")}
              type="button"
              variant="secondary"
            >
              {formatComparisonLabel(value)}
              <ChevronDown size={12} />
            </Button>
            {openKey === "comparison" ? (
              <div
                className={cn(
                  "absolute left-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-md border border-border/80 bg-popover shadow-xl shadow-slate-950/10",
                  compareView === "custom" ? "w-[440px]" : "w-[280px]"
                )}
              >
                {compareView === "custom" ? (
                  <CustomRangePanel
                    anchorEnd={compareAnchorEnd}
                    hint="快捷范围以当前时段开始前一天为终点"
                    onBack={() => setCompareView("list")}
                    onChange={(range) => update({ comparison: { preset: "custom", ...range } })}
                    range={value.comparison.preset === "custom" ? value.comparison : { startDate: "", endDate: "" }}
                  />
                ) : (
                  <>
                    <div className="p-1">
                      {comparisonPresetOptions
                        .filter((opt) => opt.value !== "custom")
                        .map((opt) => {
                          const range = resolveComparisonRange(value.dateRange, { preset: opt.value, startDate: "", endDate: "" });
                          return (
                            <RangeOption
                              active={value.comparison.preset === opt.value}
                              key={opt.value}
                              label={opt.label}
                              onClick={() => {
                                selectComparisonPreset(opt.value);
                                setOpenKey(null);
                              }}
                              range={formatRangeText(range.startDate, range.endDate, true)}
                            />
                          );
                        })}
                    </div>
                    <div className="border-t border-border/60 p-1">
                      <RangeOption
                        active={value.comparison.preset === "custom"}
                        icon={<Calendar className="shrink-0 text-muted-foreground" size={13} />}
                        label="自定义范围"
                        onClick={() => setCompareView("custom")}
                        range={
                          value.comparison.preset === "custom" && value.comparison.startDate
                            ? formatRangeText(value.comparison.startDate, value.comparison.endDate, true)
                            : undefined
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>

        <span aria-hidden className="mx-1 h-5 w-px bg-border" />

        {/* 平台筛选 */}
        <FilterButton
          active={openKey === "platforms"}
          count={value.platforms.length}
          label={getSelectedLabel(platformFilterOptions, value.platforms, "全部平台")}
          onClick={() => setOpenKey(openKey === "platforms" ? null : "platforms")}
        >
          {openKey === "platforms" ? renderMultiDropdown("platforms", platformFilterOptions) : null}
        </FilterButton>

        {/* 监测主题筛选 */}
        <FilterButton
          active={openKey === "topics"}
          count={value.topics.length}
          label={getSelectedLabel(topicFilterOptions, value.topics, "全部主题")}
          onClick={() => setOpenKey(openKey === "topics" ? null : "topics")}
        >
          {openKey === "topics" ? renderMultiDropdown("topics", topicFilterOptions) : null}
        </FilterButton>

        {/* Tags 筛选（含诊断意图） */}
        <FilterButton
          active={openKey === "tags"}
          count={value.tags.length}
          label={getSelectedLabel(tagFilterOptions, value.tags, "全部标签")}
          onClick={() => setOpenKey(openKey === "tags" ? null : "tags")}
        >
          {openKey === "tags" ? renderMultiDropdown("tags", tagFilterOptions) : null}
        </FilterButton>

        {/* 地区筛选 */}
        <FilterButton
          active={openKey === "regions"}
          count={value.regions.length}
          label={getSelectedLabel(regionFilterOptions, value.regions, "全部地区")}
          onClick={() => setOpenKey(openKey === "regions" ? null : "regions")}
        >
          {openKey === "regions" ? renderMultiDropdown("regions", regionFilterOptions) : null}
        </FilterButton>

        {/* 用户画像筛选 */}
        <FilterButton
          active={openKey === "personas"}
          count={value.personas.length}
          label={getSelectedLabel(personaFilterOptions, value.personas, "全部画像")}
          onClick={() => setOpenKey(openKey === "personas" ? null : "personas")}
        >
          {openKey === "personas"
            ? renderMultiDropdown(
                "personas",
                personaFilterOptions,
                <Link
                  className="flex h-8 w-full items-center gap-2 rounded px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
                  href="/personas"
                  onClick={() => setOpenKey(null)}
                >
                  <PencilLine size={13} />
                  管理用户画像
                </Link>
              )
            : null}
        </FilterButton>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        <Button
          className="h-8 gap-1.5 rounded-md px-3 text-xs"
          disabled={isDefaultFilters(value)}
          onClick={() => onChange(defaultGlobalFilters)}
          type="button"
          variant="ghost"
        >
          <RotateCcw size={12} />
          重置
        </Button>
        {onExport ? (
          <Button className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={onExport} type="button" variant="secondary">
            <Download size={12} />
            导出
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function FilterButton({
  active,
  children,
  count,
  label,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  count: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <div className="relative">
      <Button
        aria-expanded={active}
        className={cn("h-8 gap-1.5 rounded-md px-3 text-xs", count > 0 ? "border-primary/30 text-foreground" : "")}
        onClick={onClick}
        type="button"
        variant="secondary"
      >
        <span className="max-w-36 truncate">{label}</span>
        {count > 0 ? (
          <span className="grid h-4 min-w-4 place-items-center rounded bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
            {count}
          </span>
        ) : null}
        <ChevronDown size={12} />
      </Button>
      {children}
    </div>
  );
}
