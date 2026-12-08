import type { JSONSchema7 } from "@lens-cms/core";
import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { FieldHeader } from "./FieldHeader.js";

export interface FieldProps {
  version: "v1" | "v2";
  pointer: string;
  name: string;
  schema: JSONSchema7;
  required?: boolean;
  v2OnlyPointers?: ReadonlySet<string>;
}

export function StringField({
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
  const strVal = typeof value === "string" ? value : "";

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
        type="text"
        value={strVal}
        onChange={(e) => update(pointer, e.target.value)}
        className="cs-input"
      />
    </div>
  );
}
