"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ExternalLink, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import type { EvidenceSource } from "@/features/overview/data/perception.mock";

export function useClaimDrawer() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  return {
    selectedId,
    open: (id: string, trigger: HTMLElement) => {
      opener.current = trigger;
      setSelectedId(id);
    },
    close: () => setSelectedId(null),
    returnFocus: () => {
      const target = opener.current?.isConnected ? opener.current : document.querySelector<HTMLElement>("[data-claim-focus-fallback]");
      target?.focus();
    },
  };
}

export function ClaimDrawer({ title, label, children, onClose, returnFocus }: {
  title: string;
  label: string;
  children: ReactNode;
  onClose: () => void;
  returnFocus: () => void;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[820px] flex-col border-l border-border bg-background shadow-2xl" onCloseAutoFocus={(e) => { e.preventDefault(); returnFocus(); }}>
          <header className="flex items-center justify-between gap-3 border-b border-border/70 bg-card px-4 py-3 sm:px-6">
            <Dialog.Title className="m-0 text-sm font-semibold">{title}</Dialog.Title>
            <Dialog.Close aria-label="关闭详情" className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95"><X size={17} /></Dialog.Close>
          </header>
          <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <Dialog.Description className="m-0 break-words text-lg font-semibold tracking-tight">{label}</Dialog.Description>
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function EvidenceMeta({ platform, region, prompt }: { platform: string; region: string; prompt: string }) {
  return <p className="m-0 break-words text-xs leading-5 text-muted-foreground"><span className="font-medium text-foreground">{platform}</span> · {region}{prompt && <> · 提示词「{prompt}」</>}</p>;
}

export function AnswerSources({ sources }: { sources: EvidenceSource[] }) {
  const pages = [...new Map(sources.map((source) => [source.url, source])).values()];
  return (
    <div className="grid gap-1.5">
      <p className="m-0 text-xs font-medium text-muted-foreground">回答引用</p>
      {pages.length ? pages.map(({ host, title, url }) => (
        <a className="flex min-w-0 items-start gap-1 text-xs leading-5 text-primary hover:underline" href={url} key={url} rel="noreferrer" target="_blank">
          <span className="break-all">{title && title !== `${host} -` ? title : url}</span><ExternalLink className="mt-1 shrink-0" size={11} />
        </a>
      )) : <p className="m-0 text-xs text-muted-foreground">这条回答没有引用来源</p>}
    </div>
  );
}
