"use client";

import { MoreHorizontal, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@/ui";
import { personas as seedPersonas, type Persona } from "@/features/shared/data/personas";

type PageProps = {
  notify?: (message: string) => void;
};

type Draft = Pick<Persona, "name" | "demographics" | "occupation" | "behavior">;

const emptyDraft: Draft = { name: "", demographics: "", occupation: "", behavior: "" };

const fields: { key: keyof Draft; label: string; placeholder: string }[] = [
  { key: "name", label: "名称", placeholder: "例如：小户型公寓住户" },
  { key: "demographics", label: "人群特征", placeholder: "年龄、家庭结构，例如：25–40 岁 · 独居或二人户" },
  { key: "occupation", label: "职业", placeholder: "例如：城市白领" },
  { key: "behavior", label: "行为与偏好", placeholder: "购买时关注什么，例如：台面空间有限 · 偏好浅机身" },
];

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`;
}

function RowMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handle(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handle);
    return () => document.removeEventListener("pointerdown", handle);
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        aria-label="更多操作"
        className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <MoreHorizontal size={15} />
      </button>
      {open ? (
        <div className="absolute right-0 top-[calc(100%+4px)] z-30 w-32 overflow-hidden rounded-md border border-border/80 bg-popover p-1 text-left shadow-xl shadow-slate-950/10">
          <button
            className="flex h-8 w-full items-center gap-2 rounded px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            type="button"
          >
            <Pencil size={13} />
            编辑
          </button>
          <button
            className="flex h-8 w-full items-center gap-2 rounded px-2.5 text-xs text-red-600 transition-colors hover:bg-red-50"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            type="button"
          >
            <Trash2 size={13} />
            删除
          </button>
        </div>
      ) : null}
    </div>
  );
}

function PersonaDialog({
  title,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  initial: Draft;
  onClose: () => void;
  onSubmit: (draft: Draft) => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const valid = draft.name.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4" onClick={onClose}>
      <div
        aria-modal="true"
        className="w-full max-w-[480px] rounded-lg border border-border bg-card p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="m-0 text-base font-semibold text-foreground">{title}</h2>
          <button
            aria-label="关闭"
            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted/60"
            onClick={onClose}
            type="button"
          >
            <X size={15} />
          </button>
        </div>
        <div className="grid gap-3">
          {fields.map((field) => (
            <label className="grid gap-1.5 text-xs" key={field.key}>
              <span className="font-medium text-foreground">{field.label}</span>
              <input
                className="h-9 rounded-md border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary"
                onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                placeholder={field.placeholder}
                value={draft[field.key]}
              />
            </label>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={onClose} variant="outline">
            取消
          </Button>
          <Button disabled={!valid} onClick={() => onSubmit({ ...draft, name: draft.name.trim() })}>
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PersonasPage({ notify }: PageProps) {
  const [rows, setRows] = useState<Persona[]>(seedPersonas);
  const [dialog, setDialog] = useState<{ mode: "create" } | { mode: "edit"; id: string } | null>(null);

  const editing = dialog?.mode === "edit" ? rows.find((row) => row.id === dialog.id) : undefined;

  function save(draft: Draft) {
    if (dialog?.mode === "edit") {
      setRows((prev) => prev.map((row) => (row.id === dialog.id ? { ...row, ...draft, lastEdited: today() } : row)));
      notify?.("用户画像已更新");
    } else {
      setRows((prev) => [...prev, { ...draft, id: `persona-${Date.now()}`, promptCount: 0, lastEdited: today() }]);
      notify?.("用户画像已创建");
    }
    setDialog(null);
  }

  return (
    <div className="grid gap-5">
      <div className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-xl font-semibold text-foreground">用户画像</h1>
          <p className="mb-0 mt-1 text-sm text-muted-foreground">创建目标买家画像并加入提示词，跟踪画像维度的表现</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => notify?.("请先选择画像，再添加到提示词")} variant="outline">
            <UserPlus size={14} />
            添加到提示词
          </Button>
          <Button onClick={() => setDialog({ mode: "create" })}>
            <Plus size={14} />
            新建
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden rounded-lg border border-border/70 bg-card p-0 shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/60 bg-muted/20 text-[11px] text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">名称</th>
                <th className="px-4 py-3 text-left font-medium">人群特征</th>
                <th className="px-4 py-3 text-left font-medium">职业</th>
                <th className="px-4 py-3 text-left font-medium">行为</th>
                <th className="px-4 py-3 text-right font-medium">提示词数</th>
                <th className="px-4 py-3 text-left font-medium">最近编辑</th>
                <th className="w-12 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr className="border-b border-border/50 last:border-b-0 hover:bg-muted/20" key={row.id}>
                  <td className="px-4 py-3 font-medium text-foreground">{row.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.demographics}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.occupation}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.behavior}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-foreground">{row.promptCount}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{row.lastEdited}</td>
                  <td className="px-4 py-3 text-right">
                    <RowMenu
                      onDelete={() => {
                        setRows((prev) => prev.filter((r) => r.id !== row.id));
                        notify?.(`已删除用户画像「${row.name}」`);
                      }}
                      onEdit={() => setDialog({ mode: "edit", id: row.id })}
                    />
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td className="px-4 py-10 text-center text-muted-foreground" colSpan={7}>
                    还没有用户画像，点右上角「新建」创建第一个
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      {dialog ? (
        <PersonaDialog
          initial={editing ? { name: editing.name, demographics: editing.demographics, occupation: editing.occupation, behavior: editing.behavior } : emptyDraft}
          onClose={() => setDialog(null)}
          onSubmit={save}
          title={dialog.mode === "edit" ? "编辑用户画像" : "新建用户画像"}
        />
      ) : null}
    </div>
  );
}
