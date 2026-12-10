import {
  cloneJson,
  deleteAtPointer,
  getAtPointer,
  isJsonArray,
  setAtPointer,
} from "../json-pointer.js";
import type { JsonPatchOp, JsonValue, PrimitiveLens, WrapStep } from "../types.js";
import { normalizePointer, rewritePointerPrefix } from "./patch-helpers.js";

export function wrapAtPath(doc: JsonValue, rawPath: string, baseDoc?: JsonValue): JsonValue {
  const ptr = normalizePointer(rawPath);
  const val = getAtPointer(doc, ptr);
  if (val === undefined) return cloneJson(doc);
  const baseArr = baseDoc !== undefined ? getAtPointer(baseDoc, ptr) : undefined;
  const tail = isJsonArray(baseArr) && baseArr.length > 1 ? cloneJson(baseArr.slice(1)) : [];
  return setAtPointer(doc, ptr, [cloneJson(val), ...tail]);
}

export function unwrapAtPath(doc: JsonValue, rawPath: string): JsonValue {
  const ptr = normalizePointer(rawPath);
  const val = getAtPointer(doc, ptr);
  if (!isJsonArray(val)) return cloneJson(doc);
  if (val.length === 0 || val[0] === undefined) return deleteAtPointer(cloneJson(doc), ptr);
  return setAtPointer(doc, ptr, val[0]);
}

export function translateScalarToArrayOps(
  ops: readonly JsonPatchOp[],
  rawPath: string
): JsonPatchOp[] {
  const ptr = normalizePointer(rawPath);
  const rewriteFrom = (p: string): string =>
    p === ptr || p.startsWith(ptr + "/") ? rewritePointerPrefix(p, ptr, `${ptr}/0`) : p;
  return ops.map((op) => {
    if (op.path === ptr) {
      if (op.op === "replace") return { op: "replace", path: `${ptr}/0`, value: op.value };
      if (op.op === "add") return { op: "add", path: ptr, value: [op.value] };
      if (op.op === "remove") return { op: "remove", path: `${ptr}/0` };
      return { ...op, from: rewriteFrom(op.from), path: `${ptr}/0` };
    }
    if (op.op === "move" || op.op === "copy") {
      return { ...op, from: rewriteFrom(op.from), path: rewriteFrom(op.path) };
    }
    if (op.path.startsWith(ptr + "/")) {
      return { ...op, path: rewritePointerPrefix(op.path, ptr, `${ptr}/0`) };
    }
    return { ...op };
  });
}

function translateSingleArrayOp(
  op: JsonPatchOp,
  ptr: string,
  zeroPtr: string
): JsonPatchOp | undefined {
  if (op.path === zeroPtr) return { ...op, path: ptr };
  if (op.path.startsWith(zeroPtr + "/")) {
    return { ...op, path: rewritePointerPrefix(op.path, zeroPtr, ptr) };
  }
  if (op.path !== ptr) return op.path.startsWith(ptr + "/") ? undefined : { ...op };
  if ((op.op === "add" || op.op === "replace") && isJsonArray(op.value)) {
    const first = op.value[0];
    return first !== undefined ? { op: op.op, path: ptr, value: first } : { op: "remove", path: ptr };
  }
  return op.op === "remove" ? { op: "remove", path: ptr } : undefined;
}

export function translateArrayToScalarOps(
  ops: readonly JsonPatchOp[],
  rawPath: string
): JsonPatchOp[] {
  const ptr = normalizePointer(rawPath);
  const zeroPtr = `${ptr}/0`;
  const out: JsonPatchOp[] = [];
  for (const op of ops) {
    const mapped = translateSingleArrayOp(op, ptr, zeroPtr);
    if (mapped !== undefined) out.push(mapped);
  }
  return out;
}

export const wrapLens: PrimitiveLens<WrapStep> = {
  transformForward: (doc, step, baseDoc) => wrapAtPath(doc, step.path, baseDoc),
  transformBackward: (doc, step) => unwrapAtPath(doc, step.path),
  translatePatchForward: (ops, step) => translateScalarToArrayOps(ops, step.path),
  translatePatchBackward: (ops, step) => translateArrayToScalarOps(ops, step.path),
};
