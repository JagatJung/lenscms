import { escapeSegment } from "@lens-cms/core";
import { SchemaFieldNode } from "./SchemaFormRenderer.js";
import type { FieldProps } from "./StringField.js";

export function ObjectField({ version, pointer, name, schema }: FieldProps) {
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(properties);

  return (
    <fieldset className="flex flex-col gap-3 rounded-md border border-slate-800 bg-slate-900/30 p-3">
      {pointer !== "" ? (
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {schema.title ?? name}
        </legend>
      ) : null}
      {entries.map(([key, propSchema]) => {
        const childPtr = `${pointer}/${escapeSegment(key)}`;
        return (
          <SchemaFieldNode
            key={childPtr}
            version={version}
            pointer={childPtr}
            name={key}
            schema={propSchema}
            required={required.has(key)}
          />
        );
      })}
    </fieldset>
  );
}
