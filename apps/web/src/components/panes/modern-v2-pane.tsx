import { evolveSchema } from "@lens-cms/core";
import { useMemo } from "react";
import { useWorkspaceStore } from "../../store/workspace-store.js";
import { JsonInspector } from "../json-inspector.js";
import { SchemaFormRenderer } from "../schema-form/SchemaFormRenderer.js";

export function ModernV2Pane() {
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);
  const branches = useWorkspaceStore((s) => s.branches);
  const activeBranch = useWorkspaceStore((s) => s.activeBranch);

  const v2Schema = useMemo(() => evolveSchema(v1Schema, steps), [v1Schema, steps]);
  const v2OnlyPointers = useMemo(
    () => new Set(steps.filter((s) => s.kind === "add").map((s) => s.path)),
    [steps]
  );
  const v2OnlyKeys = useMemo(
    () => new Set(Array.from(v2OnlyPointers).map((p) => p.replace(/^\//, "").split("/")[0] ?? "")),
    [v2OnlyPointers]
  );

  const branch = branches[activeBranch];
  const activeV2Doc = branch?.entries[branch.activeEntryId]?.v2Doc ?? {};

  return (
    <section className="cs-panel flex flex-col">
      <div className="cs-subheader flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-[#16191f]">Modern Consumer</h2>
          <p className="text-[11px] text-[#5f6b7a]">Client v2.0 · Canonical JSONB Storage</p>
        </div>
        <span className="rounded-[2px] border border-[#c6d8eb] bg-[#eef3f8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0972d3]">
          v2.0.0
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-[#eaeded] bg-[#fafafa] px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="rounded-[2px] border border-[#99cbe8] bg-[#ebf5ff] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0972d3]">
            GET
          </span>
          <span className="rounded-[2px] border border-[#8fd1a6] bg-[#e6f7ed] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#037f0c]">
            PATCH
          </span>
          <span className="truncate font-mono text-[12px] text-[#16191f]">/api/v2/issues/:id</span>
        </div>
        <span className="font-mono text-[11px] text-[#037f0c]">SYNCED</span>
      </div>

      <div className="flex flex-col gap-3 p-3">
        <SchemaFormRenderer version="v2" schema={v2Schema} v2OnlyPointers={v2OnlyPointers} />
        <JsonInspector
          title="Canonical Record (data_v2_jsonb) · Complement Preserved"
          data={activeV2Doc}
          defaultOpen
          highlightKeys={v2OnlyKeys}
        />
      </div>
    </section>
  );
}
