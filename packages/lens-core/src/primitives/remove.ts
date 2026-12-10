import {
  cloneJson,
  deleteAtPointer,
  getAtPointer,
  hasPointer,
  setAtPointer,
} from "../json-pointer.js";
import type { JsonPatchOp, PrimitiveLens, RemoveStep } from "../types.js";
import { isPathOrDescendant, normalizePointer } from "./patch-helpers.js";

export const removeLens: PrimitiveLens<RemoveStep> = {
  transformForward(doc, step) {
    const ptr = normalizePointer(step.path);
    return deleteAtPointer(cloneJson(doc), ptr);
  },

  transformBackward(doc, step, baseDoc) {
    const ptr = normalizePointer(step.path);
    if (baseDoc !== undefined && hasPointer(baseDoc, ptr)) {
      const preserved = getAtPointer(baseDoc, ptr);
      if (preserved !== undefined) return setAtPointer(doc, ptr, preserved);
    }
    if (hasPointer(doc, ptr)) return cloneJson(doc);
    return setAtPointer(doc, ptr, step.fallbackValue);
  },

  translatePatchForward(ops, step): JsonPatchOp[] {
    const ptr = normalizePointer(step.path);
    return ops.filter(
      (op) =>
        !isPathOrDescendant(op.path, ptr) &&
        !((op.op === "move" || op.op === "copy") && isPathOrDescendant(op.from, ptr))
    );
  },

  translatePatchBackward(ops): JsonPatchOp[] {
    return ops.map((op) => ({ ...op }));
  },
};
