import {
  Check,
  Code2,
  GitBranch,
  GitMerge,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { getCurrentV2 } from "../store/branch-helpers.js";
import { useWorkspaceStore } from "../store/workspace-store.js";
import { encodeLocalSnapshotSlug, saveSnapshotRemote } from "../sync/api-client.js";

export type ActiveDrawer = "sdk" | "diff" | "laws" | null;

interface StudioHeaderProps {
  activeDrawer: ActiveDrawer;
  onToggleDrawer: (drawer: Exclude<ActiveDrawer, null>) => void;
}

export function StudioHeader({ activeDrawer, onToggleDrawer }: StudioHeaderProps) {
  const workspaceName = useWorkspaceStore((s) => s.workspaceName);
  const collectionName = useWorkspaceStore((s) => s.collectionName);
  const branches = useWorkspaceStore((s) => s.branches);
  const activeBranch = useWorkspaceStore((s) => s.activeBranch);
  const canUndo = useWorkspaceStore((s) => s.stepsHistory.past.length > 0);
  const canRedo = useWorkspaceStore((s) => s.stepsHistory.future.length > 0);
  const setActiveBranch = useWorkspaceStore((s) => s.setActiveBranch);
  const createBranch = useWorkspaceStore((s) => s.createBranch);
  const undo = useWorkspaceStore((s) => s.undo);
  const redo = useWorkspaceStore((s) => s.redo);
  const resetWorkspace = useWorkspaceStore((s) => s.resetWorkspace);

  const [newBranch, setNewBranch] = useState("");
  const [creating, setCreating] = useState(false);
  const [sharedSlug, setSharedSlug] = useState<string | null>(null);
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);

  const handleShare = async (): Promise<void> => {
    const remote = await saveSnapshotRemote({
      workspaceName,
      collectionSlug: collectionName,
      v1Schema,
      steps,
      branches,
    });
    const slug = remote?.slug ?? encodeLocalSnapshotSlug(getCurrentV2(branches, activeBranch));
    window.history.pushState({}, "", `/studio/${slug}`);
    setSharedSlug(slug);
    void navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
    setTimeout(() => setSharedSlug(null), 2000);
  };

  const handleCreate = (): void => {
    if (!newBranch.trim()) return;
    createBranch(newBranch);
    setNewBranch("");
    setCreating(false);
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-5 py-3">
      <div className="flex items-center gap-3">
        <span className="text-lg font-bold tracking-tight text-indigo-400">LensCMS</span>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
          {workspaceName} / {collectionName}
        </span>
        <div className="flex items-center gap-1.5 pl-2">
          <GitBranch className="h-4 w-4 text-slate-400" />
          <select
            aria-label="Active Branch"
            value={activeBranch}
            onChange={(e) => setActiveBranch(e.target.value)}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
          >
            {Object.keys(branches).map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          {creating ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="feat/new-branch"
                value={newBranch}
                onChange={(e) => setNewBranch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                className="w-32 rounded border border-indigo-500 bg-slate-900 px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={handleCreate}
                className="rounded bg-indigo-600 px-2 py-1 text-xs font-medium hover:bg-indigo-500"
              >
                Add
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
            >
              <Plus className="h-3 w-3" /> Branch
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canUndo}
          onClick={undo}
          title="Undo (Cmd+Z)"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" /> Undo
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={redo}
          title="Redo (Cmd+Shift+Z)"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
        >
          <Redo2 className="h-3.5 w-3.5" /> Redo
        </button>
        <button
          type="button"
          onClick={() => onToggleDrawer("sdk")}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${
            activeDrawer === "sdk"
              ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
              : "border-slate-700 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> Live SDK Export
        </button>
        <button
          type="button"
          onClick={() => onToggleDrawer("diff")}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${
            activeDrawer === "diff"
              ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
              : "border-slate-700 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <GitMerge className="h-3.5 w-3.5" /> Branch Diff & Merge
        </button>
        <button
          type="button"
          onClick={() => onToggleDrawer("laws")}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${
            activeDrawer === "laws"
              ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
              : "border-slate-700 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Engineering & Formal Laws
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
        >
          {sharedSlug ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
          {sharedSlug ? `Shared /studio/${sharedSlug}` : "Share Snapshot"}
        </button>
        <button
          type="button"
          onClick={() => void resetWorkspace()}
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs text-slate-400 hover:bg-slate-800"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>
    </header>
  );
}
