import { diffDocs, getAtPointer, type JsonPatchOp } from "@lens-cms/core";
import { GitMerge, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useWorkspaceStore } from "../store/workspace-store.js";

interface BranchDiffDrawerProps {
  onClose: () => void;
}

export function BranchDiffDrawer({ onClose }: BranchDiffDrawerProps) {
  const branches = useWorkspaceStore((s) => s.branches);
  const activeBranch = useWorkspaceStore((s) => s.activeBranch);
  const mergeBranchIntoMain = useWorkspaceStore((s) => s.mergeBranchIntoMain);

  const nonMain = Object.keys(branches).filter((b) => b !== "main");
  const [sourceBranch, setSourceBranch] = useState(
    activeBranch !== "main" ? activeBranch : (nonMain[0] ?? "main")
  );

  const mainEntries = branches.main?.entries ?? {};
  const draftEntries = branches[sourceBranch]?.entries ?? {};

  const diffs = useMemo(() => {
    const entryIds = Array.from(new Set([...Object.keys(mainEntries), ...Object.keys(draftEntries)]));
    return entryIds.map((id) => {
      const mainDoc = mainEntries[id]?.v2Doc ?? {};
      const draftDoc = draftEntries[id]?.v2Doc ?? {};
      const ops: JsonPatchOp[] = diffDocs(mainDoc, draftDoc);
      return { id, mainDoc, draftDoc, ops };
    });
  }, [mainEntries, draftEntries]);

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-100">Git-Style Branch Diff & Merge</h3>
        <button type="button" onClick={onClose} aria-label="Close diff drawer" className="text-slate-400 hover:text-slate-200">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Compare</span>
          <select
            aria-label="Source Branch"
            value={sourceBranch}
            onChange={(e) => setSourceBranch(e.target.value)}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
          >
            {Object.keys(branches).map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          <span className="text-slate-400">→ main</span>
        </div>
        <button
          type="button"
          disabled={sourceBranch === "main"}
          onClick={() => {
            mergeBranchIntoMain(sourceBranch);
            onClose();
          }}
          className="inline-flex items-center gap-1.5 rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
        >
          <GitMerge className="h-3.5 w-3.5" /> Merge Branch into main
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-auto p-5">
        {diffs.map((item) => (
          <div key={item.id} className="rounded-md border border-slate-800 bg-slate-900/50 p-3">
            <div className="mb-2 text-xs font-semibold text-slate-200">Entry: {item.id}</div>
            {item.ops.length === 0 ? (
              <div className="text-xs text-slate-500">No differences vs main.</div>
            ) : (
              <div className="space-y-1.5">
                {item.ops.map((op, idx) => (
                  <div key={idx} className="rounded border border-slate-800 bg-slate-950 p-2 font-mono text-[11px]">
                    <span className="mr-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">{op.op}</span>
                    <span className="text-indigo-300">{op.path}</span>
                    <div className="mt-1 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="text-rose-300">- {JSON.stringify(getAtPointer(item.mainDoc, op.path) ?? null)}</div>
                      <div className="text-emerald-300">
                        + {"value" in op ? JSON.stringify(op.value) : "(removed)"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
