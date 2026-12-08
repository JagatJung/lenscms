import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { LensStep } from "@lens-cms/core";
import { GripVertical, X } from "lucide-react";

interface LensStepCardProps {
  id: string;
  step: LensStep;
  index: number;
  onRemove: (index: number) => void;
}

function describeStep(step: LensStep): string {
  switch (step.kind) {
    case "rename":
      return `${step.from}  →  ${step.to}`;
    case "add":
      return `${step.path} = ${JSON.stringify(step.defaultValue)}`;
    case "remove":
      return `${step.path} (fallback: ${JSON.stringify(step.fallbackValue)})`;
    case "plunge":
      return `${step.field}  ↳  ${step.container}`;
    case "hoist":
      return `${step.container}  ↱  ${step.field}`;
    case "wrap":
      return `${step.path}  →  [${step.path}]`;
    case "unwrap":
      return `[${step.path}]  →  ${step.path}`;
    case "convert":
      return `${step.path} (${Object.keys(step.forwardMap).length} mappings)`;
  }
}

function kindBadgeClass(kind: LensStep["kind"]): string {
  switch (kind) {
    case "add":
      return "border-[#8fd1a6] bg-[#e6f7ed] text-[#037f0c]";
    case "remove":
      return "border-[#f5b3a8] bg-[#fdf3f1] text-[#d91515]";
    default:
      return "border-[#99cbe8] bg-[#ebf5ff] text-[#0972d3]";
  }
}

export function LensStepCard({ id, step, index, onRemove }: LensStepCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const stepNum = String(index + 1).padStart(2, "0");

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 rounded-[2px] border border-[#d5dbdb] bg-[#fafafa] px-2.5 py-2 text-[12px] hover:bg-[#f2f8fd]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-label={`Reorder step ${index + 1}`}
          {...attributes}
          {...listeners}
          className="cursor-grab text-[#7d8998] hover:text-[#16191f]"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-[11px] font-semibold text-[#5f6b7a]">{stepNum}</span>
        <span
          className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${kindBadgeClass(
            step.kind
          )}`}
        >
          {step.kind}
        </span>
        <span className="truncate font-mono text-[12px] text-[#16191f]">{describeStep(step)}</span>
      </div>
      <button
        type="button"
        aria-label={`Remove ${step.kind} step`}
        onClick={() => onRemove(index)}
        className="rounded-[2px] p-0.5 text-[#5f6b7a] hover:bg-[#fdf3f1] hover:text-[#d91515]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
