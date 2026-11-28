"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Paperclip, FileText, LoaderCircle, X } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/api";
import { userMessage } from "@/lib/errors";

export type ChatAttachment = { id: string; file: File; text: string };
const extracted = z.object({ text: z.string().min(1).max(6000) });
const ACCEPT = ".txt,.csv,.md,.json,.png,.jpg,.jpeg,.webp";

function FilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const preview = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setUrl(preview));
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(preview); };
  }, [file]);
  return url ? <Image src={url} alt="" width={36} height={36} unoptimized className="size-9 rounded-lg object-cover" /> : <span className="rounded-lg bg-violet-soft p-2 text-violet"><FileText className="size-5" aria-hidden="true" /></span>;
}

export function AttachmentPicker({ attachments, onAdd, onRemove, onBusyChange, disabled = false }: {
  attachments: ChatAttachment[];
  onAdd: (attachment: ChatAttachment) => void;
  onRemove: (id: string) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  async function pick(files: File[]) {
    if (!files.length || reading) return;
    setError("");
    if (files.length + attachments.length > 3) { setError("Attach up to 3 files per message."); return; }
    setReading(true); onBusyChange(true);
    try {
      for (const file of files) {
        if (!file.size || file.size > 5 * 1024 * 1024) throw new Error("Choose a non-empty file up to 5 MB.");
        const data = new FormData(); data.append("file", file);
        const result = extracted.parse(await api.post<unknown>("/assistant/attachments", data, { "Idempotency-Key": crypto.randomUUID() }));
        onAdd({ id: crypto.randomUUID(), file, text: result.text });
      }
    } catch (cause) { setError(userMessage(cause, "Could not read this file. Try again.")); }
    finally { setReading(false); onBusyChange(false); }
  }
  return <div className="min-w-0">
    <input ref={input} type="file" multiple accept={ACCEPT} hidden aria-label="Choose files or images" disabled={disabled || reading} onChange={event => { void pick(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
    <button type="button" onClick={() => input.current?.click()} disabled={disabled || reading || attachments.length >= 3} title="Text, CSV, Markdown, JSON, PNG, JPEG or WebP · up to 5 MB each. Images contribute extracted text." aria-label="Attach files or images" className="flex size-8 items-center justify-center border border-foreground/10 text-muted-foreground transition-colors hover:bg-violet-soft hover:text-violet disabled:opacity-40">
      {reading ? <LoaderCircle className="size-4 animate-spin" aria-label="Reading attachment" /> : <Paperclip className="size-4" aria-hidden="true" />}
    </button>
    {(attachments.length > 0 || reading || error) && <div className="absolute bottom-full left-4 right-4 mb-3 flex flex-wrap gap-2 rounded-[16px] border border-border bg-surface p-3 shadow-lg" aria-label="Attached files">
      {attachments.map(attachment => <div key={attachment.id} className="flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-border bg-card p-2">
        <FilePreview file={attachment.file} />
        <span className="min-w-0"><span className="block max-w-40 truncate text-xs font-medium">{attachment.file.name}</span><span className="text-[10px] text-muted-foreground">{attachment.file.type.startsWith("image/") ? "Image text" : "File text"} · {Math.ceil(attachment.file.size / 1024)} KB</span></span>
        <button type="button" disabled={disabled} onClick={() => onRemove(attachment.id)} aria-label={`Remove ${attachment.file.name}`} className="p-1 text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>
      </div>)}
      {reading && <p role="status" className="w-full text-xs text-muted-foreground">Reading attachment…</p>}
      {error && <p role="alert" className="w-full text-xs text-danger">{error}</p>}
    </div>}
  </div>;
}
