import type { JsonValue } from "@lens-cms/core";
import { Check, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { useState } from "react";

interface JsonInspectorProps {
  title: string;
  data: JsonValue;
  defaultOpen?: boolean;
  highlightKeys?: ReadonlySet<string>;
}

export function JsonInspector({
  title,
  data,
  defaultOpen = false,
  highlightKeys,
}: JsonInspectorProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);

  const formatted = JSON.stringify(data, null, 2);

  const handleCopy = async (): Promise<void> => {
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-[2px] border border-[#2d333b] bg-[#1e2127] text-[#e6edf3]">
      <div className="flex items-center justify-between border-b border-[#2d333b] px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-1.5 text-left font-mono text-[11px] font-medium text-[#e6edf3] hover:text-white"
        >
          {open ? <ChevronDown className="h-3.5 w-3.5 text-[#8b949e]" /> : <ChevronRight className="h-3.5 w-3.5 text-[#8b949e]" />}
          <span className="truncate">{title}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-[2px] border border-[#3d444d] bg-[#282c34] px-1.5 py-0.5 font-mono text-[10px] text-[#e6edf3] hover:bg-[#323842]"
        >
          {copied ? <Check className="h-3 w-3 text-[#4ade80]" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {open ? (
        <pre className="max-h-60 overflow-auto p-2.5 font-mono text-[12px] leading-relaxed">
          {formatted.split("\n").map((line, idx) => {
            const keyMatch = /^\s*"([^"]+)":/.exec(line);
            const isHighlighted = keyMatch?.[1] !== undefined && highlightKeys?.has(keyMatch[1]);
            return (
              <div
                key={idx}
                className={
                  isHighlighted
                    ? "-mx-2.5 border-l-2 border-[#0972d3] bg-[#263241] px-2 text-[#79c0ff]"
                    : undefined
                }
              >
                {line}
              </div>
            );
          })}
        </pre>
      ) : null}
    </div>
  );
}
