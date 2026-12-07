import {
  cloneJson,
  deleteAtPointer,
  getAtPointer,
  hasPointer,
  setAtPointer,
} from "../json-pointer.js";
import type { JsonPatchOp, JsonValue, PrimitiveLens, RenameStep } from "../types.js";
import { mapOpPaths, normalizePointer, rewritePointerPrefix } from "./patch-helpers.js";

function moveField(doc: JsonValue, from: string, to: string): JsonValue {
  const fromPtr = normalizePointer(from);
  const toPtr = normalizePointer(to);
  if (!hasPointer(doc, fromPtr)) return cloneJson(doc);
  const val = getAtPointer(doc, fromPtr);
  if (val === undefined) return cloneJson(doc);
  return setAtPointer(deleteAtPointer(doc, fromPtr), toPtr, val);
}

export const renameLens: PrimitiveLens<RenameStep> = {
  transformForward(doc, step) {
    return moveField(doc, step.from, step.to);
  },

  transformBackward(doc, step) {
    return moveField(doc, step.to, step.from);
  },

  translatePatchForward(ops, step): JsonPatchOp[] {
    const fromPtr = normalizePointer(step.from);
    const toPtr = normalizePointer(step.to);
    return ops.map((op) => mapOpPaths(op, (p) => rewritePointerPrefix(p, fromPtr, toPtr)));
  },

  translatePatchBackward(ops, step): JsonPatchOp[] {
    const fromPtr = normalizePointer(step.from);
    const toPtr = normalizePointer(step.to);
    return ops.map((op) => mapOpPaths(op, (p) => rewritePointerPrefix(p, toPtr, fromPtr)));
  },
};
