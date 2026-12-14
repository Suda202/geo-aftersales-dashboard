"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, FolderKanban, Pencil, Plus, Save, X } from "lucide-react";
import { Button } from "@/ui";
import { ProjectEditorDialog } from "@/components/layout/AppShell/ProjectEditorDialog";
import type { BrandProfile, Project } from "@/features/shared/data/projects";
import { orgRegions } from "@/features/shared/data/org";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";
import { ALIAS_SEPARATOR, splitAliases } from "@/lib/aliases";
import { parseDomains } from "@/lib/domains";
import { cn } from "@/lib/utils";

type PageProps = {
  notify?: (message: string) => void;
};

const MAX_ALIASES = 20;

const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary/70 focus:ring-2 focus:ring-primary/15";

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <span className="text-xs font-medium text-muted-foreground">
      {children}
      {required ? <span className="ml-0.5 text-destructive">*</span> : null}
    </span>
  );
}

function ReadValue({ children, empty }: { children?: React.ReactNode; empty?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-h-10 items-center rounded-lg bg-secondary/60 px-3 py-2 text-sm",
        empty ? "text-muted-foreground" : "text-foreground"
      )}
    >
      {empty ? "未填写" : children}
    </div>
  );
}

function Tag({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "primary" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium",
        tone === "primary" ? "border-primary/30 bg-primary/10 text-primary" : "border-border bg-secondary/60 text-foreground/80"
      )}
    >
      {children}
    </span>
  );
}

