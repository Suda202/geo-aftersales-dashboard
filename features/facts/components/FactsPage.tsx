"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Pencil, Plus, Sparkles, Trash2, Upload, X } from "lucide-react";
import { Button, Card } from "@/ui";
import { cn } from "@/lib/utils";
import { SearchInput, SegmentPills } from "@/features/overview/components/primitives";
import { factClaims, type BrandFact } from "@/features/overview/data/perception.mock";
import { useDashboard } from "@/features/shared/providers/DashboardProvider";

// 品牌事实库（对齐 Peec Project settings → Facts）：概览「准确性」拿 AI 说法逐条和这里启用中的事实比对。
// 一行一条事实；可手动添加（一次最多 50 条）、CSV 批量上传、从官网起草；停用的事实保留但不参与核对。

type PageProps = { notify?: (message: string) => void };

/** 套餐允许同时启用的事实数（演示值） */
const ACTIVE_LIMIT = 30;
const ADD_LIMIT = 50;

const categories: BrandFact["category"][] = ["安装", "尺寸", "水箱", "温控", "出水", "净化", "滤芯成本", "售后", "规格"];

/** 「从官网起草」的演示建议：示例文字，未逐条核对官网，演示时不要当作 Bewinch 真实参数 */
const draftSuggestions: Omit<BrandFact, "id" | "active">[] = [
  { category: "规格", text: "G3 加热功率 2200 W，开机约 3 秒出热水", origin: "官网" },
  { category: "售后", text: "G3 滤芯更换提醒：机身屏幕显示滤芯剩余寿命", origin: "官网" },
  { category: "净化", text: "G3 RO 滤芯过滤精度 0.0001 微米", origin: "官网" },
];

const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

function nextId(facts: BrandFact[]) {
  const max = facts.reduce((n, f) => Math.max(n, Number(f.id.replace(/\D/g, "")) || 0), 0);
  return (offset: number) => `F${max + offset + 1}`;
}

/** 按行拆分、去空行、去掉与已有事实或本批重复的行 */
function splitNewFacts(text: string, existing: BrandFact[]) {
  const seen = new Set(existing.map((f) => normalize(f.text)));
  const fresh: string[] = [];
  let duplicate = 0;
  for (const line of text.split(/\r?\n/)) {
    const value = line.trim();
    if (!value) continue;
    const key = normalize(value);
    if (seen.has(key)) {
      duplicate += 1;
      continue;
    }
    seen.add(key);
    fresh.push(value);
  }
  return { fresh, duplicate };
}

