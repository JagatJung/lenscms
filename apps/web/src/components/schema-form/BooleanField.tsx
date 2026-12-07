import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import type { FieldProps } from "./StringField.js";

export function BooleanField({ version, pointer, name, schema }: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const id = `${version}:${pointer}`;
  const checked = typeof value === "boolean" ? value : false;

  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between rounded-md border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-200"
    >
      <span className="text-xs font-medium text-slate-300">{schema.title ?? name}</span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => update(pointer, e.target.checked)}
        className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500"
      />
    </label>
  );
}
