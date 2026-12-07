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
  const branch = branches[activeBranch];
  const activeV2Doc = branch?.entries[branch.activeEntryId]?.v2Doc ?? {};

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <div>
        <h2 className="text-sm font-semibold text-indigo-300">Modern Client (Schema v2.0)</h2>
        <p className="text-[11px] text-slate-400">Canonical JSONB record with complement preservation</p>
      </div>
      <SchemaFormRenderer version="v2" schema={v2Schema} />
      <JsonInspector title="Canonical v2 JSONB Payload" data={activeV2Doc} defaultOpen badge="Complement Preserved" />
    </section>
  );
}
