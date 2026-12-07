import { Send, Wifi, WifiOff } from "lucide-react";
import { useWorkspaceStore } from "../../store/workspace-store.js";
import { JsonInspector } from "../json-inspector.js";
import { SchemaFormRenderer } from "../schema-form/SchemaFormRenderer.js";

export function LegacyV1Pane() {
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const branches = useWorkspaceStore((s) => s.branches);
  const activeBranch = useWorkspaceStore((s) => s.activeBranch);
  const activeV1Doc = useWorkspaceStore((s) => s.activeV1Doc);
  const v1Offline = useWorkspaceStore((s) => s.v1Offline);
  const pendingPatches = useWorkspaceStore((s) => s.pendingV1Patches);
  const setActiveEntry = useWorkspaceStore((s) => s.setActiveEntry);
  const toggleV1Offline = useWorkspaceStore((s) => s.toggleV1Offline);
  const flushV1Queue = useWorkspaceStore((s) => s.flushV1Queue);

  const branch = branches[activeBranch];
  const entries = branch ? Object.values(branch.entries) : [];

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-amber-300">Legacy Client (Schema v1.0)</h2>
          <p className="text-[11px] text-slate-400">Edits translate to v2 via RFC 6902 patches</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleV1Offline}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs ${
              v1Offline
                ? "border-amber-500/40 bg-amber-500/20 text-amber-300"
                : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
            }`}
          >
            {v1Offline ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
            {v1Offline ? `Offline (${pendingPatches.length})` : "Online"}
          </button>
          {pendingPatches.length > 0 ? (
            <button
              type="button"
              onClick={flushV1Queue}
              className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-500"
            >
              <Send className="h-3 w-3" /> Flush Queue
            </button>
          ) : null}
        </div>
      </div>
      <select
        aria-label="Active Entry"
        value={branch?.activeEntryId ?? ""}
        onChange={(e) => setActiveEntry(e.target.value)}
        className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
      >
        {entries.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.id} — {String(entry.v2Doc.title ?? "")}
          </option>
        ))}
      </select>
      <SchemaFormRenderer version="v1" schema={v1Schema} />
      <JsonInspector title="v1 Projection & Queued Patches" data={{ v1: activeV1Doc, queued: pendingPatches }} />
    </section>
  );
}
