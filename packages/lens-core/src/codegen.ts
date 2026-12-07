import { buildFetchClientSdk } from "./codegen-sdk.js";
import { evolveSchema } from "./schema-evolver.js";
import type { JSONSchema7, JsonValue, LensStep } from "./types.js";

export interface GeneratedArtifacts {
  tsInterfaces: string;
  zodSchemas: string;
  fetchClientSdk: string;
}

function formatLiteral(val: JsonValue): string {
  return JSON.stringify(val);
}

function schemaToTsType(schema: JSONSchema7, indent = 0): string {
  if (schema.enum && schema.enum.length > 0) {
    return schema.enum.map(formatLiteral).join(" | ");
  }
  if (schema.type === "array") {
    const itemType = schema.items ? schemaToTsType(schema.items, indent) : "unknown";
    return `Array<${itemType}>`;
  }
  if (schema.type === "object" || schema.properties) {
    return objectSchemaToTs(schema, indent);
  }
  if (schema.type === "integer" || schema.type === "number") return "number";
  if (schema.type === "boolean") return "boolean";
  if (schema.type === "null") return "null";
  if (schema.type === "string") return "string";
  return "unknown";
}

function objectSchemaToTs(schema: JSONSchema7, indent: number): string {
  const props = schema.properties ?? {};
  const entries = Object.entries(props);
  if (entries.length === 0) return "Record<string, unknown>";
  const pad = "  ".repeat(indent + 1);
  const closePad = "  ".repeat(indent);
  const req = new Set(schema.required ?? []);
  const lines = entries.map(([key, prop]) => {
    const opt = req.has(key) ? "" : "?";
    return `${pad}${key}${opt}: ${schemaToTsType(prop, indent + 1)};`;
  });
  return `{\n${lines.join("\n")}\n${closePad}}`;
}

function schemaToZod(schema: JSONSchema7, indent = 0): string {
  if (schema.enum && schema.enum.length > 0) {
    if (schema.enum.every((v) => typeof v === "string")) {
      return `z.enum([${schema.enum.map(formatLiteral).join(", ")}])`;
    }
    const literals = schema.enum.map((v) => `z.literal(${formatLiteral(v)})`);
    return literals.length === 1 ? literals[0]! : `z.union([${literals.join(", ")}])`;
  }
  if (schema.type === "array") {
    const item = schema.items ? schemaToZod(schema.items, indent) : "z.unknown()";
    return `z.array(${item})`;
  }
  if (schema.type === "object" || schema.properties) {
    return objectSchemaToZod(schema, indent);
  }
  if (schema.type === "integer") return "z.number().int()";
  if (schema.type === "number") return "z.number()";
  if (schema.type === "boolean") return "z.boolean()";
  if (schema.type === "null") return "z.null()";
  if (schema.type === "string") return "z.string()";
  return "z.unknown()";
}

function objectSchemaToZod(schema: JSONSchema7, indent: number): string {
  const props = schema.properties ?? {};
  const entries = Object.entries(props);
  if (entries.length === 0) return "z.record(z.unknown())";
  const pad = "  ".repeat(indent + 1);
  const closePad = "  ".repeat(indent);
  const req = new Set(schema.required ?? []);
  const lines = entries.map(([key, prop]) => {
    const base = schemaToZod(prop, indent + 1);
    return `${pad}${key}: ${req.has(key) ? base : `${base}.optional()`},`;
  });
  return `z.object({\n${lines.join("\n")}\n${closePad}})`;
}

export function generateArtifacts(
  collectionName: string,
  v1Schema: JSONSchema7,
  steps: readonly LensStep[]
): GeneratedArtifacts {
  const v2Schema = evolveSchema(v1Schema, steps);
  const tsInterfaces = [
    `export interface RecordV1 ${objectSchemaToTs(v1Schema, 0)}`,
    "",
    `export interface RecordV2 ${objectSchemaToTs(v2Schema, 0)}`,
  ].join("\n");
  const zodSchemas = [
    `import { z } from "zod";`,
    "",
    `export const RecordV1Schema = ${objectSchemaToZod(v1Schema, 0)};`,
    "",
    `export const RecordV2Schema = ${objectSchemaToZod(v2Schema, 0)};`,
  ].join("\n");
  return {
    tsInterfaces,
    zodSchemas,
    fetchClientSdk: buildFetchClientSdk(collectionName),
  };
}
