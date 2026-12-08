import {
  Check,
  ChevronRight,
  Redo2,
  RotateCcw,
  Share2,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { getCurrentV2 } from "../store/branch-helpers.js";
import { useWorkspaceStore } from "../store/workspace-store.js";
import { encodeLocalSnapshotSlug, saveSnapshotRemote } from "../sync/api-client.js";
import { BranchSelector } from "./branch-selector.js";

export type ActiveDrawer = "sdk" | "diff" | "laws" | null;

interface StudioHeaderProps {
  activeDrawer: ActiveDrawer;
  onToggleDrawer: (drawer: Exclude<ActiveDrawer, null>) => void;
}

const TOOL_TABS: readonly { id: ActiveDrawer; label: string }[] = [
  { id: null, label: "Studio Workbench" },
  { id: "sdk", label: "SDK & Contracts (TS / Zod)" },
  { id: "diff", label: "Branch Diff & Merge" },
  { id: "laws", label: "Formal Laws & Profiler" },
];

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
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);

  const [sharedSlug, setSharedSlug] = useState<string | null>(null);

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

  return (
    <header className="w-full">
      <div className="flex h-10 items-center justify-between border-b border-[#232f3e] bg-[#16191f] px-3 text-[#d5dbdb]">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1" y="1" width="6" height="6" stroke="#ec7211" strokeWidth="1.5" />
              <rect x="9" y="9" width="6" height="6" stroke="#0972d3" strokeWidth="1.5" />
              <path d="M7 4H12V9M9 12H4V7" stroke="#d5dbdb" strokeWidth="1.2" />
            </svg>
            <span className="text-[13px] font-bold tracking-tight text-white">LensCMS</span>
          </div>
          <span className="h-4 w-[1px] bg-[#414d5c]" />
          <span className="hidden text-[12px] text-[#aab7b8] sm:inline">
            Bidirectional Schema Evolution Console
          </span>
        </div>

        <div className="flex items-center gap-2">
          <BranchSelector
            branches={Object.keys(branches)}
            activeBranch={activeBranch}
            onSelectBranch={setActiveBranch}
            onCreateBranch={createBranch}
          />
          <div className="flex items-center">
            <button
              type="button"
              disabled={!canUndo}
              onClick={undo}
              title="Undo (Cmd+Z)"
              aria-label="Undo"
              className="inline-flex h-7 items-center gap-1 rounded-l-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] text-[#d5dbdb] hover:bg-[#2b394a] disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden font-mono text-[10px] text-[#aab7b8] md:inline">⌘Z</span>
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={redo}
              title="Redo (Cmd+Shift+Z)"
              aria-label="Redo"
              className="-ml-[1px] inline-flex h-7 items-center gap-1 rounded-r-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] text-[#d5dbdb] hover:bg-[#2b394a] disabled:opacity-40"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden font-mono text-[10px] text-[#aab7b8] md:inline">⌘⇧Z</span>
            </button>
          </div>
          <span className="hidden items-center gap-1.5 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 py-1 font-mono text-[11px] text-[#d5dbdb] lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#037f0c]" />
            Storage: IndexedDB
          </span>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] text-[#d5dbdb] hover:bg-[#2b394a]"
          >
            {sharedSlug ? <Check className="h-3 w-3 text-[#4ade80]" /> : <Share2 className="h-3 w-3" />}
            {sharedSlug ? `Shared` : "Share"}
          </button>
          <button
            type="button"
            onClick={() => void resetWorkspace()}
            title="Reset Workspace"
            className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-[#414d5c] bg-[#232f3e] px-2 text-[11px] text-[#aab7b8] hover:bg-[#2b394a] hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex h-9 items-center justify-between border-b border-[#d5dbdb] bg-white px-3">
        <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-[12px] text-[#5f6b7a] md:flex">
          <span className="font-medium text-[#0972d3]">LensCMS</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#8d99a6]" />
          <span>Workspaces</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#8d99a6]" />
          <span className="text-[#16191f]">{workspaceName}</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#8d99a6]" />
          <span className="font-mono text-[11px] text-[#16191f]">{activeBranch}</span>
        </nav>

        <div className="flex h-full items-center gap-5 overflow-x-auto">
          {TOOL_TABS.map((tab) => {
            const isActive = activeDrawer === tab.id;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  if (tab.id === null) {
                    if (activeDrawer !== null) onToggleDrawer(activeDrawer);
                  } else {
                    onToggleDrawer(tab.id);
                  }
                }}
                className={`flex h-full items-center whitespace-nowrap border-b-2 text-[12px] font-semibold transition-colors ${
                  isActive
                    ? "border-[#0972d3] text-[#0972d3]"
                    : "border-transparent text-[#5f6b7a] hover:text-[#16191f]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
