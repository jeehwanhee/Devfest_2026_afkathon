"use client";

import { useState } from "react";

export type CopyStatus = "idle" | "done" | "manual";

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to textarea fallback for headless or restricted contexts.
  }

  try {
    if (typeof document === "undefined") return false;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export interface CopyButtonProps {
  text: string;
  label: string;
  primary?: boolean;
  onCopied?: (status: Exclude<CopyStatus, "idle">) => void;
  className?: string;
}

export default function CopyButton({ text, label, primary = false, onCopied, className }: CopyButtonProps) {
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await copyTextSafe(text);
      onCopied?.(ok ? "done" : "manual");
    } finally {
      setBusy(false);
    }
  }

  const classes = [primary ? "primary" : "", className ?? ""].filter(Boolean).join(" ") || undefined;

  return (
    <button type="button" className={classes} onClick={handleClick} disabled={busy}>
      {label}
    </button>
  );
}
