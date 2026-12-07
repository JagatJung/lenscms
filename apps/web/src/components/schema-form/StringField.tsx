import type { JSONSchema7 } from "@lens-cms/core";
import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";

export interface FieldProps {
  version: "v1" | "v2";
  pointer: string;
  name: string;
  schema: JSONSchema7;
  required?: boolean;
}

export function StringField({ version, pointer, name, schema, required }: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const id = `${version}:${pointer}`;
  const strVal = typeof value === "string" ? value : "";

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-300">
        {schema.title ?? name}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>
      <input
        id={id}
        type="text"
        value={strVal}
        onChange={(e) => update(pointer, e.target.value)}
        className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
      />
    </div>
  );
}
