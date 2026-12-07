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
    <div className="flex flex-col gap-2 rounded-md border border-slate-800 bg-slate-900/60 p-3">
      <div className="text-xs font-semibold text-slate-300">Add Lens Step</div>
      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label="Lens Step Kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as StepKind)}
          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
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
          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs"
        />
        {kind !== "wrap" && kind !== "unwrap" ? (
          <input
            type="text"
            aria-label="Step Secondary Argument"
            value={arg2}
            onChange={(e) => setArg2(e.target.value)}
            placeholder={kind === "add" || kind === "remove" ? "default" : "/target"}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs"
          />
        ) : null}
      </div>
      <button
        type="button"
        onClick={handleSubmit}
        className="inline-flex items-center justify-center gap-1 rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
      >
        <Plus className="h-3.5 w-3.5" /> Append Step
      </button>
    </div>
  );
}
