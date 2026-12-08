import { isJsonArray, type JsonValue } from "@lens-cms/core";
import { Plus, Trash2 } from "lucide-react";
import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { FieldHeader } from "./FieldHeader.js";
import { SchemaFieldNode } from "./SchemaFormRenderer.js";
import type { FieldProps } from "./StringField.js";

function defaultForType(type: unknown): JsonValue {
  if (type === "number" || type === "integer") return 0;
  if (type === "boolean") return false;
  if (type === "object") return {};
  return "";
}

export function ArrayField({
  version,
  pointer,
  name,
  schema,
  required,
  v2OnlyPointers,
}: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const items = isJsonArray(value) ? value : [];
  const itemSchema = schema.items ?? { type: "string" as const };

  return (
    <div className="flex flex-col gap-2 rounded-[2px] border border-[#d5dbdb] bg-[#fafafa] p-2.5">
      <FieldHeader
        label={schema.title ?? name}
        pointer={pointer}
        schema={schema}
        required={required}
        isV2Only={version === "v2" && v2OnlyPointers?.has(pointer)}
      />
      <div className="flex flex-col gap-1.5">
        {items.map((_, idx) => (
          <div key={idx} className="flex items-end gap-1.5">
            <div className="flex-1">
              <SchemaFieldNode
                version={version}
                pointer={`${pointer}/${idx}`}
                name={`[${idx}]`}
                schema={itemSchema}
              />
            </div>
            <button
              type="button"
              aria-label={`Remove ${name} item ${idx}`}
              onClick={() => update(pointer, items.filter((__, i) => i !== idx))}
              className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#7d8998] bg-white text-[#5f6b7a] hover:border-[#d91515] hover:bg-[#fdf3f1] hover:text-[#d91515]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => update(pointer, [...items, defaultForType(itemSchema.type)])}
        className="cs-btn-secondary h-7 self-start text-[11px]"
      >
        <Plus className="h-3 w-3" /> Add Item
      </button>
    </div>
  );
}
