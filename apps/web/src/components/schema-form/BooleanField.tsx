import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { FieldHeader } from "./FieldHeader.js";
import type { FieldProps } from "./StringField.js";

export function BooleanField({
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
  const checked = typeof value === "boolean" ? value : false;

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
      <label
        htmlFor={id}
        className="flex h-8 cursor-pointer items-center justify-between rounded-[2px] border border-[#7d8998] bg-white px-2.5 text-[12px] text-[#16191f] hover:bg-[#fafafa]"
      >
        <span className="font-mono text-[12px]">{checked ? "true" : "false"}</span>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => update(pointer, e.target.checked)}
          className="h-4 w-4 rounded-[2px] border-[#7d8998] accent-[#0972d3]"
        />
      </label>
    </div>
  );
}
