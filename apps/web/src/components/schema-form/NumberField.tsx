import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import type { FieldProps } from "./StringField.js";

export function NumberField({ version, pointer, name, schema, required }: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const id = `${version}:${pointer}`;
  const numVal = typeof value === "number" ? value : 0;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-300">
        {schema.title ?? name}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>
      <input
        id={id}
        type="number"
        step={schema.type === "integer" ? 1 : "any"}
        value={numVal}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) update(pointer, parsed);
        }}
        className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
      />
    </div>
  );
}
