"use client";

import { useState } from "react";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 font-mono text-xs text-muted transition-colors hover:border-muted/60 hover:text-foreground"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
