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
import { Plus } from "lucide-react";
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

  const sensors = useSensors(useSensor(PointerSensor));
  const stepIds = useMemo(() => steps.map((_, i) => `step-${i}`), [steps]);

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = stepIds.indexOf(String(active.id));
    const newIdx = stepIds.indexOf(String(over.id));
    if (oldIdx >= 0 && newIdx >= 0) reorderSteps(oldIdx, newIdx);
  };

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h2 className="text-sm font-semibold text-slate-200">Content-Type & Lens Pipeline</h2>
      <div className="flex flex-wrap items-center gap-1.5">
        {Object.keys(v1Schema.properties ?? {}).map((f) => (
          <span key={f} className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            {f}
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input
          type="text"
          placeholder="New v1 field"
          value={newFieldName}
          onChange={(e) => setNewFieldName(e.target.value)}
          className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
        />
        <select
          aria-label="New Field Type"
          value={newFieldType}
          onChange={(e) => setNewFieldType(e.target.value as JSONSchema7Type)}
          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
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
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
        >
          <Plus className="h-3 w-3" /> Field
        </button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={stepIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {steps.map((step, i) => (
              <LensStepCard key={stepIds[i]} id={stepIds[i]!} step={step} index={i} onRemove={removeStep} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <AddStepBuilder onAdd={addStep} />
    </section>
  );
}
