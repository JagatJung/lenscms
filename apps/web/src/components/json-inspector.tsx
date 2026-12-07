import type { JsonValue } from "@lens-cms/core";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

interface JsonInspectorProps {
  title: string;
  data: JsonValue;
  defaultOpen?: boolean;
  badge?: string;
}

export function JsonInspector({
  title,
  data,
  defaultOpen = false,
  badge,
}: JsonInspectorProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-md border border-slate-800 bg-slate-950/70">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900/60"
      >
        <span className="flex items-center gap-1.5">
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          {title}
        </span>
        {badge ? (
          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300">
            {badge}
          </span>
        ) : null}
      </button>
      {open ? (
        <pre className="max-h-60 overflow-auto border-t border-slate-800 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
          {JSON.stringify(data, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
