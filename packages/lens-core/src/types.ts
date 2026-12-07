export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

export type JSONSchema7Type =
  | "object"
  | "array"
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "null";

export interface JSONSchema7 {
  $schema?: string;
  title?: string;
  description?: string;
  type?: JSONSchema7Type | JSONSchema7Type[];
  properties?: Record<string, JSONSchema7>;
  required?: string[];
  items?: JSONSchema7;
  enum?: JsonValue[];
  default?: JsonValue;
  additionalProperties?: boolean | JSONSchema7;
}

export type JsonPatchOp =
  | { op: "add"; path: string; value: JsonValue }
  | { op: "remove"; path: string }
  | { op: "replace"; path: string; value: JsonValue }
  | { op: "move"; from: string; path: string }
  | { op: "copy"; from: string; path: string };

export type RenameStep = { kind: "rename"; from: string; to: string };
export type AddStep = { kind: "add"; path: string; defaultValue: JsonValue };
export type RemoveStep = { kind: "remove"; path: string; fallbackValue: JsonValue };
export type PlungeStep = { kind: "plunge"; field: string; container: string };
export type HoistStep = { kind: "hoist"; container: string; field: string };
export type WrapStep = { kind: "wrap"; path: string };
export type UnwrapStep = { kind: "unwrap"; path: string };
export type ConvertStep = {
  kind: "convert";
  path: string;
  forwardMap: Record<string, JsonValue>;
  reverseMap: Record<string, JsonValue>;
};

export type LensStep =
  | RenameStep
  | AddStep
  | RemoveStep
  | PlungeStep
  | HoistStep
  | WrapStep
  | UnwrapStep
  | ConvertStep;

export interface PrimitiveLens<S extends LensStep = LensStep> {
  transformForward(doc: JsonValue, step: S, baseDoc?: JsonValue): JsonValue;
  transformBackward(doc: JsonValue, step: S, baseDoc?: JsonValue): JsonValue;
  translatePatchForward(ops: readonly JsonPatchOp[], step: S): JsonPatchOp[];
  translatePatchBackward(ops: readonly JsonPatchOp[], step: S): JsonPatchOp[];
}
