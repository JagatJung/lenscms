import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { FieldHeader } from "./FieldHeader.js";
import type { FieldProps } from "./StringField.js";

export function NumberField({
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
  const numVal = typeof value === "number" ? value : 0;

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
      <input
        id={id}
        type="number"
        step={schema.type === "integer" ? 1 : "any"}
        value={numVal}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) update(pointer, parsed);
        }}
        className="cs-input font-mono"
      />
    </div>
  );
}