/** 品牌信息：企业名称、品牌名、品牌域名、品牌别名。所有项目共用，单独保存。 */
function BrandInfoCard({ notify }: PageProps) {
  const { brandProfile, saveBrandProfile, permissions } = useDashboard();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<BrandProfile>(brandProfile);
  const [aliasInput, setAliasInput] = useState("");

  const [domainText, setDomainText] = useState("");
  const { domains, invalid } = parseDomains(domainText);
  const canSave = draft.companyName.trim() && draft.brandName.trim() && domains.length > 0 && invalid.length === 0;

  function begin() {
    setDraft(brandProfile);
    setDomainText(brandProfile.domains.join("\n"));
    setAliasInput("");
    setEditing(true);
  }

  /** 一次可加多个：逗号（中英文）、顿号、换行分隔；重复的、含品牌名的跳过，超出上限的截掉 */
  function addAliases(text: string) {
    const { aliases, duplicate, redundant } = splitAliases(text, draft.brandName, draft.aliases);
    const room = Math.max(MAX_ALIASES - draft.aliases.length, 0);
    const added = aliases.slice(0, room);
    if (added.length > 0) setDraft((current) => ({ ...current, aliases: [...current.aliases, ...added] }));
    const notes = [
      redundant ? `${redundant} 个含品牌名，用品牌名就能识别，已跳过` : "",
      duplicate ? `${duplicate} 个重复，已跳过` : "",
      aliases.length > added.length ? `别名最多 ${MAX_ALIASES} 个，超出的没加` : "",
    ].filter(Boolean);
    if (notes.length) notify?.(`已加 ${added.length} 个别名；${notes.join("；")}。`);
  }

  function addAlias() {
    if (!aliasInput.trim()) return;
    addAliases(aliasInput);
    setAliasInput("");
  }

  /** 输入里一出现分隔符，就把前面的部分自动加成别名，最后一段留在输入框继续编辑 */
  function changeAliasInput(value: string) {
    const parts = value.split(ALIAS_SEPARATOR);
    if (parts.length < 2) {
      setAliasInput(value);
      return;
    }
    const rest = parts.pop() ?? "";
    addAliases(parts.join(","));
    setAliasInput(rest.trimStart());
  }

  function save() {
    if (!canSave) return;
    saveBrandProfile({
      companyName: draft.companyName.trim(),
      brandName: draft.brandName.trim(),
      domains,
      aliases: draft.aliases.map((alias) => alias.trim()).filter(Boolean),
    });
    setEditing(false);
    notify?.("已保存品牌信息，所有项目同步生效。");
  }

  const view = editing ? draft : brandProfile;

  return (
    <section className="min-w-0 rounded-lg border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 px-6 py-4">
        <div className="flex items-start gap-3">
          <Building2 className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <h2 className="m-0 text-base font-semibold text-foreground">品牌信息</h2>
          </div>
        </div>
        {editing ? (
          <div className="flex shrink-0 gap-2">
            <Button className="h-8 px-3 text-xs" onClick={() => setEditing(false)} size="sm" type="button" variant="secondary">
              取消
            </Button>
            <Button className="h-8 gap-1.5 px-3 text-xs" disabled={!canSave} onClick={save} size="sm" type="button">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              保存
            </Button>
          </div>
        ) : permissions.editBrand ? (
          <Button className="h-8 shrink-0 gap-1.5 px-3 text-xs" onClick={begin} size="sm" type="button" variant="secondary">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            编辑
          </Button>
        ) : null}
      </header>

      <div className="grid gap-5 px-6 py-5 md:grid-cols-3">
        <label className="grid gap-2">
          <FieldLabel required>企业名称</FieldLabel>
          {editing ? (
            <input className={inputClass} onChange={(event) => setDraft({ ...draft, companyName: event.target.value })} placeholder="营业执照上的企业名称" value={draft.companyName} />
          ) : (
            <ReadValue empty={!view.companyName}>{view.companyName}</ReadValue>
          )}
        </label>
        <label className="grid gap-2">
          <FieldLabel required>品牌名</FieldLabel>
          {editing ? (
            <input className={inputClass} onChange={(event) => setDraft({ ...draft, brandName: event.target.value })} placeholder="AI 回答里出现的品牌主名称" value={draft.brandName} />
          ) : (
            <ReadValue empty={!view.brandName}>{view.brandName}</ReadValue>
          )}
        </label>
        <label className="grid gap-2">
          <FieldLabel required>官网域名</FieldLabel>
          {editing ? (
            <>
              <textarea aria-label="官网域名" aria-invalid={invalid.length > 0} className={cn(inputClass, "h-auto min-h-16 py-2")} onChange={(event) => setDomainText(event.target.value)} placeholder="多个域名用换行或逗号分隔" rows={2} value={domainText} />
              {invalid.length > 0 ? <span className="break-all text-xs text-destructive">域名格式不正确：{invalid.join("、")}</span> : null}
            </>
          ) : (
            <ReadValue empty={view.domains.length === 0}><span className="break-all">{view.domains.join("、")}</span></ReadValue>
          )}
        </label>

        <div className="grid content-start gap-2 md:col-span-3">
          <FieldLabel>
            品牌别名（{view.aliases.length}/{MAX_ALIASES}）
          </FieldLabel>
          <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2">
            {view.aliases.length === 0 ? <span className="text-sm text-muted-foreground">未填写</span> : null}
            {view.aliases.map((alias, index) => (
              <span
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground/85"
                key={`${alias}-${index}`}
              >
                {alias}
                {editing ? (
                  <button
                    aria-label={`删除别名${alias}`}
                    className="grid h-4 w-4 place-items-center rounded text-muted-foreground hover:text-destructive"
                    onClick={() => setDraft((current) => ({ ...current, aliases: current.aliases.filter((_, i) => i !== index) }))}
                    type="button"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          {editing ? (
            <div className="flex gap-2">
              <input
                className={cn(inputClass, "h-9")}
                disabled={draft.aliases.length >= MAX_ALIASES}
                onChange={(event) => changeAliasInput(event.target.value)}
                onPaste={(event) => {
                  // 单行输入框粘贴时会吞掉换行，这里直接读剪贴板，按分隔符拆
                  const pasted = event.clipboardData.getData("text");
                  if (!ALIAS_SEPARATOR.test(pasted)) return;
                  event.preventDefault();
                  addAliases(aliasInput + pasted);
                  setAliasInput("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addAlias();
                  }
                }}
                placeholder="品牌名覆盖不到的写法，如中文名、本地语言名、缩写；多个用逗号或顿号隔开"
                value={aliasInput}
              />
              <Button className="h-9 shrink-0 gap-1.5" disabled={draft.aliases.length >= MAX_ALIASES} onClick={addAlias} type="button" variant="secondary">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                添加别名
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** 项目设置：一个品牌可以有多个项目，项目 = 产品线 */
function ProjectsCard() {
  const router = useRouter();
  const { visibleProjects: projects, currentProject, setCurrentProjectId, brands, permissions, visibleCountries } = useDashboard();
  const [editing, setEditing] = useState<Project | "new" | null>(null);

  return (
    <section className="min-w-0 rounded-lg border border-border bg-card" id="projects">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 px-6 py-4">
        <div className="flex items-start gap-3">
          <FolderKanban className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <h2 className="m-0 text-base font-semibold text-foreground">项目设置</h2>
          </div>
        </div>
        {permissions.editProjects ? <Button className="h-8 shrink-0 gap-1.5 px-3 text-xs" onClick={() => setEditing("new")} size="sm" type="button">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          新建项目
        </Button> : null}
      </header>

      <div className="dashboard-scroll">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border/60 text-xs text-muted-foreground">
              <th className="px-6 py-2.5 font-medium">项目名称</th>
              <th className="px-3 py-2.5 font-medium">竞品</th>
              <th className="px-3 py-2.5 font-medium">AI 平台</th>
              <th className="px-6 py-2.5 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const competitors = brands.filter((brand) => brand.projectId === project.id && !brand.isCurrent);
              const isCurrent = project.id === currentProject.id;
              return (
                <tr className="border-b border-border/50 align-top last:border-b-0" key={project.id}>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-foreground">{project.name}</div>
                    <p className="m-0 mt-1 text-xs text-muted-foreground">{project.markets.filter((market) => visibleCountries.includes(market)).join("、")}</p>
                    {isCurrent ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Tag tone="primary">当前项目</Tag>
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-4">
                    {competitors.length === 0 ? (
                      <span className="text-xs text-muted-foreground">未配置</span>
                    ) : (
                      <ul className="m-0 grid list-none gap-1 p-0">
                        {competitors.map((brand) => (
                          <li className="text-xs" key={brand.id}>
                            <span className="font-medium text-foreground">{brand.name}</span>
                            {brand.domains.length > 0 ? <span className="ml-1.5 break-all text-muted-foreground">{brand.domains.join("、")}</span> : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="max-w-[220px] px-3 py-4">
                    <div className="flex flex-wrap gap-1.5">{project.platforms.map((item) => <Tag key={item}>{item}</Tag>)}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-1.5">
                      {permissions.editProjects && project.markets.every((market) => visibleCountries.includes(market)) ? <Button className="h-7 px-2.5 text-xs" onClick={() => setEditing(project)} size="sm" type="button" variant="secondary">
                        编辑
                      </Button> : null}
                      <Button
                        className="h-7 gap-1 px-2.5 text-xs"
                        onClick={() => {
                          setCurrentProjectId(project.id);
                          router.push("/prompts?view=manage");
                        }}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        提示词
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing ? (
        <ProjectEditorDialog
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
          project={editing === "new" ? undefined : editing}
        />
      ) : null}
    </section>
  );
}

export function SettingsPage({ notify }: PageProps) {
  const { identity, visibleCountries } = useDashboard();
  // 从左上角「项目设置」跳过来时滚到项目区
  useEffect(() => {
    if (window.location.hash === "#projects") {
      document.getElementById("projects")?.scrollIntoView({ block: "start" });
    }
  }, []);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <div className="dashboard-toolbar">
        <h1 className="m-0 text-xl font-bold tracking-tight text-foreground">品牌与项目</h1>
      </div>
      <section className="rounded-lg border border-border bg-card px-6 py-4">
        <h2 className="m-0 text-base font-semibold">组织与可见范围</h2>
        <p className="mb-3 mt-1 text-xs text-muted-foreground">总部 → 区域 → 国家 · 当前演示身份：{identity.title}</p>
        <ul className="m-0 grid list-none gap-2 p-0 text-sm sm:grid-cols-2">
          {orgRegions.filter((region) => region.countries.some((country) => visibleCountries.includes(country))).map((region) => (
            <li key={region.id} className="rounded-md bg-muted/40 px-3 py-2"><strong>{region.name}</strong><span className="ml-2 text-muted-foreground">{region.countries.filter((country) => visibleCountries.includes(country)).join("、")}</span></li>
          ))}
        </ul>
      </section>
      <BrandInfoCard key={identity.id} notify={notify} />
      <ProjectsCard key={identity.id} />
    </div>
  );
}
