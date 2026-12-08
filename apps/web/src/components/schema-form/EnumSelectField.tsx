import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { FieldHeader } from "./FieldHeader.js";
import type { FieldProps } from "./StringField.js";

export function EnumSelectField({
  version,
  pointer,
  name,
  schema,
  required,
  v2OnlyPointers,
}: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const id = `${version}:${pointer}`;
  const options = schema.enum ?? [];
  const currentIdx = options.findIndex((opt) => JSON.stringify(opt) === JSON.stringify(value));

  return (
    <div className="flex flex-col gap-1">
      <FieldHeader
        htmlFor={id}
        label={schema.title ?? name}
        pointer={pointer}
        schema={schema}
        required={required}
        isV2Only={version === "v2" && v2OnlyPointers?.has(pointer)}
      />
      <select
        id={id}
        value={currentIdx >= 0 ? String(currentIdx) : "0"}
        onChange={(e) => {
          const chosen = options[Number(e.target.value)];
          if (chosen !== undefined) update(pointer, chosen);
        }}
        className="cs-select font-mono"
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
