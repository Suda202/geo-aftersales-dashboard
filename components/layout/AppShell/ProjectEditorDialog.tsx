"use client";

import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/ui";
import { AliasInput } from "@/components/AliasInput";
import { parseDomains } from "@/lib/domains";
import { cn } from "@/lib/utils";
import { aiPlatformOptions, languageOptions, marketOptions, type Project } from "@/features/shared/data/projects";
import { useDashboard, type CompetitorInput } from "@/features/shared/providers/DashboardProvider";

const MAX_COMPETITORS = 10;

/** 新建 / 编辑项目：项目名称（产品线）、竞品、国家、语言、AI 平台。主题与提示词不在这里配。 */
export function ProjectEditorDialog({
  project,
  onClose,
  onSaved,
}: {
  /** 不传 = 新建 */
  project?: Project;
  onClose: () => void;
  onSaved?: (projectId: string) => void;
}) {
  const { brands, addProject, updateProject, notify } = useDashboard();
  const [name, setName] = useState(project?.name ?? "");
  const [markets, setMarkets] = useState<string[]>(project?.markets ?? ["新加坡", "马来西亚"]);
  const [languages, setLanguages] = useState<string[]>((project?.languages ?? ["英语"]).slice(0, 1));
  const [platforms, setPlatforms] = useState<string[]>(project?.platforms ?? aiPlatformOptions);
  const [competitors, setCompetitors] = useState<(Omit<CompetitorInput, "domains"> & { domainText: string })[]>(() =>
    project
      ? brands
          .filter((brand) => brand.projectId === project.id && !brand.isCurrent)
          .map((brand) => ({ id: brand.id, name: brand.name, aliases: brand.aliases, domainText: brand.domains.join("\n") }))
      : []
  );

  const namedCompetitors = competitors.filter((item) => item.name.trim());
  const duplicate = namedCompetitors.some(
    (item, index) => namedCompetitors.findIndex((other) => other.name.trim().toLowerCase() === item.name.trim().toLowerCase()) !== index
  );
  const missing = [
    !name.trim() && "项目名称",
    markets.length === 0 && "国家",
    languages.length === 0 && "语言",
    platforms.length === 0 && "AI 平台",
  ].filter(Boolean) as string[];
  const domainError = namedCompetitors.some((item) => parseDomains(item.domainText).invalid.length > 0);
  const canSave = missing.length === 0 && !duplicate && !domainError;

  function save() {
    if (!canSave) return;
    const inputs = namedCompetitors.map(({ domainText, ...item }) => ({ ...item, domains: parseDomains(domainText).domains }));
    const fields = { name: name.trim(), markets, languages, platforms };
    if (project) {
      updateProject(project.id, fields, inputs);
      notify(`已保存项目「${fields.name}」。`);
      onSaved?.(project.id);
    } else {
      const id = addProject(fields, inputs);
      notify(`已新建项目「${fields.name}」，接下来在「提示词」页添加主题和提示词。`);
      onSaved?.(id);
    }
  }

  return (
    <div aria-label={project ? "编辑项目" : "新建项目"} aria-modal="true" className="fixed inset-0 z-50 grid place-items-center px-4" role="dialog">
      <button aria-label="关闭项目设置背景" className="absolute inset-0 cursor-default bg-black/35" onClick={onClose} type="button" />
      <div className="relative flex max-h-[90vh] w-full max-w-[560px] flex-col rounded-lg border border-border bg-card shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="m-0 text-base font-semibold text-foreground">{project ? "编辑项目" : "新建项目"}</h2>
            <p className="m-0 mt-1 text-xs leading-5 text-muted-foreground">
              一个项目对应一条产品线或一项服务。主题和提示词不在这里配置，在「提示词」页添加并关联到项目。
            </p>
          </div>
          <button aria-label="关闭" className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </header>

        <div className="grid min-h-0 gap-5 overflow-y-auto px-5 py-5">
          <label className="grid gap-2 text-xs font-medium text-muted-foreground">
            项目名称（填写产品线/服务名称）
            <input
              autoFocus={!project}
              className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary/60"
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：厨下式净水器"
              value={name}
            />
          </label>

          <div className="grid gap-2">
            <span className="text-xs font-medium text-muted-foreground">国家</span>
            <MarketChips onChange={setMarkets} options={marketOptions} values={markets} />
          </div>
          <div className="grid gap-2">
            <span className="text-xs font-medium text-muted-foreground">语言（单选）</span>
            <MarketChips
              onChange={(values) => setLanguages(values.filter((value) => !languages.includes(value)).slice(-1))}
              options={languageOptions}
              values={languages}
            />
            <span className="text-[11px] text-muted-foreground">不同语言的提示词不一样，要测另一种语言请新建项目。</span>
          </div>
          <div className="grid gap-2">
            <span className="text-xs font-medium text-muted-foreground">AI 平台</span>
            <MarketChips onChange={setPlatforms} options={aiPlatformOptions} values={platforms} />
          </div>

          <div className="grid gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              竞品（最多 {MAX_COMPETITORS} 项）
            </span>
            {competitors.length === 0 ? (
              <p className="m-0 rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">还没有竞品。</p>
            ) : null}
            {competitors.map((item, index) => (
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_32px] gap-2 rounded-md border border-border/60 p-2" key={item.id ?? `new-${index}`}>
                <input
                  aria-label={`竞品${index + 1}名称`}
                  className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-primary/60"
                  onChange={(event) =>
                    setCompetitors((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, name: event.target.value } : row)))
                  }
                  placeholder="竞品名称"
                  value={item.name}
                />
                <textarea
                  aria-label={`竞品${index + 1}域名`}
                  aria-invalid={parseDomains(item.domainText).invalid.length > 0}
                  rows={2}
                  className="min-w-0 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary/60"
                  onChange={(event) =>
                    setCompetitors((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, domainText: event.target.value } : row)))
                  }
                  placeholder="域名用换行或逗号分隔"
                  value={item.domainText}
                />
                <button
                  aria-label={`删除竞品${item.name || index + 1}`}
                  className="grid h-9 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                  onClick={() => setCompetitors((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                  type="button"
                >
                  <Trash2 size={14} />
                </button>
                <AliasInput
                  brandName={item.name}
                  className="col-span-2"
                  onChange={(aliases) => setCompetitors((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, aliases } : row)))}
                  placeholder="竞品别名：中文名、本地语言名、缩写；多个用逗号或顿号隔开"
                  values={item.aliases}
                />
              </div>
            ))}
            <div className="flex items-center justify-between gap-3">
              <Button
                className="h-8 w-fit gap-1.5 px-3 text-xs"
                disabled={competitors.length >= MAX_COMPETITORS}
                onClick={() => setCompetitors((current) => [...current, { name: "", aliases: [], domainText: "" }])}
                size="sm"
                type="button"
                variant="secondary"
              >
                <Plus size={13} />
                添加竞品
              </Button>
              <span className="text-[11px] text-muted-foreground">项目内所有国家共用这组竞品。</span>
            </div>
            {domainError ? <p className="m-0 text-xs text-destructive">请检查竞品域名格式。</p> : null}
            {duplicate ? <p className="m-0 text-xs text-destructive">竞品名称重复。</p> : null}
          </div>
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-border/70 px-5 py-3">
          <span className="text-[11px] text-muted-foreground">{missing.length ? `请填写：${missing.join("、")}` : ""}</span>
          <div className="flex gap-2">
            <Button className="h-8 px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">
              取消
            </Button>
            <Button
              className="h-8 bg-foreground px-3 text-xs text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
              disabled={!canSave}
              onClick={save}
              size="sm"
              type="button"
            >
              {project ? "保存" : "创建"}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** 多选标签：点选切换（国家、语言、AI 平台共用） */
export function MarketChips({
  options,
  values,
  onChange,
}: {
  options: string[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = values.includes(option);
        return (
          <button
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              active ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
            key={option}
            onClick={() => onChange(active ? values.filter((value) => value !== option) : [...values, option])}
            type="button"
          >
            {active ? <Check size={12} /> : null}
            {option}
          </button>
        );
      })}
    </div>
  );
}
