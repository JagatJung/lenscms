import type { JSONSchema7 } from "@lens-cms/core";

interface FieldHeaderProps {
  htmlFor?: string;
  label: string;
  pointer: string;
  schema: JSONSchema7;
  required?: boolean | undefined;
  isV2Only?: boolean | undefined;
}

function formatSchemaType(schema: JSONSchema7): string {
  if (schema.enum && schema.enum.length > 0) {
    return `enum[${schema.enum.map((v) => JSON.stringify(v)).join(",")}]`;
  }
  if (schema.type === "array") {
    const itemType = schema.items?.type ?? "any";
    return `array<${String(itemType)}>`;
  }
  return String(schema.type ?? "string");
}

export function FieldHeader({
  htmlFor,
  label,
  pointer,
  schema,
  required,
  isV2Only,
}: FieldHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[12px] font-medium text-[#16191f]">
            {label}
            {required ? <span className="ml-0.5 text-[#d91515]">*</span> : null}
          </label>
        ) : (
          <span className="text-[12px] font-medium text-[#16191f]">
            {label}
            {required ? <span className="ml-0.5 text-[#d91515]">*</span> : null}
          </span>
        )}
        {isV2Only ? (
          <span className="rounded-[2px] border border-[#c6d8eb] bg-[#eef3f8] px-1.5 font-mono text-[10px] font-medium text-[#0972d3]">
            v2-only
          </span>
        ) : null}
      </div>
      <span className="truncate font-mono text-[11px] text-[#5f6b7a]">
        {pointer} : {formatSchemaType(schema)}
      </span>
    </div>
  );
}
