"use client";

import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/ui";
import { cn } from "@/lib/utils";
import { ChatsExplorer } from "./ChatsExplorer";
import { personas } from "@/features/shared/data/personas";
import { marketOptions } from "@/features/shared/data/projects";
import { GlobalFilters } from "@/features/shared/components";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import type { GlobalFilterState } from "@/types/analytics";

type PageProps = {
  /** 全局筛选（与概览共用） */
  filters?: GlobalFilterState;
  onFiltersChange?: (filters: GlobalFilterState) => void;
  notify?: (message: string) => void;
};

type PromptStatus = "启用" | "停用";
/** 分析类型，对齐 Profound analysis_types（visibility / sentiment / accuracy） */
type AnalysisType = "可见度" | "情感" | "准确性";

/** 字段对齐 Profound 的 Prompt 对象；中文译文、提示词类型是我们加的 */
type PromptItem = {
  id: string;
  projectId: string;
  /** 采集数据里的题号；手动新建的提示词没有 */
  qid?: number;
  status: PromptStatus;
  topics: string[];
  text: string;
  translation: string;
  promptType: string;
  types: AnalysisType[];
  sentimentTarget?: string;
  tags: string[];
  regions: string[];
  language: string;
  platforms: string[];
  personas: string[];
  updated: string;
  created: string;
};

type MultiSelectOption = {
  label: string;
  value: string;
};

type MultiSelectGroupContextValue = {
  openId: string | null;
  setOpenId: (id: string | null) => void;
};

const MultiSelectGroupContext = createContext<MultiSelectGroupContextValue | null>(null);

function MultiSelectGroupProvider({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return <MultiSelectGroupContext.Provider value={{ openId, setOpenId }}>{children}</MultiSelectGroupContext.Provider>;
}

type PromptFilters = {
  promptTypes: string[];
  types: string[];
  topics: string[];
  tags: string[];
  platforms: string[];
};

type EditableField = "status" | "text" | "promptType" | "types" | "topics" | "tags" | "regions" | "platforms" | "personas";

type EditingCell = {
  rowId: string;
  field: EditableField;
} | null;

const asOptions = (values: string[]): MultiSelectOption[] => values.map((value) => ({ label: value, value }));

const analysisTypeOptions = asOptions(["可见度", "情感", "准确性"]);

/** 提示词类型七类（售后口径，2026-10-22 起「意图」改叫提示词类型） */
const promptTypeOptions = asOptions(["发现", "竞品", "评价", "验证", "准确性", "品类认知", "信息"]);

/** 分析类型由提示词类型推出：发现→可见度+情感，竞品/评价→情感，验证/准确性→准确性，信息→可见度，品类认知→不进分析 */
const analysisByPromptType: Record<string, AnalysisType[]> = {
  发现: ["可见度", "情感"],
  竞品: ["情感"],
  评价: ["情感"],
  验证: ["准确性"],
  准确性: ["准确性"],
  信息: ["可见度"],
  品类认知: [],
};

const topicOptions = asOptions(["台式净饮机", "小户型净饮机"]);

const tagOptions = asOptions(["非品牌词", "品牌词"]);

const regionOptions = asOptions(marketOptions);

/** 语言 = 语言代码 + 国家，对齐 Profound（如 en-SG） */
const languageOptions = [
  { label: "英语（新加坡）en-SG", value: "en-SG" },
  { label: "英语（马来西亚）en-MY", value: "en-MY" },
  { label: "英语 en", value: "en" },
  { label: "中文 zh", value: "zh" },
  { label: "马来语 ms", value: "ms" },
  { label: "泰语 th", value: "th" },
];

const platformOptions = asOptions(["ChatGPT", "AIO", "AI Mode", "Gemini", "Perplexity"]);

const personaOptions = asOptions(personas.map((persona) => persona.name));

const todayLabel = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

/** bewinch-questions.json 的问题清单 → 设计器行。售后首期 2026-09-14 采集：两个市场 × 四个平台，英语，无画像 */
type QuestionRow = { qid: number; en: string; zh: string; topic: string; intent: string; tag: string };

function toPromptItem(row: QuestionRow): PromptItem {
  return {
    id: `q-${row.qid}`,
    projectId: "countertop",
    qid: row.qid,
    status: "启用",
    topics: [row.topic],
    text: row.en,
    translation: row.zh,
    promptType: row.intent,
    types: analysisByPromptType[row.intent] ?? ["可见度"],
    tags: row.tag ? [row.tag] : [],
    regions: ["新加坡", "马来西亚"],
    language: "en",
    platforms: ["ChatGPT", "AIO", "Gemini", "Perplexity"],
    personas: [],
    updated: "2026/09/14",
    created: "2026/09/14",
  };
}

function ToolbarButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Button className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={onClick} size="sm" type="button" variant="secondary">
      {children}
    </Button>
  );
}

function SelectionCheckbox({
  checked,
  indeterminate = false,
  onChange,
  className,
  ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      aria-label={ariaLabel ?? (checked ? "取消选择" : "选择")}
      className={cn(
        "grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors",
        checked || indeterminate
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card hover:border-muted-foreground/50",
        className
      )}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
      type="button"
    >
      {checked ? <Check size={11} /> : indeterminate ? <span className="block h-[2px] w-2 rounded-full bg-background" /> : null}
    </button>
  );
}

function BulkActionBar({
  count,
  onClearSelection,
  onBulkDelete,
  onBulkStatusChange,
}: {
  count: number;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  onBulkStatusChange: (status: PromptStatus) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-muted/30 px-4 py-2">
      <span className="text-xs font-medium text-foreground">已选择 {count} 项</span>
      <div className="h-4 w-px bg-border" />
      <Button
        className="h-7 gap-1.5 rounded-md px-2.5 text-[11px]"
        onClick={() => onBulkStatusChange("启用")}
        size="sm"
        type="button"
        variant="secondary"
      >
        批量启用
      </Button>
      <Button
        className="h-7 gap-1.5 rounded-md px-2.5 text-[11px]"
        onClick={() => onBulkStatusChange("停用")}
        size="sm"
        type="button"
        variant="secondary"
      >
        批量停用
      </Button>
      <Button
        className="h-7 gap-1.5 rounded-md px-2.5 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={onBulkDelete}
        size="sm"
        type="button"
        variant="secondary"
      >
        <Trash2 size={12} />
        批量删除
      </Button>
      <div className="flex-1" />
      <button
        aria-label="清除选择"
        className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={onClearSelection}
        type="button"
      >
        <X size={14} />
      </button>
    </div>
  );
}

