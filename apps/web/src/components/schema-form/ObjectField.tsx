import { escapeSegment } from "@lens-cms/core";
import { SchemaFieldNode } from "./SchemaFormRenderer.js";
import type { FieldProps } from "./StringField.js";

export function ObjectField({ version, pointer, name, schema, v2OnlyPointers }: FieldProps) {
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);
  const entries = Object.entries(properties);

  if (pointer === "") {
    return (
      <div className="flex flex-col gap-2.5">
        {entries.map(([key, propSchema]) => {
          const childPtr = `/${escapeSegment(key)}`;
          return (
            <SchemaFieldNode
              key={childPtr}
              version={version}
              pointer={childPtr}
              name={key}
              schema={propSchema}
              required={required.has(key)}
              {...(v2OnlyPointers ? { v2OnlyPointers } : {})}
            />
          );
        })}
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-2.5 rounded-[2px] border border-[#d5dbdb] bg-[#fafafa] p-2.5">
      <legend className="px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
        {schema.title ?? name} ({pointer})
      </legend>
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
            {...(v2OnlyPointers ? { v2OnlyPointers } : {})}
          />
        );
      })}
    </fieldset>
  );
}
