import type { LensStep } from "@lens-cms/core";
import { Plus } from "lucide-react";
import { useState } from "react";

interface AddStepBuilderProps {
  onAdd: (step: LensStep) => void;
}

type StepKind = LensStep["kind"];

function parseLiteral(raw: string): string | number | boolean {
  if (raw === "true") return true;
  if (raw === "false") return false;
  const num = Number(raw);
  if (raw.trim() !== "" && !Number.isNaN(num)) return num;
  return raw;
}

export function AddStepBuilder({ onAdd }: AddStepBuilderProps) {
  const [kind, setKind] = useState<StepKind>("rename");
  const [arg1, setArg1] = useState("/field");
  const [arg2, setArg2] = useState("/renamed");

  const handleSubmit = (): void => {
    const a1 = arg1.trim();
    const a2 = arg2.trim();
    if (!a1) return;
    switch (kind) {
      case "rename":
        return onAdd({ kind: "rename", from: a1, to: a2 || "/renamed" });
      case "add":
        return onAdd({ kind: "add", path: a1, defaultValue: parseLiteral(a2) });
      case "remove":
        return onAdd({ kind: "remove", path: a1, fallbackValue: parseLiteral(a2) });
      case "plunge":
        return onAdd({ kind: "plunge", field: a1, container: a2 || "/meta" });
      case "hoist":
        return onAdd({ kind: "hoist", container: a1, field: a2 || "/field" });
      case "wrap":
        return onAdd({ kind: "wrap", path: a1 });
      case "unwrap":
        return onAdd({ kind: "unwrap", path: a1 });
      case "convert":
        return onAdd({
          kind: "convert",
          path: a1,
          forwardMap: { [a2 || "todo"]: true },
          reverseMap: { true: a2 || "todo" },
        });
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-[2px] border border-[#d5dbdb] bg-[#fafafa] p-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
        Add Lens Step
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label="Lens Step Kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as StepKind)}
          className="cs-select font-mono text-[12px]"
        >
          <option value="rename">rename</option>
          <option value="add">add</option>
          <option value="remove">remove</option>
          <option value="plunge">plunge</option>
          <option value="hoist">hoist</option>
          <option value="wrap">wrap</option>
          <option value="unwrap">unwrap</option>
          <option value="convert">convert</option>
        </select>
        <input
          type="text"
          aria-label="Step Primary Argument"
          value={arg1}
          onChange={(e) => setArg1(e.target.value)}
          placeholder={kind === "hoist" ? "/container" : "/path"}
          className="cs-input font-mono text-[12px]"
        />
        {kind !== "wrap" && kind !== "unwrap" ? (
          <input
            type="text"
            aria-label="Step Secondary Argument"
            value={arg2}
            onChange={(e) => setArg2(e.target.value)}
            placeholder={kind === "add" || kind === "remove" ? "default" : "/target"}
            className="cs-input font-mono text-[12px]"
          />
        ) : null}
      </div>
      <button type="button" onClick={handleSubmit} className="cs-btn-primary h-8 w-full">
        <Plus className="h-3.5 w-3.5" /> Add Lens Step
      </button>
    </div>
  );
}
