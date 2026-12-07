import { isJsonArray, type JsonValue } from "@lens-cms/core";
import { Plus, Trash2 } from "lucide-react";
import { usePointerUpdater, usePointerValue } from "../../store/selectors.js";
import { SchemaFieldNode } from "./SchemaFormRenderer.js";
import type { FieldProps } from "./StringField.js";

function defaultForType(type: unknown): JsonValue {
  if (type === "number" || type === "integer") return 0;
  if (type === "boolean") return false;
  if (type === "object") return {};
  return "";
}

export function ArrayField({ version, pointer, name, schema }: FieldProps) {
  const value = usePointerValue(version, pointer);
  const update = usePointerUpdater(version);
  const items = isJsonArray(value) ? value : [];
  const itemSchema = schema.items ?? { type: "string" as const };

  return (
    <div className="flex flex-col gap-2 rounded-md border border-slate-800 bg-slate-900/40 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-300">{schema.title ?? name}</span>
        <button
          type="button"
          onClick={() => update(pointer, [...items, defaultForType(itemSchema.type)])}
          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
        >
          <Plus className="h-3 w-3" /> Add
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {items.map((_, idx) => (
          <div key={idx} className="flex items-end gap-2">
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
              className="rounded border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
