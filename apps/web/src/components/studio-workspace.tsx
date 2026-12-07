import type { PinnedClientMode } from "../sync/live-sync.js";
import { LegacyV1Pane } from "./panes/legacy-v1-pane.js";
import { LensPipelinePane } from "./panes/lens-pipeline-pane.js";
import { ModernV2Pane } from "./panes/modern-v2-pane.js";

export function StudioWorkspace({ pinnedClient = null }: { pinnedClient?: PinnedClientMode }) {
  return (
    <main
      className={`mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-5 ${
        pinnedClient ? "max-w-3xl" : "lg:grid-cols-3"
      }`}
    >
      {pinnedClient !== "v2" ? <LegacyV1Pane /> : null}
      {!pinnedClient ? <LensPipelinePane /> : null}
      {pinnedClient !== "v1" ? <ModernV2Pane /> : null}
    </main>
  );
}
