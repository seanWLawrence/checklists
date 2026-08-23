"use client";

import type { ReactNode } from "react";
import { useState } from "react";

import { Button } from "@/components/button";

const LOG_CONTENT_COLLAPSE_THRESHOLD = 3_000;
const COPY_SUCCESS_DURATION_MS = 2_000;

export const CollapsibleLogContent: React.FC<{
  content: string;
  label: string;
  children: ReactNode;
}> = ({ content, label, children }) => {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  if (content.length <= LOG_CONTENT_COLLAPSE_THRESHOLD) {
    return children;
  }

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), COPY_SUCCESS_DURATION_MS);
    } catch {
      setCopyState("error");
    }
  };

  return (
    <details className="relative rounded-md border border-zinc-200 px-3 py-2 dark:border-zinc-800">
      <summary className="cursor-pointer pr-14 text-sm text-zinc-700 dark:text-zinc-200">
        Show {label} ({content.length.toLocaleString()} characters)
      </summary>

      <div className="absolute right-2 top-2">
        <Button
          type="button"
          variant="outline"
          className="px-2 py-1 text-xs"
          onClick={() => void copyContent()}
        >
          {copyState === "copied" ? "Copied!" : "Copy"}
        </Button>
      </div>

      {copyState === "error" && (
        <p className="pt-2 text-xs text-rose-600" role="status">
          Couldn&apos;t copy. Please select the text and copy it manually.
        </p>
      )}

      <div className="pt-3">{children}</div>
    </details>
  );
};
