import { generateArtifacts } from "@lens-cms/core";
import { Check, Copy, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useWorkspaceStore } from "../store/workspace-store.js";

interface SdkDrawerProps {
  onClose: () => void;
}

type SdkTab = "ts" | "zod" | "sdk";

export function SdkDrawer({ onClose }: SdkDrawerProps) {
  const collectionName = useWorkspaceStore((s) => s.collectionName);
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);

  const [tab, setTab] = useState<SdkTab>("ts");
  const [copied, setCopied] = useState(false);

  const artifacts = useMemo(
    () => generateArtifacts(collectionName, v1Schema, steps),
    [collectionName, v1Schema, steps]
  );

  const code =
    tab === "ts"
      ? artifacts.tsInterfaces
      : tab === "zod"
        ? artifacts.zodSchemas
        : artifacts.fetchClientSdk;

  const handleCopy = async (): Promise<void> => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-100">Live Type-Safe SDK & Contract Export</h3>
        <button type="button" onClick={onClose} aria-label="Close SDK drawer" className="text-slate-400 hover:text-slate-200">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-2">
        <div className="flex gap-1.5">
          {(
            [
              ["ts", "TypeScript Interfaces"],
              ["zod", "Zod Schemas"],
              ["sdk", "Fetch Client SDK"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                tab === id ? "bg-indigo-600 text-white" : "bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-200">
        {code}
      </pre>
    </aside>
  );
}
