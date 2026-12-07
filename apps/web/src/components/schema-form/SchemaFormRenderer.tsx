import type { JSONSchema7 } from "@lens-cms/core";
import { ArrayField } from "./ArrayField.js";
import { BooleanField } from "./BooleanField.js";
import { EnumSelectField } from "./EnumSelectField.js";
import { NumberField } from "./NumberField.js";
import { ObjectField } from "./ObjectField.js";
import { StringField, type FieldProps } from "./StringField.js";

export function SchemaFieldNode(props: FieldProps) {
  const { schema } = props;
  if (schema.enum && schema.enum.length > 0 && schema.type !== "boolean") {
    return <EnumSelectField {...props} />;
  }
  if (schema.type === "object" || schema.properties) {
    return <ObjectField {...props} />;
  }
  if (schema.type === "array") {
    return <ArrayField {...props} />;
  }
  if (schema.type === "boolean") {
    return <BooleanField {...props} />;
  }
  if (schema.type === "number" || schema.type === "integer") {
    return <NumberField {...props} />;
  }
  return <StringField {...props} />;
}

export interface SchemaFormRendererProps {
  version: "v1" | "v2";
  schema: JSONSchema7;
}

export function SchemaFormRenderer({ version, schema }: SchemaFormRendererProps) {
  return (
    <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
      <SchemaFieldNode version={version} pointer="" name="root" schema={schema} />
    </form>
  );
}
