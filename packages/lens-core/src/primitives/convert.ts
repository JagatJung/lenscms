import { cloneJson, getAtPointer, setAtPointer } from "../json-pointer.js";
import type { ConvertStep, JsonPatchOp, JsonValue, PrimitiveLens } from "../types.js";
import { normalizePointer } from "./patch-helpers.js";

function toLookupKey(val: JsonValue): string {
  return typeof val === "string" ? val : JSON.stringify(val);
}

function mapValue(val: JsonValue, mapping: Record<string, JsonValue>): JsonValue {
  const key = toLookupKey(val);
  if (Object.prototype.hasOwnProperty.call(mapping, key)) {
    const mapped = mapping[key];
    if (mapped !== undefined) return cloneJson(mapped);
  }
  return cloneJson(val);
}

function convertDoc(
  doc: JsonValue,
  rawPath: string,
  mapping: Record<string, JsonValue>
): JsonValue {
  const ptr = normalizePointer(rawPath);
  const val = getAtPointer(doc, ptr);
  if (val === undefined) return cloneJson(doc);
  return setAtPointer(doc, ptr, mapValue(val, mapping));
}

function convertOps(
  ops: readonly JsonPatchOp[],
  rawPath: string,
  mapping: Record<string, JsonValue>
): JsonPatchOp[] {
  const ptr = normalizePointer(rawPath);
  return ops.map((op) => {
    if (op.path === ptr && (op.op === "add" || op.op === "replace")) {
      return { ...op, value: mapValue(op.value, mapping) };
    }
    return { ...op };
  });
}

export const convertLens: PrimitiveLens<ConvertStep> = {
  transformForward(doc, step) {
    return convertDoc(doc, step.path, step.forwardMap);
  },
  transformBackward(doc, step) {
    return convertDoc(doc, step.path, step.reverseMap);
  },
  translatePatchForward(ops, step) {
    return convertOps(ops, step.path, step.forwardMap);
  },
  translatePatchBackward(ops, step) {
    return convertOps(ops, step.path, step.reverseMap);
  },
};
