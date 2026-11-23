"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { ALIAS_SEPARATOR, splitAliases } from "@/lib/aliases";
import { cn } from "@/lib/utils";

/**
 * 别名输入：标签 + 输入框。一次可粘贴多个，输入里出现逗号（中英文）、顿号或换行就自动拆成标签；
 * 回车或失焦时把剩下的一段也加进去。重复的、含品牌名的写法（用品牌名就能识别）自动跳过并提示。
 */
export function AliasInput({
  brandName,
  values,
  onChange,
  placeholder = "中文名、本地语言名、缩写；多个用逗号或顿号隔开",
  className,
}: {
  brandName: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  function commit(input: string) {
    const { aliases, duplicate, redundant } = splitAliases(input, brandName, values);
    if (aliases.length) onChange([...values, ...aliases]);
    setNote(
      [redundant ? `${redundant} 个含品牌名，用品牌名就能识别，已跳过` : "", duplicate ? `${duplicate} 个重复，已跳过` : ""]
        .filter(Boolean)
        .join("；"),
    );
  }

  function change(value: string) {
    const parts = value.split(ALIAS_SEPARATOR);
    if (parts.length < 2) {
      setText(value);
      return;
    }
    const rest = parts.pop() ?? "";
    commit(parts.join(","));
    setText(rest.trimStart());
  }

  function flush() {
    if (!text.trim()) return;
    commit(text);
    setText("");
  }

  return (
    <div className={cn("grid gap-1", className)}>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1.5 focus-within:border-primary/60">
        {values.map((alias, index) => (
          <span className="inline-flex h-6 items-center gap-1 rounded bg-muted px-1.5 text-xs text-foreground" key={`${alias}-${index}`}>
            {alias}
            <button
              aria-label={`删除别名${alias}`}
              className="grid h-4 w-4 place-items-center rounded text-muted-foreground hover:text-destructive"
              onClick={() => onChange(values.filter((_, i) => i !== index))}
              type="button"
            >
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          className="h-6 min-w-[160px] flex-1 bg-transparent px-1 text-xs outline-none placeholder:text-muted-foreground/70"
          onBlur={flush}
          onChange={(event) => change(event.target.value)}
          onPaste={(event) => {
            // 单行输入框粘贴时会吞掉换行，这里直接读剪贴板，按分隔符拆
            const pasted = event.clipboardData.getData("text");
            if (!ALIAS_SEPARATOR.test(pasted)) return;
            event.preventDefault();
            commit(text + pasted);
            setText("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              flush();
            } else if (event.key === "Backspace" && !text && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          placeholder={values.length ? "" : placeholder}
          value={text}
        />
      </div>
      {note ? <p className="m-0 text-[11px] text-muted-foreground">{note}</p> : null}
    </div>
  );
}
