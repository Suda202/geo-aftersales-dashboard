"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/ui";
import { cn } from "@/lib/utils";
import { ga4Account, ga4Events, ga4Properties, ga4Scope, type Ga4Connection } from "../data/ga4.mock";

type Step = "authorize" | "property";

const steps: { key: Step; label: string }[] = [
  { key: "authorize", label: "Google 授权" },
  { key: "property", label: "选择媒体资源" },
];

const primaryButton = "h-8 bg-foreground px-3 text-xs text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground";

export function Ga4ConnectDialog({
  initialStep = "authorize",
  currentPropertyId,
  onClose,
  onConnected,
}: {
  /** 已授权后更换媒体资源时，从第二步开始 */
  initialStep?: Step;
  currentPropertyId?: string;
  onClose: () => void;
  onConnected: (connection: Ga4Connection) => void;
}) {
  const [step, setStep] = useState<Step>(initialStep);
  const [authorizing, setAuthorizing] = useState(false);
  const [propertyId, setPropertyId] = useState(currentPropertyId ?? ga4Properties.find((p) => p.stream)?.id ?? "");
  const dialogRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const property = ga4Properties.find((p) => p.id === propertyId);
  const keyEvents = ga4Events.filter((event) => event.keyEvent);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer.current);
    };
  }, [onClose]);

  useEffect(() => {
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [step]);

  function authorize() {
    setAuthorizing(true);
    timer.current = window.setTimeout(() => {
      setAuthorizing(false);
      setStep("property");
    }, 900);
  }

  function connect() {
    if (!property?.stream) return;
    onConnected({
      propertyId: property.id,
      propertyName: property.name,
      streamName: property.stream.name,
      measurementId: property.stream.measurementId,
      accountEmail: ga4Account.email,
      connectedAt: new Date().toISOString(),
      syncedAt: null,
    });
  }

  const stepIndex = steps.findIndex((s) => s.key === step);

  return (
    <div aria-labelledby="ga4-connect-title" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center px-4" role="dialog">
      <button aria-label="关闭连接窗口背景" className="absolute inset-0 cursor-default bg-black/35" onClick={onClose} tabIndex={-1} type="button" />
      <div ref={dialogRef} className="relative flex max-h-[90vh] w-full max-w-[520px] flex-col rounded-lg border border-border bg-card shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
          <div className="grid gap-2">
            <h2 id="ga4-connect-title" className="m-0 text-base font-semibold text-foreground">连接 Google Analytics 4</h2>
            <ol className="m-0 flex list-none items-center gap-2 p-0 text-[11px] text-muted-foreground">
              {steps.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2" aria-current={s.key === step ? "step" : undefined}>
                  <span className={cn("grid h-4 w-4 place-items-center rounded-full border text-[10px] tabular-nums", i < stepIndex ? "border-foreground bg-foreground text-background" : i === stepIndex ? "border-foreground text-foreground" : "border-border")}>
                    {i < stepIndex ? <Check size={10} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn(i === stepIndex && "font-medium text-foreground")}>{s.label}</span>
                  {i < steps.length - 1 && <span aria-hidden="true" className="h-px w-5 bg-border" />}
                </li>
              ))}
            </ol>
          </div>
          <button aria-label="关闭" className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted active:scale-[0.96]" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </header>

        <div className="grid min-h-0 gap-4 overflow-y-auto px-5 py-5 text-xs">
          {step === "authorize" ? (
            <>
              <p className="m-0 leading-5 text-muted-foreground">用有该媒体资源查看权限的 Google 账号登录。只读取报表，不改 GA4 里的任何设置。</p>
              <div className="grid gap-3 rounded-md border border-border p-4">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-muted text-xs font-semibold">B</span>
                  <div>
                    <p className="m-0 font-medium text-foreground">{ga4Account.name}</p>
                    <p className="m-0 text-muted-foreground">{ga4Account.email}</p>
                  </div>
                </div>
                <div className="border-t border-border/60 pt-3">
                  <p className="m-0 font-medium text-foreground">申请的权限</p>
                  <p className="m-0 mt-1 text-muted-foreground">查看你的 Google Analytics 数据（只读）</p>
                  <code className="mt-1 block break-all text-[11px] text-muted-foreground">{ga4Scope}</code>
                </div>
              </div>
            </>
          ) : (
            <>
              <fieldset className="m-0 grid gap-2 border-0 p-0">
                <legend className="mb-2 p-0 text-muted-foreground">每个项目连接一个 GA4 媒体资源，只读取它的网站数据流。</legend>
                {ga4Properties.map((p, i) => {
                  const disabled = !p.stream;
                  return (
                    <label key={p.id} className={cn("flex items-start gap-3 rounded-md border p-3", disabled ? "cursor-not-allowed border-border/60 opacity-60" : "cursor-pointer hover:bg-muted/40", propertyId === p.id ? "border-foreground" : "border-border")}>
                      <input
                        data-autofocus={i === 0 ? "" : undefined}
                        checked={propertyId === p.id}
                        className="mt-0.5 accent-foreground"
                        disabled={disabled}
                        name="ga4-property"
                        onChange={() => setPropertyId(p.id)}
                        type="radio"
                        value={p.id}
                      />
                      <span className="grid gap-0.5">
                        <span className="font-medium text-foreground">{p.name}</span>
                        <span className="text-muted-foreground">账号 {p.account} · 媒体资源 ID {p.id}</span>
                        <span className="text-muted-foreground">{p.stream ? `网站数据流 ${p.stream.name} · ${p.stream.measurementId}` : "没有网站数据流，不能连接"}</span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>
              {property?.stream && (
                <div className="grid gap-2 rounded-md bg-muted/40 p-3">
                  <p className="m-0 font-medium text-foreground">这个媒体资源里的关键事件</p>
                  <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                    {keyEvents.map((event) => (
                      <li key={event.name} className="rounded border border-border bg-card px-2 py-0.5">
                        {event.label} <span className="text-muted-foreground">{event.name}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="m-0 leading-5 text-muted-foreground">转化按这些关键事件统计；购买收入来自 purchase 事件。要改口径，在 GA4 里调整关键事件。</p>
                </div>
              )}
            </>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-border/60 px-5 py-3">
          <Button className="h-8 px-3 text-xs" onClick={onClose} size="sm" type="button" variant="secondary">取消</Button>
          {step === "authorize" ? (
            <Button data-autofocus="" className={primaryButton} disabled={authorizing} onClick={authorize} size="sm" type="button">
              {authorizing ? <><Loader2 aria-hidden="true" className="mr-1.5 animate-spin" size={13} />等待 Google 授权</> : "用 Google 账号授权"}
            </Button>
          ) : (
            <Button className={primaryButton} disabled={!property?.stream} onClick={connect} size="sm" type="button">连接并导入数据</Button>
          )}
        </footer>
      </div>
    </div>
  );
}
