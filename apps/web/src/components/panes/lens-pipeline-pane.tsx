import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { JSONSchema7Type } from "@lens-cms/core";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useWorkspaceStore } from "../../store/workspace-store.js";
import { AddStepBuilder } from "../add-step-builder.js";
import { LensStepCard } from "../lens-step-card.js";

export function LensPipelinePane() {
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);
  const addV1SchemaField = useWorkspaceStore((s) => s.addV1SchemaField);
  const addStep = useWorkspaceStore((s) => s.addStep);
  const removeStep = useWorkspaceStore((s) => s.removeStep);
  const reorderSteps = useWorkspaceStore((s) => s.reorderSteps);

  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState<JSONSchema7Type>("string");
  const [builderOpen, setBuilderOpen] = useState(true);

  const sensors = useSensors(useSensor(PointerSensor));
  const stepIds = useMemo(() => steps.map((_, i) => `step-${i}`), [steps]);
  const requiredSet = useMemo(() => new Set(v1Schema.required ?? []), [v1Schema.required]);
  const schemaProps = Object.entries(v1Schema.properties ?? {});

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = stepIds.indexOf(String(active.id));
    const newIdx = stepIds.indexOf(String(over.id));
    if (oldIdx >= 0 && newIdx >= 0) reorderSteps(oldIdx, newIdx);
  };

  return (
    <section className="cs-panel flex flex-col">
      <div className="cs-subheader flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-[#16191f]">Content-Type & Lens Pipeline</h2>
          <p className="text-[11px] text-[#5f6b7a]">Composable Bidirectional Evolution (L₁ ∘ … ∘ Lₙ)</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 p-3">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
            Base v1 Schema Model
          </div>
          <div className="overflow-hidden rounded-[2px] border border-[#eaeded]">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead className="border-b border-[#eaeded] bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
                <tr>
                  <th className="px-2.5 py-1.5">Field</th>
                  <th className="px-2.5 py-1.5">Type</th>
                  <th className="px-2.5 py-1.5 text-right">Req</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeded] font-mono text-[12px]">
                {schemaProps.map(([key, prop]) => (
                  <tr key={key} className="hover:bg-[#fafafa]">
                    <td className="px-2.5 py-1 text-[#16191f]">{key}</td>
                    <td className="px-2.5 py-1 text-[#0972d3]">
                      {prop.enum ? `enum[${prop.enum.length}]` : String(prop.type ?? "any")}
                    </td>
                    <td className="px-2.5 py-1 text-right text-[#5f6b7a]">
                      {requiredSet.has(key) ? "yes" : "no"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center gap-1.5 border-t border-[#eaeded] bg-[#fafafa] p-1.5">
              <input
                type="text"
                placeholder="new_field"
                value={newFieldName}
                onChange={(e) => setNewFieldName(e.target.value)}
                className="cs-input h-7 flex-1 font-mono text-[12px]"
              />
              <select
                aria-label="New Field Type"
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as JSONSchema7Type)}
                className="cs-select h-7 font-mono text-[12px]"
              >
                <option value="string">string</option>
                <option value="number">number</option>
                <option value="boolean">boolean</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  addV1SchemaField(newFieldName, newFieldType, false);
                  setNewFieldName("");
                }}
                className="cs-btn-secondary h-7 px-2 text-[11px]"
              >
                <Plus className="h-3 w-3" /> Add Field
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
              Lens Steps ({steps.length})
            </span>
            <button
              type="button"
              onClick={() => setBuilderOpen((v) => !v)}
              className="cs-btn-primary h-7 px-2.5 text-[11px]"
            >
              <Plus className="h-3 w-3" /> Add Step
              {builderOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          </div>

          {builderOpen ? <AddStepBuilder onAdd={addStep} /> : null}

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={stepIds} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-1.5">
                {steps.map((step, i) => (
                  <LensStepCard key={stepIds[i]} id={stepIds[i]!} step={step} index={i} onRemove={removeStep} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </section>
  );
}
