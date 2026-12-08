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

  const lines = code.split("\n");

  const handleCopy = async (): Promise<void> => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-[#d5dbdb] bg-white">
      <div className="flex h-10 items-center justify-between border-b border-[#d5dbdb] bg-[#232f3e] px-3 text-white">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-semibold">SDK & Contracts (TS / Zod)</h3>
          <span className="rounded-[2px] border border-[#414d5c] bg-[#16191f] px-1.5 py-0.5 font-mono text-[10px] text-[#d5dbdb]">
            application/typescript
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close SDK drawer"
          className="rounded-[2px] p-1 text-[#d5dbdb] hover:bg-[#2b394a] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between border-b border-[#d5dbdb] bg-[#fafafa] px-3 py-1.5">
        <div className="flex items-center gap-1">
          {(
            [
              ["ts", "RecordV1 / RecordV2 .d.ts"],
              ["zod", "Zod Schemas"],
              ["sdk", "Fetch Client SDK"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-[2px] border px-2.5 py-1 text-[12px] font-medium ${
                tab === id
                  ? "border-[#0972d3] bg-[#ebf5ff] text-[#0972d3]"
                  : "border-transparent text-[#5f6b7a] hover:bg-[#eaeded] hover:text-[#16191f]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => void handleCopy()} className="cs-btn-secondary h-7 text-[11px]">
          {copied ? <Check className="h-3.5 w-3.5 text-[#037f0c]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy Code"}
        </button>
      </div>

      <div className="flex-1 overflow-auto bg-[#1e2127] p-3 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="hover:bg-[#262b33]">
                <td className="w-10 select-none pr-3 text-right text-[#6e7681]">{i + 1}</td>
                <td className="whitespace-pre">{line}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </aside>
  );
}
