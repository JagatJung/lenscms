import { diffDocs, getAtPointer, type JsonPatchOp } from "@lens-cms/core";
import { GitMerge, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useWorkspaceStore } from "../store/workspace-store.js";

interface BranchDiffDrawerProps {
  onClose: () => void;
}

function opBadgeClass(op: JsonPatchOp["op"]): string {
  switch (op) {
    case "add":
      return "border-[#8fd1a6] bg-[#e6f7ed] text-[#037f0c]";
    case "remove":
      return "border-[#f5b3a8] bg-[#fdf3f1] text-[#d91515]";
    default:
      return "border-[#99cbe8] bg-[#ebf5ff] text-[#0972d3]";
  }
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
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-[#d5dbdb] bg-white">
      <div className="flex h-10 items-center justify-between border-b border-[#d5dbdb] bg-[#232f3e] px-3 text-white">
        <h3 className="text-[13px] font-semibold">Branch Diff & Merge ChangeSet</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close diff drawer"
          className="rounded-[2px] p-1 text-[#d5dbdb] hover:bg-[#2b394a] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between border-b border-[#d5dbdb] bg-[#fafafa] px-3 py-2">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="font-medium text-[#5f6b7a]">Compare</span>
          <select
            aria-label="Source Branch"
            value={sourceBranch}
            onChange={(e) => setSourceBranch(e.target.value)}
            className="cs-select h-7 font-mono text-[12px]"
          >
            {Object.keys(branches).map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <span className="font-mono text-[#5f6b7a]">→ main</span>
        </div>
        <button
          type="button"
          disabled={sourceBranch === "main"}
          onClick={() => {
            mergeBranchIntoMain(sourceBranch);
            onClose();
          }}
          className="cs-btn-primary h-7"
        >
          <GitMerge className="h-3.5 w-3.5" /> Execute Merge into main
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-auto bg-[#f2f3f3] p-3">
        {diffs.map((item) => (
          <div key={item.id} className="cs-panel overflow-hidden">
            <div className="cs-subheader flex items-center justify-between">
              <span className="font-mono text-[12px] font-semibold text-[#16191f]">
                Entry: {item.id}
              </span>
              <span className="font-mono text-[11px] text-[#5f6b7a]">{item.ops.length} change(s)</span>
            </div>
            {item.ops.length === 0 ? (
              <div className="px-3 py-2 text-[12px] text-[#5f6b7a]">No differences vs main.</div>
            ) : (
              <table className="w-full border-collapse text-left text-[12px]">
                <thead className="border-b border-[#eaeded] bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
                  <tr>
                    <th className="px-2.5 py-1.5">Operation</th>
                    <th className="px-2.5 py-1.5">JSON Pointer</th>
                    <th className="px-2.5 py-1.5">Base (main)</th>
                    <th className="px-2.5 py-1.5">Target ({sourceBranch})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaeded] font-mono text-[12px]">
                  {item.ops.map((op, idx) => (
                    <tr key={idx} className="hover:bg-[#fafafa]">
                      <td className="px-2.5 py-1.5">
                        <span
                          className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-bold uppercase ${opBadgeClass(
                            op.op
                          )}`}
                        >
                          {op.op}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5 text-[#0972d3]">{op.path}</td>
                      <td className="px-2.5 py-1.5 text-[#d91515]">
                        {JSON.stringify(getAtPointer(item.mainDoc, op.path) ?? null)}
                      </td>
                      <td className="px-2.5 py-1.5 text-[#037f0c]">
                        {"value" in op ? JSON.stringify(op.value) : "(removed)"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
