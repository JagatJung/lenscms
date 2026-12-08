import { Send } from "lucide-react";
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
    <section className="cs-panel flex flex-col">
      <div className="cs-subheader flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-[#16191f]">Legacy Consumer</h2>
          <p className="text-[11px] text-[#5f6b7a]">Client v1.0 · RFC 6902 Patch Projection</p>
        </div>
        <span className="rounded-[2px] border border-[#d5dbdb] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#16191f]">
          v1.0.0
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-[#eaeded] bg-[#fafafa] px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-[2px] border border-[#8fd1a6] bg-[#e6f7ed] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#037f0c]">
            PATCH
          </span>
          <span className="truncate font-mono text-[12px] text-[#16191f]">/api/v1/issues/:id</span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={v1Offline}
          onClick={toggleV1Offline}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#16191f]"
        >
          <span>Offline Queue</span>
          <span
            className={`relative inline-flex h-4 w-7 items-center rounded-[2px] border transition-colors ${
              v1Offline
                ? "border-[#dd5907] bg-[#ec7211]"
                : "border-[#7d8998] bg-[#d5dbdb]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 rounded-[1px] bg-white transition-transform ${
                v1Offline ? "translate-x-3.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-3 p-3">
        {v1Offline || pendingPatches.length > 0 ? (
          <div className="flex items-center justify-between gap-2 border-l-4 border-[#8d6605] bg-[#fffce8] px-3 py-2 text-[12px] text-[#8d6605]">
            <span>
              <strong className="font-semibold">OFFLINE QUEUE:</strong>{" "}
              <span className="font-mono">{pendingPatches.length}</span> RFC 6902 op(s) buffered
            </span>
            {pendingPatches.length > 0 ? (
              <button
                type="button"
                onClick={flushV1Queue}
                className="cs-btn-primary h-7 px-2 text-[11px]"
              >
                <Send className="h-3 w-3" /> Flush Queue
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          <label htmlFor="v1-active-entry" className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
            Record Instance
          </label>
          <select
            id="v1-active-entry"
            aria-label="Active Entry"
            value={branch?.activeEntryId ?? ""}
            onChange={(e) => setActiveEntry(e.target.value)}
            className="cs-select w-full font-mono text-[12px]"
          >
            {entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.id} — {String(entry.v2Doc.title ?? "")}
              </option>
            ))}
          </select>
        </div>

        <SchemaFormRenderer version="v1" schema={v1Schema} />

        <JsonInspector
          title="Response Body (application/json) · 200 OK"
          data={{ v1: activeV1Doc, queued: pendingPatches }}
        />
      </div>
    </section>
  );
}
