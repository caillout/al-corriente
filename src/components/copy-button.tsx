"use client";

import { useState } from "react";
import { btn, cx } from "@/components/ui";

export function CopyButton({ text, label = "Copiar link", className = "" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={cx(btn.secondary, className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copia el link:", text);
        }
      }}
    >
      <span aria-live="polite">{copied ? "¡Copiado! ✓" : label}</span>
    </button>
  );
}