/** CSV 只读第一列；支持双引号包裹含逗号的事实；第一行是表头（含「fact」或「事实」）时跳过 */
function readCsvFirstColumn(csv: string) {
  const rows = csv.split(/\r?\n/).map((line) => {
    const m = line.match(/^\s*"((?:[^"]|"")*)"/);
    return (m ? m[1].replace(/""/g, '"') : line.split(",")[0]).trim();
  });
  if (rows[0] && /fact|事实/i.test(rows[0])) rows.shift();
  return rows.filter(Boolean).join("\n");
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4" onClick={onClose}>
      <div
        aria-modal="true"
        className="w-full max-w-[560px] rounded-lg border border-border bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-base font-semibold text-foreground">{title}</h2>
          <button aria-label="关闭" className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60" onClick={onClose} type="button">
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AddFactsDialog({ onClose, notify }: { onClose: () => void; notify?: PageProps["notify"] }) {
  const { facts, setFacts } = useDashboard();
  const [mode, setMode] = useState<"manual" | "csv">("manual");
  const [category, setCategory] = useState<BrandFact["category"]>("规格");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const { fresh, duplicate } = useMemo(() => splitNewFacts(text, facts), [text, facts]);
  const activeNow = facts.filter((f) => f.active).length;
  const room = ACTIVE_LIMIT - activeNow;
  const overBatch = mode === "manual" && fresh.length > ADD_LIMIT;
  const overPlan = fresh.length > room;
  const blocked = fresh.length === 0 || overBatch || overPlan;

  function submit() {
    if (blocked) return;
    const id = nextId(facts);
    setFacts((cur) => [...cur, ...fresh.map((t, i): BrandFact => ({ id: id(i), category, text: t, origin: "手动添加", active: true }))]);
    notify?.(`已添加 ${fresh.length} 条事实${duplicate ? `，${duplicate} 条重复已跳过` : ""}；下一轮核对生效。`);
    onClose();
  }

  async function readFile(file: File) {
    setFileName(file.name);
    setText(readCsvFirstColumn(await file.text()));
  }

  return (
    <Modal onClose={onClose} title="添加事实">
      <div className="grid gap-4">
        <SegmentPills
          onChange={(v) => {
            setMode(v);
            setText("");
            setFileName("");
          }}
          options={[
            { value: "manual", label: "逐条输入" },
            { value: "csv", label: "CSV 批量上传" },
          ]}
          value={mode}
        />
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">分类</span>
          <select
            className="h-9 rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-primary/60"
            onChange={(e) => setCategory(e.target.value as BrandFact["category"])}
            value={category}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {mode === "manual" ? (
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">一行一条，一次最多 {ADD_LIMIT} 条；每条写一个能核对的事实</span>
            <textarea
              className="min-h-[140px] rounded-md border border-border bg-background px-3 py-2 text-sm leading-6 outline-none focus:border-primary/60"
              onChange={(e) => setText(e.target.value)}
              placeholder={"G3 保修期 2 年\nG3 支持 110V 与 220V 两种电压版本"}
              value={text}
            />
          </label>
        ) : (
          <div className="grid gap-2">
            <input accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} ref={fileRef} type="file" />
            <button
              className="grid place-items-center gap-1 rounded-md border border-dashed border-border bg-muted/20 px-4 py-6 text-xs text-muted-foreground hover:border-primary/50"
              onClick={() => fileRef.current?.click()}
              type="button"
            >
              <Upload size={16} />
              {fileName || "选择 CSV 文件：只读第一列，一行一条事实"}
            </button>
            {fresh.length > 0 ? (
              <div className="max-h-40 overflow-y-auto rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-xs leading-6">
                {fresh.map((t) => (
                  <div className="truncate" key={t}>
                    {t}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
        <p className={cn("m-0 text-[11px]", overBatch || overPlan ? "text-rose-600" : "text-muted-foreground")}>
          {overBatch
            ? `一次最多加 ${ADD_LIMIT} 条，当前 ${fresh.length} 条。`
            : overPlan
              ? `套餐最多同时启用 ${ACTIVE_LIMIT} 条，已启用 ${activeNow} 条，本次只剩 ${Math.max(room, 0)} 条空位；先停用不用的事实或减少条数。`
              : `将新增 ${fresh.length} 条${duplicate ? `，${duplicate} 条与已有事实或本批重复，会跳过` : ""}；启用 ${activeNow + fresh.length} / ${ACTIVE_LIMIT}。`}
        </p>
        <div className="flex justify-end gap-2">
          <Button className="h-8 px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">
            取消
          </Button>
          <Button className="h-8 px-3 text-xs" disabled={blocked} onClick={submit} size="sm" type="button">
            添加 {fresh.length || ""} 条
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function DraftDialog({ onClose, notify }: { onClose: () => void; notify?: PageProps["notify"] }) {
  const { facts, setFacts } = useDashboard();
  const pending = draftSuggestions.filter((s) => !facts.some((f) => normalize(f.text) === normalize(s.text)));
  const [picked, setPicked] = useState<string[]>(pending.map((s) => s.text));

  function submit() {
    const id = nextId(facts);
    const chosen = pending.filter((s) => picked.includes(s.text));
    setFacts((cur) => [...cur, ...chosen.map((s, i): BrandFact => ({ ...s, id: id(i), active: true }))]);
    notify?.(`已加入 ${chosen.length} 条官网事实。`);
    onClose();
  }

  return (
    <Modal onClose={onClose} title="从官网起草事实">
      <div className="grid gap-3">
        <p className="m-0 text-xs leading-5 text-muted-foreground">
          AI 读了品牌信息和官网 bewinch.com，起草了下面几条可核查的事实。逐条确认后才会加入事实库；不确定的先别勾，交品牌方确认。
        </p>
        {pending.length === 0 ? (
          <p className="m-0 rounded-md bg-muted/40 px-3 py-4 text-center text-xs text-muted-foreground">官网上能起草的事实都已在库里。</p>
        ) : (
          <div className="grid gap-1.5">
            {pending.map((s) => {
              const on = picked.includes(s.text);
              return (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border/60 px-3 py-2 text-xs hover:bg-muted/30" key={s.text}>
                  <input
                    checked={on}
                    className="mt-0.5"
                    onChange={() => setPicked((cur) => (on ? cur.filter((t) => t !== s.text) : [...cur, s.text]))}
                    type="checkbox"
                  />
                  <span className="w-14 shrink-0 text-muted-foreground">{s.category}</span>
                  <span className="leading-5">{s.text}</span>
                </label>
              );
            })}
          </div>
        )}
        <p className="m-0 text-[11px] text-muted-foreground">演示环境：起草结果为示例，未真实抓取官网。</p>
        <div className="flex justify-end gap-2">
          <Button className="h-8 px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">
            取消
          </Button>
          <Button className="h-8 px-3 text-xs" disabled={picked.length === 0 || pending.length === 0} onClick={submit} size="sm" type="button">
            加入选中的 {picked.length} 条
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function FactsPage({ notify }: PageProps) {
  const { facts, setFacts, currentProject } = useDashboard();
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState<"全部" | BrandFact["origin"]>("全部");
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [dialog, setDialog] = useState<"add" | "draft" | null>(null);

  const verdictCounts = useMemo(() => {
    const map = new Map<string, { supported: number; contradicted: number }>();
    for (const c of factClaims) {
      if (!c.factId) continue;
      const row = map.get(c.factId) ?? { supported: 0, contradicted: 0 };
      if (c.verdict === "支持") row.supported += 1;
      if (c.verdict === "矛盾") row.contradicted += 1;
      map.set(c.factId, row);
    }
    return map;
  }, []);

  const rows = facts.filter(
    (f) => (origin === "全部" || f.origin === origin) && (!query.trim() || `${f.id} ${f.category} ${f.text}`.toLowerCase().includes(query.trim().toLowerCase()))
  );
  const activeCount = facts.filter((f) => f.active).length;
  const allSelected = rows.length > 0 && rows.every((f) => selected.includes(f.id));

  function setActive(ids: string[], active: boolean) {
    const turningOn = facts.filter((f) => ids.includes(f.id) && !f.active).length;
    if (active && activeCount + turningOn > ACTIVE_LIMIT) {
      notify?.(`套餐最多同时启用 ${ACTIVE_LIMIT} 条，先停用不用的事实。`);
      return;
    }
    setFacts((cur) => cur.map((f) => (ids.includes(f.id) ? { ...f, active } : f)));
    notify?.(`${ids.length} 条事实已${active ? "启用" : "停用"}，下一轮核对生效。`);
    setSelected([]);
  }

  function saveEdit() {
    if (!editing) return;
    const text = editing.text.trim();
    const old = facts.find((f) => f.id === editing.id);
    if (text && old && text !== old.text) {
      setFacts((cur) => cur.map((f) => (f.id === editing.id ? { ...f, text, edited: true } : f)));
      notify?.(`事实 ${editing.id} 已更新，下一轮核对按新内容比对。`);
    }
    setEditing(null);
  }

  function remove(ids: string[]) {
    setFacts((cur) => cur.filter((f) => !ids.includes(f.id)));
    notify?.(`已删除 ${ids.length} 条事实；之后的说法不再和它们比对。`);
    setSelected((cur) => cur.filter((id) => !ids.includes(id)));
    setConfirmDelete(null);
  }

  return (
    <div className="mx-auto grid max-w-[1120px] gap-5 pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-xl font-bold tracking-tight text-foreground">品牌事实</h1>
          <p className="m-0 mt-2 max-w-[720px] text-sm leading-6 text-muted-foreground">
            品牌自己声明的可核查事实，按项目维护（当前：{currentProject.name}）。概览「准确性」把 AI 回答里的说法逐条和启用中的事实比对，判为支持、矛盾或未覆盖；事实库没写到的说法不会给判定。
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button className="h-9 gap-1.5 px-3 text-xs" onClick={() => setDialog("draft")} size="sm" type="button" variant="secondary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            从官网起草
          </Button>
          <Button className="h-9 gap-1.5 px-3 text-xs" onClick={() => setDialog("add")} size="sm" type="button">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            添加事实
          </Button>
        </div>
      </div>

      <Card className="rounded-lg border border-border/70 bg-card px-5 py-3 text-xs text-muted-foreground shadow-none">
        先补官网上没写清、买家又会拿来决策的事实：价格与滤芯年费、规格参数、电压版本、保修与退换条款、认证。只有启用中的事实计入套餐额度（{activeCount} / {ACTIVE_LIMIT}），过时的事实停用即可，不必删除。
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentPills
            onChange={setOrigin}
            options={[
              { value: "全部", label: "全部来源" },
              { value: "官网", label: "官网" },
              { value: "手动添加", label: "手动添加" },
            ]}
            value={origin}
          />
          {selected.length > 0 ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">已选 {selected.length} 条</span>
              <Button className="h-7 px-2.5 text-xs" onClick={() => setActive(selected, true)} size="sm" type="button" variant="secondary">
                启用
              </Button>
              <Button className="h-7 px-2.5 text-xs" onClick={() => setActive(selected, false)} size="sm" type="button" variant="secondary">
                停用
              </Button>
              <Button className="h-7 px-2.5 text-xs text-rose-600" onClick={() => setConfirmDelete(selected)} size="sm" type="button" variant="secondary">
                删除
              </Button>
            </div>
          ) : null}
        </div>
        <SearchInput onChange={setQuery} placeholder="搜索事实" value={query} />
      </div>

      <Card className="overflow-hidden rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="grid grid-cols-[32px_52px_80px_minmax(0,1fr)_76px_56px_56px_80px_64px] items-center gap-3 border-b border-border/60 bg-muted/20 px-5 py-2.5 text-[11px] font-medium text-muted-foreground">
          <input aria-label="全选" checked={allSelected} onChange={() => setSelected(allSelected ? [] : rows.map((f) => f.id))} type="checkbox" />
          <span>编号</span>
          <span>分类</span>
          <span>事实</span>
          <span>来源</span>
          <span className="text-right">支持</span>
          <span className="text-right">矛盾</span>
          <span className="text-right">状态</span>
          <span />
        </div>
        {rows.length === 0 ? (
          <p className="m-0 px-5 py-8 text-center text-xs text-muted-foreground">{facts.length === 0 ? "还没有事实。没有事实，准确性就无从核对；先添加或从官网起草。" : "没有符合条件的事实。"}</p>
        ) : null}
        {rows.map((f) => {
          const counts = verdictCounts.get(f.id);
          const isEditing = editing?.id === f.id;
          return (
            <div
              className="grid grid-cols-[32px_52px_80px_minmax(0,1fr)_76px_56px_56px_80px_64px] items-center gap-3 border-b border-border/50 px-5 py-2.5 text-xs last:border-b-0"
              key={f.id}
            >
              <input
                aria-label={`选择 ${f.id}`}
                checked={selected.includes(f.id)}
                onChange={() => setSelected((cur) => (cur.includes(f.id) ? cur.filter((x) => x !== f.id) : [...cur, f.id]))}
                type="checkbox"
              />
              <span className="tabular-nums text-muted-foreground">{f.id}</span>
              <span className="truncate">{f.category}</span>
              {isEditing ? (
                <span className="flex items-center gap-1.5">
                  <input
                    autoFocus
                    className="h-8 min-w-0 flex-1 rounded-md border border-primary/60 bg-background px-2 text-xs outline-none"
                    onChange={(e) => setEditing({ id: f.id, text: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveEdit();
                      if (e.key === "Escape") setEditing(null);
                    }}
                    value={editing.text}
                  />
                  <button aria-label="保存" className="grid h-7 w-7 place-items-center rounded-md text-primary hover:bg-primary/10" onClick={saveEdit} type="button">
                    <Check size={14} />
                  </button>
                </span>
              ) : (
                <span className={cn("flex min-w-0 items-center gap-1.5", !f.active && "text-muted-foreground")}>
                  <span className="truncate" title={f.text}>
                    {f.text}
                  </span>
                  {f.edited ? <span className="shrink-0 rounded border border-border px-1 text-[10px] text-muted-foreground">已编辑</span> : null}
                </span>
              )}
              <span className="truncate text-[11px] text-muted-foreground">{f.origin}</span>
              <span className="text-right tabular-nums">{counts?.supported || <span className="text-muted-foreground/50">–</span>}</span>
              <span className={cn("text-right tabular-nums", counts && counts.contradicted > 0 && "font-semibold text-rose-600")}>
                {counts?.contradicted || <span className="text-muted-foreground/50">–</span>}
              </span>
              <span className="flex justify-end">
                <button
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    f.active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-border bg-muted text-muted-foreground"
                  )}
                  onClick={() => setActive([f.id], !f.active)}
                  type="button"
                >
                  {f.active ? "启用中" : "已停用"}
                </button>
              </span>
              <span className="flex justify-end gap-0.5">
                <button
                  aria-label={`编辑 ${f.id}`}
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  onClick={() => setEditing({ id: f.id, text: f.text })}
                  type="button"
                >
                  <Pencil size={13} />
                </button>
                <button
                  aria-label={`删除 ${f.id}`}
                  className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                  onClick={() => setConfirmDelete([f.id])}
                  type="button"
                >
                  <Trash2 size={13} />
                </button>
              </span>
            </div>
          );
        })}
      </Card>
      <p className="m-0 text-[11px] text-muted-foreground">支持 / 矛盾：上一轮核对里，以这条事实为依据判出的说法条数。删除事实后，说法不再和它比对；只想暂时不用，选停用。</p>

      {dialog === "add" ? <AddFactsDialog notify={notify} onClose={() => setDialog(null)} /> : null}
      {dialog === "draft" ? <DraftDialog notify={notify} onClose={() => setDialog(null)} /> : null}
      {confirmDelete ? (
        <Modal onClose={() => setConfirmDelete(null)} title={`删除 ${confirmDelete.length} 条事实？`}>
          <p className="m-0 text-xs leading-5 text-muted-foreground">
            删除后无法恢复，之后的说法不再和这些事实比对：{confirmDelete.join("、")}。只想暂时不用的话，停用即可保留记录。
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button className="h-8 px-3 text-xs" onClick={() => setConfirmDelete(null)} size="sm" type="button" variant="secondary">
              取消
            </Button>
            <Button className="h-8 bg-rose-600 px-3 text-xs text-white hover:bg-rose-700" onClick={() => remove(confirmDelete)} size="sm" type="button">
              删除
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
