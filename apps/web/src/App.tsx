import { diffDocs } from "@lens-cms/core";
import { useEffect, useRef, useState } from "react";
import { BranchDiffDrawer } from "./components/branch-diff-drawer.js";
import { FormalLawsDrawer } from "./components/formal-laws-drawer.js";
import { SdkDrawer } from "./components/sdk-drawer.js";
import { StudioHeader, type ActiveDrawer } from "./components/studio-header.js";
import { StudioWorkspace } from "./components/studio-workspace.js";
import { getCurrentV2 } from "./store/branch-helpers.js";
import { useHistoryShortcuts } from "./store/history-middleware.js";
import { useWorkspaceStore } from "./store/workspace-store.js";
import { getSnapshotSlugFromPath, LiveSyncChannel, getPinnedClientMode } from "./sync/live-sync.js";
import { loadSnapshotRemote } from "./sync/api-client.js";

export function App() {
  const hydrate = useWorkspaceStore((s) => s.hydrate);
  const undo = useWorkspaceStore((s) => s.undo);
  const redo = useWorkspaceStore((s) => s.redo);
  const applyExternalV2Ops = useWorkspaceStore((s) => s.applyExternalV2Ops);
  const setSteps = useWorkspaceStore((s) => s.setSteps);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const pinnedClient = getPinnedClientMode();
  const suppressBroadcastRef = useRef(false);

  useEffect(() => {
    void hydrate().then(async () => {
      const slug = getSnapshotSlugFromPath();
      if (slug) {
        const snap = await loadSnapshotRemote(slug);
        if (snap?.steps) setSteps(snap.steps);
      }
    });
  }, [hydrate, setSteps]);

  useEffect(() => {
    const channel = new LiveSyncChannel("issue-tracker", (msg) => {
      suppressBroadcastRef.current = true;
      applyExternalV2Ops(msg.branchName, msg.entryId, msg.v2Ops);
      suppressBroadcastRef.current = false;
    });
    let prevDoc = getCurrentV2(useWorkspaceStore.getState().branches, useWorkspaceStore.getState().activeBranch);
    const unsub = useWorkspaceStore.subscribe((state) => {
      const nextDoc = getCurrentV2(state.branches, state.activeBranch);
      if (nextDoc !== prevDoc && !suppressBroadcastRef.current) {
        const branch = state.branches[state.activeBranch];
        if (branch) channel.broadcast(state.activeBranch, branch.activeEntryId, diffDocs(prevDoc, nextDoc));
      }
      prevDoc = nextDoc;
    });
    return () => {
      unsub();
      channel.close();
    };
  }, [applyExternalV2Ops]);

  useHistoryShortcuts(undo, redo);

  const toggleDrawer = (drawer: Exclude<ActiveDrawer, null>): void => {
    setActiveDrawer((cur) => (cur === drawer ? null : drawer));
  };

  return (
    <div className="min-h-screen bg-[#f2f3f3] text-[13px] text-[#16191f]">
      <StudioHeader activeDrawer={activeDrawer} onToggleDrawer={toggleDrawer} />
      <StudioWorkspace pinnedClient={pinnedClient} />
      {activeDrawer === "sdk" ? <SdkDrawer onClose={() => setActiveDrawer(null)} /> : null}
      {activeDrawer === "diff" ? <BranchDiffDrawer onClose={() => setActiveDrawer(null)} /> : null}
      {activeDrawer === "laws" ? <FormalLawsDrawer onClose={() => setActiveDrawer(null)} /> : null}
    </div>
  );
}
