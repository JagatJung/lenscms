import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { LensStep } from "@lens-cms/core";
import { GripVertical, Trash2 } from "lucide-react";

interface LensStepCardProps {
  id: string;
  step: LensStep;
  index: number;
  onRemove: (index: number) => void;
}

function describeStep(step: LensStep): string {
  switch (step.kind) {
    case "rename":
      return `${step.from} → ${step.to}`;
    case "add":
      return `${step.path} = ${JSON.stringify(step.defaultValue)}`;
    case "remove":
      return `${step.path} (fallback: ${JSON.stringify(step.fallbackValue)})`;
    case "plunge":
      return `${step.field} ↳ ${step.container}`;
    case "hoist":
      return `${step.container} ↱ ${step.field}`;
    case "wrap":
      return `${step.path} → [${step.path}]`;
    case "unwrap":
      return `[${step.path}] → ${step.path}`;
    case "convert":
      return `${step.path} (${Object.keys(step.forwardMap).length} mappings)`;
  }
}

export function LensStepCard({ id, step, index, onRemove }: LensStepCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 rounded-md border border-slate-700/80 bg-slate-900 px-2.5 py-2 text-xs"
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <button
          type="button"
          aria-label={`Reorder step ${index + 1}`}
          {...attributes}
          {...listeners}
          className="cursor-grab text-slate-500 hover:text-slate-300"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-300">
          {step.kind}
        </span>
        <span className="truncate font-mono text-slate-300">{describeStep(step)}</span>
      </div>
      <button
        type="button"
        aria-label={`Remove ${step.kind} step`}
        onClick={() => onRemove(index)}
        className="text-slate-500 hover:text-rose-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
