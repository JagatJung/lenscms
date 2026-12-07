import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import type { FieldProps } from "./StringField.js";

export function EnumSelectField({ version, pointer, name, schema, required }: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const id = `${version}:${pointer}`;
  const options = schema.enum ?? [];
  const currentIdx = options.findIndex((opt) => JSON.stringify(opt) === JSON.stringify(value));

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-300">
        {schema.title ?? name}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>
      <select
        id={id}
        value={currentIdx >= 0 ? String(currentIdx) : "0"}
        onChange={(e) => {
          const chosen = options[Number(e.target.value)];
          if (chosen !== undefined) update(pointer, chosen);
        }}
        className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
      >
        {options.map((opt, idx) => (
          <option key={idx} value={String(idx)}>
            {String(opt)}
          </option>
        ))}
      </select>
    </div>
  );
}