function MultiSelect({
  label,
  options,
  values,
  onChange,
  compact = false,
  variant = "tag",
}: {
  label: string;
  options: MultiSelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  compact?: boolean;
  variant?: "tag" | "field";
}) {
  const multiSelectId = useId();
  const group = useContext(MultiSelectGroupContext);
  const [localOpen, setLocalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const open = group ? group.openId === multiSelectId : localOpen;
  const firstSelected = values[0];
  const selectedLabels = values.length > 0 ? values.join(", ") : label;

  function setOpen(nextOpen: boolean) {
    if (group) {
      group.setOpenId(nextOpen ? multiSelectId : null);
      return;
    }

    setLocalOpen(nextOpen);
  }

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function toggleValue(value: string) {
    if (values.includes(value)) {
      onChange(values.filter((item) => item !== value));
    } else {
      onChange([...values, value]);
    }
  }

  return (
    <div className={cn("relative", variant === "tag" ? "inline-flex" : "w-full")} ref={containerRef}>
      <button
        className={cn(
          "flex items-center text-left text-xs text-foreground outline-none transition-colors",
          variant === "field"
            ? "w-full justify-between gap-2 rounded-md border border-border bg-card hover:bg-muted/40"
            : "w-auto max-w-[260px] justify-start gap-1 rounded-md border border-border bg-muted/20 hover:border-muted-foreground/30 hover:bg-muted/50",
          compact ? "min-h-8 px-2" : "min-h-8 px-2.5",
          open && "border-muted-foreground/40 bg-muted/50"
        )}
        onClick={() => setOpen(!open)}
        type="button"
      >
        {variant === "tag" ? (
          <>
            <span className="shrink-0 text-muted-foreground">{label}</span>
            {firstSelected ? (
              <span className="max-w-[104px] truncate rounded bg-card px-1.5 py-0.5 font-medium text-foreground shadow-sm">
                {firstSelected}
              </span>
            ) : null}
            {values.length > 1 ? <span className="shrink-0 text-[11px] text-muted-foreground">+{values.length - 1}</span> : null}
            {values.length > 0 ? (
              <span
                className="grid h-4 w-4 shrink-0 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange([]);
                }}
                title={`清除${label}`}
              >
                <X size={10} />
              </span>
            ) : (
              <ChevronDown size={11} className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
            )}
          </>
        ) : (
          <>
            <span className={cn("truncate", values.length === 0 && "text-muted-foreground")}>{selectedLabels}</span>
            <ChevronDown size={12} className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
          </>
        )}
      </button>
      {open ? (
        <div className="absolute left-0 top-[calc(100%+4px)] z-50 w-56 rounded-md border border-border bg-popover p-1 shadow-lg">
          {options.map((option) => {
            const checked = values.includes(option.value);
            return (
              <button
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
                key={option.value}
                onClick={() => toggleValue(option.value)}
                type="button"
              >
                <span
                  className={cn(
                    "grid h-4 w-4 place-items-center rounded border",
                    checked ? "border-foreground bg-foreground text-background" : "border-border bg-card"
                  )}
                >
                  {checked ? <Check size={11} /> : null}
                </span>
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function AnalysisTypeBadges({ types }: { types: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {types.map((type) => (
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
            type === "可见度" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-foreground"
          )}
          key={type}
        >
          {type}
        </span>
      ))}
    </span>
  );
}

function ReadonlyCell({
  children,
  className,
  onDoubleClick,
}: {
  children: React.ReactNode;
  className?: string;
  onDoubleClick: () => void;
}) {
  return (
    <button
      className={cn(
        "min-h-8 w-full rounded-md px-2 py-1.5 text-left text-xs outline-none hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring",
        className
      )}
      onDoubleClick={onDoubleClick}
      type="button"
    >
      {children}
    </button>
  );
}

function ValuePreview({ values, placeholder }: { values: string[]; placeholder: string }) {
  return (
    <span className={cn("block truncate", values.length === 0 && "text-muted-foreground")}>
      {values.length > 0 ? values.join(", ") : placeholder}
    </span>
  );
}

/** 左侧主题列表：点主题即按主题筛选（对齐 Profound Prompt Designer 的 All Topics 列表） */
function DesignerTopicList({
  items,
  activeTopic,
  onTopicChange,
}: {
  /** 不受主题筛选影响的当前状态下全部提示词，用来计数 */
  items: PromptItem[];
  activeTopic: string | null;
  onTopicChange: (topic: string | null) => void;
}) {
  const topicCounts = topicOptions.map((topic) => ({
    ...topic,
    count: items.filter((item) => item.topics.includes(topic.value)).length,
  }));
  const rowClass = (active: boolean) =>
    cn(
      "flex items-center justify-between rounded-md px-2 py-2 text-left",
      active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/70"
    );

  return (
    <aside className="border-r border-border/60 bg-muted/10">
      <div className="border-b border-border/60 px-3 py-3 text-xs text-muted-foreground">主题（{topicCounts.length}）</div>
      <div className="grid gap-1 p-2 text-xs">
        <button className={rowClass(activeTopic === null)} onClick={() => onTopicChange(null)} type="button">
          <span>全部主题</span>
          <span>{items.length}</span>
        </button>
        {topicCounts.map((topic) => (
          <button className={rowClass(activeTopic === topic.value)} key={topic.value} onClick={() => onTopicChange(topic.value)} type="button">
            <span className="truncate">{topic.label}</span>
            <span>{topic.count}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

const DESIGNER_COLS =
  "grid-cols-[32px_64px_minmax(260px,1fr)_84px_118px_104px_84px_112px_150px_96px_80px_92px]";

function EditablePromptTable({
  items,
  activeId,
  onSelect,
  onUpdate,
  onDelete,
  selectedIds,
  onSelectionChange,
  onOpenDetail,
}: {
  items: PromptItem[];
  activeId: string;
  onSelect: (prompt: PromptItem) => void;
  onUpdate: (id: string, patch: Partial<PromptItem>) => void;
  onDelete: (id: string) => void;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  onOpenDetail: (prompt: PromptItem) => void;
}) {
  const [editingCell, setEditingCell] = useState<EditingCell>(null);

  const allIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);
  const allSelected = allIds.size > 0 && [...allIds].every((id) => selectedIds.has(id));
  const someSelected = !allSelected && [...allIds].some((id) => selectedIds.has(id));

  function isEditing(rowId: string, field: EditableField) {
    return editingCell?.rowId === rowId && editingCell.field === field;
  }

  function toggleAll() {
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(allIds));
    }
  }

  function toggleSingle(id: string) {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onSelectionChange(next);
  }

  /** 多选格：双击进入编辑 */
  function multiCell(item: PromptItem, field: "types" | "topics" | "tags" | "regions" | "platforms" | "personas", label: string, options: MultiSelectOption[], placeholder: string) {
    const values = item[field] as string[];
    if (isEditing(item.id, field)) {
      return (
        <MultiSelect
          compact
          label={label}
          options={options}
          values={values}
          onChange={(next) => onUpdate(item.id, { [field]: next, updated: todayLabel } as Partial<PromptItem>)}
        />
      );
    }
    return (
      <ReadonlyCell onDoubleClick={() => setEditingCell({ rowId: item.id, field })}>
        {field === "types" ? (
          values.length > 0 ? <AnalysisTypeBadges types={values} /> : <span className="text-muted-foreground">不进分析</span>
        ) : (
          <ValuePreview values={values} placeholder={placeholder} />
        )}
      </ReadonlyCell>
    );
  }

  return (
    <div className="scrollbar-none overflow-x-auto">
      <div className="min-w-[1260px]">
        <div className={cn("grid items-center border-b border-border/60 bg-muted/20 px-4 py-3 text-[11px] font-medium text-muted-foreground", DESIGNER_COLS)}>
          <span className="flex items-center">
            <SelectionCheckbox
              checked={allSelected}
              indeterminate={someSelected}
              onChange={toggleAll}
              ariaLabel="全选"
            />
          </span>
          <span>状态</span>
          <span>提示词（{items.length}）</span>
          <span>提示词类型</span>
          <span>分析类型</span>
          <span>主题</span>
          <span>标签</span>
          <span>地区</span>
          <span>平台</span>
          <span>用户画像</span>
          <span>已更新</span>
          <span className="sticky right-0 -mr-4 bg-muted/20 pr-4" />
        </div>
        {items.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-muted-foreground">没有匹配的提示词</div>
        ) : null}
        {items.map((item) => {
          return (
            <div
              className={cn(
                "grid items-center border-b border-border/50 px-4 py-3 text-xs transition-colors hover:bg-muted/20",
                DESIGNER_COLS,
                selectedIds.has(item.id) && "bg-primary/[0.03]",
                activeId === item.id && "bg-muted/30"
              )}
              key={item.id}
              onFocusCapture={() => onSelect(item)}
            >
              <span className="flex items-center">
                <SelectionCheckbox
                  checked={selectedIds.has(item.id)}
                  onChange={() => toggleSingle(item.id)}
                  ariaLabel={`选择提示词 ${item.text}`}
                />
              </span>
              <select
                className={cn(
                  "h-8 rounded-md border border-border bg-card px-2 text-xs outline-none focus:border-primary/60",
                  !isEditing(item.id, "status") && "hidden"
                )}
                value={item.status}
                onBlur={() => setEditingCell(null)}
                onChange={(event) => onUpdate(item.id, { status: event.target.value as PromptStatus, updated: todayLabel })}
              >
                <option value="启用">启用</option>
                <option value="停用">停用</option>
              </select>
              {!isEditing(item.id, "status") ? (
                <ReadonlyCell onDoubleClick={() => setEditingCell({ rowId: item.id, field: "status" })}>
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
                      item.status === "启用" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.status}
                  </span>
                </ReadonlyCell>
              ) : null}

              {isEditing(item.id, "text") ? (
                <textarea
                  autoFocus
                  className="min-h-8 resize-y rounded-md border border-border bg-card px-2 py-1.5 text-xs leading-5 outline-none focus:border-primary/60"
                  value={item.text}
                  onBlur={() => setEditingCell(null)}
                  onChange={(event) => onUpdate(item.id, { text: event.target.value, updated: todayLabel })}
                />
              ) : (
                <ReadonlyCell className="leading-5 text-foreground" onDoubleClick={() => setEditingCell({ rowId: item.id, field: "text" })}>
                  <span className="line-clamp-2">{item.text || <span className="text-muted-foreground">双击填写提示词</span>}</span>
                  {item.translation ? <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.translation}</span> : null}
                </ReadonlyCell>
              )}

              {isEditing(item.id, "promptType") ? (
                <select
                  autoFocus
                  className="h-8 rounded-md border border-border bg-card px-2 text-xs outline-none focus:border-primary/60"
                  value={item.promptType}
                  onBlur={() => setEditingCell(null)}
                  onChange={(event) =>
                    onUpdate(item.id, {
                      promptType: event.target.value,
                      types: analysisByPromptType[event.target.value] ?? item.types,
                      updated: todayLabel,
                    })
                  }
                >
                  {promptTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <ReadonlyCell onDoubleClick={() => setEditingCell({ rowId: item.id, field: "promptType" })}>
                  <span className="font-medium text-foreground">{item.promptType || "—"}</span>
                </ReadonlyCell>
              )}
              {multiCell(item, "types", "分析类型", analysisTypeOptions, "选择分析类型")}
              {multiCell(item, "topics", "主题", topicOptions, "选择主题")}
              {multiCell(item, "tags", "标签", tagOptions, "选择标签")}
              {multiCell(item, "regions", "地区", regionOptions, "选择地区")}
              {multiCell(item, "platforms", "平台", platformOptions, "选择平台")}
              {multiCell(item, "personas", "用户画像", personaOptions, "无画像")}
              <span className="truncate text-muted-foreground">{item.updated}</span>
              <span className="sticky right-0 -mr-4 flex items-center justify-end gap-1 bg-card py-1 pr-4 shadow-[-8px_0_8px_-8px_rgba(0,0,0,0.08)]">
                <button
                  className="h-7 rounded-md border border-border px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                  onClick={() => onOpenDetail(item)}
                  type="button"
                >
                  设置
                </button>
                <button
                  aria-label="删除提示词"
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/5 hover:text-destructive"
                  onClick={() => onDelete(item.id)}
                  type="button"
                >
                  <Trash2 size={13} />
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GeneratePromptModal({
  projectId,
  markets,
  onClose,
  onGenerate,
}: {
  projectId: string;
  markets: string[];
  onClose: () => void;
  onGenerate: (items: PromptItem[]) => void;
}) {
  const [topics, setTopics] = useState<string[]>([topicOptions[0].value]);
  const [count, setCount] = useState(5);
  const [types, setTypes] = useState<AnalysisType[]>(["可见度", "情感"]);
  const [sentimentTarget, setSentimentTarget] = useState("");
  const [regions, setRegions] = useState<string[]>(markets);
  const [platforms, setPlatforms] = useState<string[]>(["ChatGPT", "AIO", "Gemini", "Perplexity"]);
  const [instructions, setInstructions] = useState("");

  // 原型里不调用模型，生成的是待填写的占位行，字段按所选配置预填
  function generateRows() {
    const safeCount = Math.max(1, Math.min(count, 50));
    const selectedTopics = topics.length > 0 ? topics : [topicOptions[0].value];
    const rows = selectedTopics.flatMap((topic, topicIndex) =>
      Array.from({ length: safeCount }).map((_, index) => ({
        id: `generated-${Date.now()}-${topicIndex}-${index}`,
        projectId,
        status: "启用" as PromptStatus,
        topics: [topic],
        text: "",
        translation: `待生成：${topic} 第 ${index + 1} 条${instructions.trim() ? `（${instructions.trim()}）` : ""}`,
        promptType: "发现",
        types,
        ...(types.includes("情感") && sentimentTarget.trim() ? { sentimentTarget: sentimentTarget.trim() } : {}),
        tags: [],
        regions: regions.length > 0 ? regions : markets,
        language: "en",
        platforms: platforms.length > 0 ? platforms : ["ChatGPT"],
        personas: [],
        updated: todayLabel,
        created: todayLabel,
      }))
    );

    onGenerate(rows);
  }

  return (
    <MultiSelectGroupProvider>
      <div aria-label="生成提示词" aria-modal="true" className="fixed inset-0 z-[60] grid place-items-center bg-black/35 p-4" role="dialog">
        <section className="w-full max-w-[620px] rounded-lg border border-border bg-card shadow-2xl">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h3 className="m-0 text-base font-semibold">生成提示词</h3>
              <p className="m-0 mt-1 text-xs text-muted-foreground">选择主题、分析类型、地区和平台，生成后追加到表格，提示词正文在表格或详情里补全。</p>
            </div>
            <button aria-label="关闭生成弹窗" className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" onClick={onClose} type="button">
              <X size={17} />
            </button>
          </header>
          <div className="grid gap-4 px-5 py-5">
            <MultiSelect label="选择主题" options={topicOptions} values={topics} onChange={setTopics} variant="field" />
            <label className="grid gap-2 text-xs font-medium">
              每个主题的提示词数量
              <input
                className="h-9 rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-primary/60"
                max={50}
                min={1}
                type="number"
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
              />
            </label>
            <MultiSelect label="分析类型" options={analysisTypeOptions} values={types} onChange={(values) => setTypes(values as AnalysisType[])} variant="field" />
            {types.includes("情感") ? (
              <label className="grid gap-2 text-xs font-medium">
                情感对象
                <input
                  className="h-9 rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-primary/60"
                  placeholder="选择情感对象品牌"
                  type="text"
                  value={sentimentTarget}
                  onChange={(event) => setSentimentTarget(event.target.value)}
                />
              </label>
            ) : null}
            <div className="grid gap-3 md:grid-cols-2">
              <MultiSelect label="地区" options={asOptions(markets)} values={regions} onChange={setRegions} variant="field" />
              <MultiSelect label="平台" options={platformOptions} values={platforms} onChange={setPlatforms} variant="field" />
            </div>
            <label className="grid gap-2 text-xs font-medium">
              附加说明
              <textarea
                className="min-h-[92px] rounded-md border border-border bg-card px-3 py-2 text-sm leading-6 outline-none focus:border-primary/60"
                placeholder="输入任何用于生成提示词的附加说明..."
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
              />
            </label>
          </div>
          <footer className="flex justify-end gap-2 border-t border-border px-5 py-4">
            <Button size="sm" type="button" variant="secondary" onClick={onClose}>
              取消
            </Button>
            <Button className="rounded-md border-primary bg-primary text-primary-foreground hover:bg-primary/90" size="sm" type="button" onClick={generateRows}>
              生成
            </Button>
          </footer>
        </section>
      </div>
    </MultiSelectGroupProvider>
  );
}

function splitCsvLine(line: string) {
  const result: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function csvList(value: string | undefined) {
  if (!value) {
    return [];
  }

  return value
    .split(/[;|]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 表头兼容 Profound 上传模板（Topic / Prompt / Tags / Regions / Language）与中文表头 */
function parsePromptCsv(csv: string, projectId: string, markets: string[]): PromptItem[] {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const headers = splitCsvLine(lines[0] ?? "").map((header) => header.trim().toLowerCase());

  return lines.slice(1).map((line, index) => {
    const values = splitCsvLine(line);
    const row = new Map(headers.map((header, valueIndex) => [header, values[valueIndex] ?? ""]));
    const text = row.get("text") || row.get("prompt") || row.get("提示词") || row.get("监测问题") || "";
    const topics = csvList(row.get("topics") || row.get("topic") || row.get("主题"));

    return {
      id: row.get("id") || `csv-${Date.now()}-${index}`,
      status: ((row.get("status") || row.get("状态") || "启用") === "停用" ? "停用" : "启用") as PromptStatus,
      projectId,
      topics: topics.length > 0 ? topics : [topicOptions[0].value],
      text,
      promptType: row.get("prompt type") || row.get("prompt_type") || row.get("提示词类型") || "发现",
      translation: row.get("translation") || row.get("中文说明") || "",
      // 旧表头「监测问题类型」指分析类型（可见度/情感），和「提示词类型」（发现/竞品…）不是一回事
      types: (csvList(row.get("types") || row.get("type") || row.get("分析类型") || row.get("监测问题类型")).length > 0
        ? csvList(row.get("types") || row.get("type") || row.get("分析类型") || row.get("监测问题类型"))
        : ["可见度"]) as AnalysisType[],
      sentimentTarget: row.get("sentimenttarget") || row.get("sentiment_target") || row.get("情感对象") || undefined,
      tags: csvList(row.get("tags") || row.get("标签")),
      regions: csvList(row.get("regions") || row.get("region") || row.get("地区")).length > 0
        ? csvList(row.get("regions") || row.get("region") || row.get("地区"))
        : markets,
      language: row.get("language") || row.get("语言") || "en",
      platforms: csvList(row.get("platforms") || row.get("platform") || row.get("平台")),
      personas: csvList(row.get("personas") || row.get("persona") || row.get("用户画像")),
      updated: todayLabel,
      created: todayLabel,
    };
  });
}

function PromptDesignerView({
  prompt,
  items,
  topicCountItems,
  onOpenDetail,
  activeStatus,
  search,
  onClose,
  onSelect,
  onStatusChange,
  onSearchChange,
  filters,
  onFiltersChange,
  onAddPrompt,
  onUpdatePrompt,
  onDeletePrompt,
  onGenerateClick,
  onCsvUpload,
  selectedIds,
  onSelectionChange,
  onBulkDelete,
  onBulkStatusChange,
}: {
  prompt?: PromptItem;
  items: PromptItem[];
  /** 左侧主题计数用：不含主题筛选的提示词 */
  topicCountItems: PromptItem[];
  onOpenDetail: (prompt: PromptItem) => void;
  activeStatus: PromptStatus;
  search: string;
  onClose: () => void;
  onSelect: (prompt: PromptItem) => void;
  onStatusChange: (status: PromptStatus) => void;
  onSearchChange: (search: string) => void;
  filters: PromptFilters;
  onFiltersChange: (filters: PromptFilters) => void;
  onAddPrompt: () => void;
  onUpdatePrompt: (id: string, patch: Partial<PromptItem>) => void;
  onDeletePrompt: (id: string) => void;
  onGenerateClick: () => void;
  onCsvUpload: (file: File) => void;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
  onBulkDelete: () => void;
  onBulkStatusChange: (status: PromptStatus) => void;
}) {
  const uploadInputRef = useRef<HTMLInputElement>(null);

  return (
    <MultiSelectGroupProvider>
      <div aria-label="提示词设计器" className="grid gap-4" role="region">
        <div className="dashboard-toolbar flex flex-wrap items-center justify-between gap-4">
          <div className="grid gap-1.5">
            <nav aria-label="面包屑" className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <button className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={onClose} type="button">
                <ArrowLeft size={13} />
                提示词
              </button>
              <span>/</span>
              <span className="text-foreground">提示词设计器</span>
            </nav>
            <h2 className="m-0 text-xl font-semibold tracking-tight text-foreground">提示词设计器</h2>
            <p className="m-0 text-sm text-muted-foreground">
              管理提示词的状态、主题、类型、地区、平台和画像；双击单元格直接改，点「设置」看完整配置和表现，CSV 可批量新增或更新。
            </p>
          </div>
          <Button className="h-8 gap-1.5 rounded-md px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">
            <ArrowLeft size={13} />
            返回提示词
          </Button>
        </div>

        <section className="overflow-hidden rounded-lg border border-border/70 bg-card">
          <div className="flex items-center border-b border-border/60 px-6 py-3">
            <div className="flex items-center gap-4 text-sm">
              {(["启用", "停用"] as PromptStatus[]).map((status) => (
                <button
                  className={cn("pb-2", activeStatus === status ? "border-b-2 border-foreground font-medium" : "text-muted-foreground hover:text-foreground")}
                  key={status}
                  onClick={() => onStatusChange(status)}
                  type="button"
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-6 py-3">
            <MultiSelect label="提示词类型" options={promptTypeOptions} values={filters.promptTypes} onChange={(promptTypes) => onFiltersChange({ ...filters, promptTypes })} />
            <MultiSelect label="分析类型" options={analysisTypeOptions} values={filters.types} onChange={(types) => onFiltersChange({ ...filters, types })} />
            <MultiSelect label="主题" options={topicOptions} values={filters.topics} onChange={(topics) => onFiltersChange({ ...filters, topics })} />
            <MultiSelect label="标签" options={tagOptions} values={filters.tags} onChange={(tags) => onFiltersChange({ ...filters, tags })} />
            <MultiSelect label="平台" options={platformOptions} values={filters.platforms} onChange={(platforms) => onFiltersChange({ ...filters, platforms })} />
          </div>

          <div className="grid min-h-[420px] grid-cols-[minmax(0,1fr)] md:grid-cols-[168px_minmax(0,1fr)]">
            <DesignerTopicList
              activeTopic={filters.topics.length === 1 ? filters.topics[0] : null}
              items={topicCountItems}
              onTopicChange={(topic) => onFiltersChange({ ...filters, topics: topic ? [topic] : [] })}
            />
            <section className="min-w-0 overflow-auto">
              <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
                <label className="relative block w-full max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                  <input
                    className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/60"
                    placeholder="搜索提示词或中文译文"
                    type="search"
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <ToolbarButton>
                    <Download size={13} />
                    导出 {items.length} 提示词
                  </ToolbarButton>
                  <ToolbarButton onClick={onGenerateClick}>
                    <Sparkles size={13} />
                    生成
                  </ToolbarButton>
                  <ToolbarButton onClick={() => uploadInputRef.current?.click()}>
                    <Upload size={13} />
                    批量上传
                  </ToolbarButton>
                  <input
                    accept=".csv,text/csv"
                    className="hidden"
                    ref={uploadInputRef}
                    type="file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        onCsvUpload(file);
                      }
                      event.currentTarget.value = "";
                    }}
                  />
                  <ToolbarButton onClick={onAddPrompt}>
                    <Plus size={13} />
                    添加提示词
                  </ToolbarButton>
                </div>
              </div>

              {selectedIds.size > 0 ? (
                <div className="px-4 py-2">
                  <BulkActionBar
                    count={selectedIds.size}
                    onClearSelection={() => onSelectionChange(new Set())}
                    onBulkDelete={onBulkDelete}
                    onBulkStatusChange={onBulkStatusChange}
                  />
                </div>
              ) : null}

              <EditablePromptTable
                activeId={prompt?.id ?? ""}
                onOpenDetail={onOpenDetail}
                items={items}
                onDelete={onDeletePrompt}
                onSelect={onSelect}
                onUpdate={onUpdatePrompt}
                selectedIds={selectedIds}
                onSelectionChange={onSelectionChange}
              />

            </section>
          </div>
        </section>
      </div>
    </MultiSelectGroupProvider>
  );
}

/** 单条提示词在 2026-09-14 采集里的表现（全部地区与平台），口径同提示词列表 */
type PromptPerf = {
  mentionRate: string;
  mentionRank: string;
  share: string;
  position: string;
  citationShare: string;
  sentiment: string;
  executions: number;
};

function ChipSelect({
  options,
  values,
  onChange,
  emptyLabel,
}: {
  options: MultiSelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  emptyLabel?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = values.includes(option.value);
        return (
          <button
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
              active ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
            key={option.value}
            onClick={() => onChange(active ? values.filter((value) => value !== option.value) : [...values, option.value])}
            type="button"
          >
            {active ? <Check size={11} /> : null}
            {option.label}
          </button>
        );
      })}
      {values.length === 0 && emptyLabel ? <span className="self-center text-[11px] text-muted-foreground">{emptyLabel}</span> : null}
    </div>
  );
}

function DetailField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-semibold text-foreground">{label}</span>
      {children}
      {hint ? <span className="text-[11px] leading-4 text-muted-foreground">{hint}</span> : null}
    </div>
  );
}

/** 单条提示词设置：字段对齐 Profound Prompt（主题、分析类型、标签、地区、语言、平台、用户画像、状态、创建/更新时间） */
function PromptDetailDrawer({
  prompt,
  projects,
  markets,
  perf,
  onClose,
  onSave,
  onDelete,
  onViewAnswers,
}: {
  prompt: PromptItem;
  projects: { id: string; name: string; markets: string[]; platforms: string[] }[];
  markets: string[];
  perf?: PromptPerf;
  onClose: () => void;
  onSave: (patch: Partial<PromptItem>) => void;
  onDelete: () => void;
  onViewAnswers?: () => void;
}) {
  const [draft, setDraft] = useState<PromptItem>(prompt);
  const set = (patch: Partial<PromptItem>) => setDraft((current) => ({ ...current, ...patch }));
  const textChanged = prompt.qid !== undefined && draft.text.trim() !== prompt.text.trim();
  const addedPersonas = draft.personas.filter((persona) => !prompt.personas.includes(persona)).length;
  const visible = draft.promptType === "发现";
  const inputClass = "h-8 w-full rounded-md border border-border bg-card px-2.5 text-xs outline-none focus:border-primary/60";

  return (
    <div aria-label="提示词设置" aria-modal="true" className="fixed inset-0 z-[70]" role="dialog">
      <button aria-label="关闭提示词设置背景" className="absolute inset-0 cursor-default bg-black/30" onClick={onClose} type="button" />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[640px] flex-col border-l border-border bg-card shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border/60 px-6 py-4">
          <div className="min-w-0">
            <h2 className="m-0 text-base font-semibold text-foreground">
              提示词设置
              {prompt.qid ? <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">#{prompt.qid}</span> : null}
            </h2>
            <p className="m-0 mt-1 text-[11px] text-muted-foreground">
              创建于 {prompt.created} · 最近更新 {prompt.updated}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-muted/30 p-0.5">
              {(["启用", "停用"] as PromptStatus[]).map((status) => (
                <button
                  className={cn(
                    "h-7 rounded px-3 text-xs font-medium",
                    draft.status === status ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                  key={status}
                  onClick={() => set({ status })}
                  type="button"
                >
                  {status}
                </button>
              ))}
            </div>
            <button aria-label="关闭" className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted" onClick={onClose} type="button">
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 py-5">
          <DetailField label="提示词" hint="发给 AI 平台的原文，用监测市场的语言写。">
            <textarea
              className="min-h-[72px] w-full resize-y rounded-md border border-border bg-card px-2.5 py-2 text-sm leading-6 outline-none focus:border-primary/60"
              onChange={(event) => set({ text: event.target.value })}
              placeholder="例如：Which countertop water purifier brands should households consider?"
              value={draft.text}
            />
          </DetailField>
          <DetailField label="中文译文">
            <input className={inputClass} onChange={(event) => set({ translation: event.target.value })} value={draft.translation} />
          </DetailField>

          <div className="grid gap-5 sm:grid-cols-2">
            <DetailField label="所属项目" hint="项目 = 产品线，在「品牌与项目」页配置。">
              <select
                className={inputClass}
                onChange={(event) => {
                  const next = projects.find((project) => project.id === event.target.value);
                  set({
                    projectId: event.target.value,
                    // 地区只保留新项目也有的国家
                    regions: next ? draft.regions.filter((region) => next.markets.includes(region)) : draft.regions,
                    platforms: next ? draft.platforms.filter((platform) => next.platforms.includes(platform)) : draft.platforms,
                  });
                }}
                value={draft.projectId}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </DetailField>
            <DetailField label="主题">
              <select className={inputClass} onChange={(event) => set({ topics: [event.target.value] })} value={draft.topics[0] ?? ""}>
                {topicOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </DetailField>
            <DetailField label="提示词类型">
              <select
                className={inputClass}
                onChange={(event) => set({ promptType: event.target.value, types: analysisByPromptType[event.target.value] ?? draft.types })}
                value={draft.promptType}
              >
                {promptTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </DetailField>
            <DetailField label="语言" hint="语言代码 + 国家，如 en-SG。">
              <select className={inputClass} onChange={(event) => set({ language: event.target.value })} value={draft.language}>
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </DetailField>
            <DetailField label="标签">
              <ChipSelect emptyLabel="无标签" onChange={(tags) => set({ tags })} options={tagOptions} values={draft.tags} />
            </DetailField>
          </div>

          <DetailField label="分析类型" hint="按提示词类型自动带出，可调整。不选则不进任何分析。">
            <ChipSelect emptyLabel="不进分析" onChange={(types) => set({ types: types as AnalysisType[] })} options={analysisTypeOptions} values={draft.types} />
          </DetailField>
          <DetailField label="地区" hint="在哪些市场运行，选项来自所属项目的国家。">
            <ChipSelect
              onChange={(regions) => set({ regions })}
              options={asOptions(projects.find((project) => project.id === draft.projectId)?.markets ?? markets)}
              values={draft.regions}
            />
          </DetailField>
          <DetailField label="平台" hint="选项来自所属项目的 AI 平台。">
            <ChipSelect
              onChange={(platforms) => set({ platforms })}
              options={asOptions(projects.find((project) => project.id === draft.projectId)?.platforms ?? platformOptions.map((option) => option.value))}
              values={draft.platforms}
            />
          </DetailField>
          <DetailField label="用户画像" hint="加画像后，同一条提示词会带着画像背景在每个平台各多跑一次，占用额度。">
            <ChipSelect emptyLabel="无画像" onChange={(next) => set({ personas: next })} options={personaOptions} values={draft.personas} />
          </DetailField>

          {textChanged || addedPersonas > 0 ? (
            <div className="grid gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-5 text-amber-800">
              {textChanged ? <span>改写正文后，新结果和之前的数据不再直接可比；需要连续对比的话，先导出当前数据。</span> : null}
              {addedPersonas > 0 ? (
                <span>
                  新加了 {addedPersonas} 个画像：每次采集会多跑 {addedPersonas * draft.regions.length * draft.platforms.length} 次（画像 × 地区 × 平台）。
                </span>
              ) : null}
            </div>
          ) : null}

          <section className="grid gap-3 border-t border-border/70 pt-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="m-0 text-xs font-semibold text-foreground">表现</h3>
              <span className="text-[11px] text-muted-foreground">2026-09-14 采集 · 全部地区与平台</span>
            </div>
            {perf ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["提及率", visible ? perf.mentionRate : "—"],
                    ["提及率排名", visible ? perf.mentionRank : "—"],
                    ["声量份额", visible ? perf.share : "—"],
                    ["平均提及位置", visible ? perf.position : "—"],
                    ["引用份额", visible ? perf.citationShare : "—"],
                    ["正向情感占比", perf.sentiment],
                  ].map(([label, value]) => (
                    <div className="rounded-lg border border-border/60 px-3 py-2" key={label}>
                      <p className="m-0 text-[11px] text-muted-foreground">{label}</p>
                      <p className="m-0 mt-0.5 text-sm font-semibold tabular-nums text-foreground">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                  <span>
                    执行 {perf.executions} 次
                    {visible ? "" : " · 这类提示词点名了品牌，可见度指标不计入"}
                  </span>
                  {onViewAnswers ? (
                    <button className="font-medium text-primary hover:underline" onClick={onViewAnswers} type="button">
                      查看回答与品牌对比 →
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="m-0 rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-xs text-muted-foreground">
                还没有采集数据。新提示词一般在下一轮采集后出结果。
              </p>
            )}
          </section>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-border/70 px-6 py-3">
          <button className="h-8 rounded-md px-2 text-xs font-medium text-destructive hover:bg-destructive/10" onClick={onDelete} type="button">
            删除提示词
          </button>
          <div className="flex gap-2">
            <Button className="h-8 px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">
              取消
            </Button>
            <Button
              className="h-8 bg-foreground px-3 text-xs text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
              disabled={draft.text.trim().length === 0}
              onClick={() => onSave({ ...draft, text: draft.text.trim(), updated: todayLabel })}
              size="sm"
              type="button"
            >
              保存
            </Button>
          </div>
        </footer>
      </aside>
    </div>
  );
}

type QuestionsJson = {
  questions: QuestionRow[];
  metrics: Record<string, { records: Record<string, { mentionRate?: string; rank?: string; share?: string; citationShare?: string; sentiment?: string | null; mentioned?: boolean }> }>;
  answerBrands?: Record<string, { valid: boolean; brands: [string, number | null, number][] }>;
};

/** 单条提示词的表现：取「全部地区与平台」切片，提及率排名按该题回答里各品牌的提及回答数排，口径同提示词列表 */
function buildPerf(data: QuestionsJson): Record<number, PromptPerf> {
  const out: Record<number, PromptPerf> = {};
  const records = data.metrics["||"]?.records ?? {};
  for (const row of data.questions) {
    const key = String(row.qid).padStart(4, "0");
    const answers = Object.entries(data.answerBrands ?? {}).filter(([k, a]) => k.endsWith(`|${key}`) && a.valid).map(([, a]) => a);
    const counts = new Map<string, number>();
    for (const answer of answers) for (const [name, rank] of answer.brands) if (rank !== null) counts.set(name, (counts.get(name) ?? 0) + 1);
    const own = counts.get("Bewinch") ?? 0;
    const metric = records[key] ?? {};
    out[row.qid] = {
      mentionRate: metric.mentionRate ?? "—",
      mentionRank: own > 0 ? `#${1 + [...counts.values()].filter((n) => n > own).length}` : "—",
      share: metric.share ?? "—",
      position: metric.mentioned && metric.rank ? metric.rank : "—",
      citationShare: metric.citationShare ?? "—",
      sentiment: metric.sentiment ?? "—",
      executions: answers.length,
    };
  }
  return out;
}

export function PromptsPage({ filters: globalFilters, onFiltersChange: onGlobalFiltersChange, notify }: PageProps) {
  const { currentProject, projects } = useDashboard();
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [perf, setPerf] = useState<Record<number, PromptPerf>>({});
  const [activePromptId, setActivePromptId] = useState("");
  const [activeStatus, setActiveStatus] = useState<PromptStatus>("启用");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<PromptFilters>({
    promptTypes: [],
    types: [],
    topics: [],
    tags: [],
    platforms: [],
  });
  const [designerOpen, setDesignerOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [focusQid, setFocusQid] = useState<number | null>(null);

  // 设计器与列表同源：bewinch-questions.json 的 50 条提示词
  useEffect(() => {
    fetch("/data/bewinch-questions.json")
      .then((res) => res.json() as Promise<QuestionsJson>)
      .then((data) => {
        setPrompts(data.questions.map(toPromptItem));
        setPerf(buildPerf(data));
      })
      .catch(() => notify?.("提示词加载失败"));
  }, [notify]);

  const projectPrompts = prompts.filter((item) => item.projectId === currentProject.id);
  const activePrompt = projectPrompts.find((item) => item.id === activePromptId) ?? projectPrompts[0];
  const detailPrompt = prompts.find((item) => item.id === detailId);

  function matchesSearch(item: PromptItem) {
    const query = search.trim().toLowerCase();
    return (
      query.length === 0 ||
      [item.text, item.translation, item.promptType, ...item.topics, ...item.types, item.sentimentTarget ?? "", ...item.tags, ...item.regions, ...item.platforms, ...item.personas]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }

  function matchesFilters(item: PromptItem, ignoreTopics = false) {
    return (
      (filters.promptTypes.length === 0 || filters.promptTypes.includes(item.promptType)) &&
      (filters.types.length === 0 || filters.types.some((filter) => item.types.includes(filter as AnalysisType))) &&
      (ignoreTopics || filters.topics.length === 0 || filters.topics.some((filter) => item.topics.includes(filter))) &&
      (filters.tags.length === 0 || filters.tags.some((filter) => item.tags.includes(filter))) &&
      (filters.platforms.length === 0 || filters.platforms.some((filter) => item.platforms.includes(filter)))
    );
  }

  const baseFiltered = projectPrompts.filter((item) => item.status === activeStatus && matchesSearch(item));
  const filteredPrompts = baseFiltered.filter((item) => matchesFilters(item));
  const topicCountItems = baseFiltered.filter((item) => matchesFilters(item, true));

  // 设计器是整页视图，地址带 ?view=manage，浏览器返回键回到列表
  useEffect(() => {
    const sync = () => setDesignerOpen(new URLSearchParams(window.location.search).get("view") === "manage");
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function openDesigner() {
    window.history.pushState(null, "", "/prompts?view=manage");
    setDesignerOpen(true);
    window.scrollTo({ top: 0 });
  }

  function closeDesigner() {
    window.history.pushState(null, "", "/prompts");
    setDesignerOpen(false);
    window.scrollTo({ top: 0 });
  }

  function updatePrompt(id: string, patch: Partial<PromptItem>) {
    setPrompts((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addPrompt() {
    const newPrompt: PromptItem = {
      id: `prompt-${Date.now()}`,
      projectId: currentProject.id,
      status: activeStatus,
      topics: [filters.topics[0] ?? topicOptions[0].value],
      text: "",
      translation: "",
      promptType: "发现",
      types: analysisByPromptType["发现"],
      tags: [],
      regions: currentProject.markets,
      language: "en",
      platforms: ["ChatGPT", "AIO", "Gemini", "Perplexity"],
      personas: [],
      updated: todayLabel,
      created: todayLabel,
    };

    setPrompts((current) => [newPrompt, ...current]);
    setActivePromptId(newPrompt.id);
    setDetailId(newPrompt.id);
  }

  function deletePrompt(id: string) {
    setPrompts((current) => current.filter((item) => item.id !== id));
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  function bulkDelete() {
    if (selectedIds.size === 0) return;
    setPrompts((current) => current.filter((item) => !selectedIds.has(item.id)));
    notify?.(`已删除 ${selectedIds.size} 条提示词。`);
    setSelectedIds(new Set());
  }

  function bulkStatusChange(status: PromptStatus) {
    if (selectedIds.size === 0) return;
    setPrompts((current) =>
      current.map((item) =>
        selectedIds.has(item.id) ? { ...item, status, updated: todayLabel } : item
      )
    );
    notify?.(`已将 ${selectedIds.size} 条提示词${status === "启用" ? "启用" : "停用"}。`);
    setSelectedIds(new Set());
  }

  function mergePrompts(nextItems: PromptItem[]) {
    setPrompts((current) => {
      const merged = [...current];
      nextItems.forEach((item) => {
        const index = merged.findIndex((currentItem) => currentItem.id === item.id || (item.text && currentItem.text === item.text));
        if (index >= 0) {
          merged[index] = { ...merged[index], ...item, id: merged[index].id, created: merged[index].created };
        } else {
          merged.unshift(item);
        }
      });
      return merged;
    });
  }

  function handleGenerated(items: PromptItem[]) {
    mergePrompts(items);
    setActivePromptId(items[0]?.id ?? activePromptId);
    setGenerateOpen(false);
    setDesignerOpen(true);
    notify?.(`已生成 ${items.length} 条待填写的提示词。`);
  }

  function handleCsvUpload(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parsePromptCsv(String(reader.result ?? ""), currentProject.id, currentProject.markets).filter((row) => row.text.trim().length > 0);
      mergePrompts(rows);
      if (rows[0]) {
        setActivePromptId(rows[0].id);
      }
      notify?.(`CSV 已处理：新增或更新 ${rows.length} 条提示词。`);
    };
    reader.readAsText(file);
  }

  return (
    <>
      {/* 全局筛选只作用于列表页；设计器有自己的筛选，打开时隐藏 */}
      {!designerOpen && globalFilters && onGlobalFiltersChange ? (
        <GlobalFilters className="mb-6" onChange={onGlobalFiltersChange} value={globalFilters} />
      ) : null}
      {/* 设计器是整页视图：打开时隐藏列表页，返回后回到列表 */}
      {designerOpen ? (
        <PromptDesignerView
          activeStatus={activeStatus}
          filters={filters}
          items={filteredPrompts}
          prompt={activePrompt}
          search={search}
          topicCountItems={topicCountItems}
          onAddPrompt={addPrompt}
          onClose={closeDesigner}
          onCsvUpload={handleCsvUpload}
          onDeletePrompt={deletePrompt}
          onGenerateClick={() => setGenerateOpen(true)}
          onFiltersChange={setFilters}
          onOpenDetail={(prompt) => {
            setActivePromptId(prompt.id);
            setDetailId(prompt.id);
          }}
          onSearchChange={setSearch}
          onSelect={(prompt) => setActivePromptId(prompt.id)}
          onStatusChange={setActiveStatus}
          onUpdatePrompt={updatePrompt}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onBulkDelete={bulkDelete}
          onBulkStatusChange={bulkStatusChange}
        />
      ) : (
      <ChatsExplorer
        scope={globalFilters}
        focusQid={focusQid}
        onFocusHandled={() => setFocusQid(null)}
        actions={
          <>
            <Button
              className="h-8 rounded-md border border-border bg-card text-foreground hover:bg-muted/60"
              onClick={() => setGenerateOpen(true)}
              size="sm"
              type="button"
            >
              生成提示词
            </Button>
            <Button
              className="h-8 gap-2 rounded-md border-primary bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={openDesigner}
              size="sm"
              type="button"
            >
              管理提示词
              <ExternalLink size={13} />
            </Button>
          </>
        }
      />
      )}

      {detailPrompt ? (
        <PromptDetailDrawer
          key={detailPrompt.id}
          markets={currentProject.markets}
          projects={projects}
          onClose={() => {
            // 新建后没填正文就关掉，不留空行
            if (!detailPrompt.text.trim() && !detailPrompt.qid && !detailPrompt.translation) deletePrompt(detailPrompt.id);
            setDetailId(null);
          }}
          onDelete={() => {
            deletePrompt(detailPrompt.id);
            setDetailId(null);
            notify?.("已删除提示词。");
          }}
          onSave={(patch) => {
            updatePrompt(detailPrompt.id, patch);
            setDetailId(null);
            const moved = patch.projectId && patch.projectId !== currentProject.id ? projects.find((project) => project.id === patch.projectId) : undefined;
            notify?.(moved ? `已保存，提示词已移到项目「${moved.name}」。` : "已保存提示词。");
          }}
          onViewAnswers={
            detailPrompt.qid
              ? () => {
                  setDetailId(null);
                  setDesignerOpen(false);
                  setFocusQid(detailPrompt.qid ?? null);
                }
              : undefined
          }
          perf={detailPrompt.qid ? perf[detailPrompt.qid] : undefined}
          prompt={detailPrompt}
        />
      ) : null}

      {generateOpen ? (
        <GeneratePromptModal
          markets={currentProject.markets}
          onClose={() => setGenerateOpen(false)}
          onGenerate={handleGenerated}
          projectId={currentProject.id}
        />
      ) : null}
    </>
  );
}
