import { GitBranch, Plus } from "lucide-react";
import { useState } from "react";

interface BranchSelectorProps {
  branches: string[];
  activeBranch: string;
  onSelectBranch: (branchName: string) => void;
  onCreateBranch: (branchName: string) => void;
}

export function BranchSelector({
  branches,
  activeBranch,
  onSelectBranch,
  onCreateBranch,
}: BranchSelectorProps) {
  const [creating, setCreating] = useState(false);
  const [newBranch, setNewBranch] = useState("");

  const handleCreate = (): void => {
    const trimmed = newBranch.trim();
    if (!trimmed) return;
    onCreateBranch(trimmed);
    setNewBranch("");
    setCreating(false);
  };

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex h-7 items-center gap-1.5 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[12px] text-[#d5dbdb]">
        <GitBranch className="h-3.5 w-3.5 text-[#8d99a6]" />
        <span className="text-[11px] text-[#aab7b8]">branch:</span>
        <select
          aria-label="Active Branch"
          value={activeBranch}
          onChange={(e) => onSelectBranch(e.target.value)}
          className="bg-transparent font-mono text-[12px] font-medium text-white focus:outline-none"
        >
          {branches.map((b) => (
            <option key={b} value={b} className="bg-[#16191f] text-white">
              {b}
            </option>
          ))}
        </select>
      </div>
      {creating ? (
        <div className="flex items-center gap-1">
          <input
            type="text"
            aria-label="New Branch Name"
            placeholder="feat/new-branch"
            value={newBranch}
            onChange={(e) => setNewBranch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            className="h-7 w-32 rounded-[2px] border border-[#0972d3] bg-[#232f3e] px-2 font-mono text-[12px] text-white placeholder:text-[#8d99a6] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCreate}
            className="h-7 rounded-[2px] bg-[#ec7211] px-2 text-[11px] font-semibold text-white hover:bg-[#eb5f07]"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setCreating(false)}
            className="h-7 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] text-[#d5dbdb] hover:bg-[#2b394a]"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] font-medium text-[#d5dbdb] hover:bg-[#2b394a]"
        >
          <Plus className="h-3 w-3" /> Create branch
        </button>
      )}
    </div>
  );
}
