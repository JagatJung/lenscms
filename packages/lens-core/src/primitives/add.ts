import {
  cloneJson,
  deleteAtPointer,
  getAtPointer,
  hasPointer,
  setAtPointer,
} from "../json-pointer.js";
import type { AddStep, JsonPatchOp, PrimitiveLens } from "../types.js";
import { isPathOrDescendant, normalizePointer } from "./patch-helpers.js";

export const addLens: PrimitiveLens<AddStep> = {
  transformForward(doc, step, baseDoc) {
    const ptr = normalizePointer(step.path);
    if (baseDoc !== undefined && hasPointer(baseDoc, ptr)) {
      const preserved = getAtPointer(baseDoc, ptr);
      if (preserved !== undefined) return setAtPointer(doc, ptr, preserved);
    }
    if (hasPointer(doc, ptr)) return cloneJson(doc);
    return setAtPointer(doc, ptr, step.defaultValue);
  },

  transformBackward(doc, step) {
    const ptr = normalizePointer(step.path);
    return deleteAtPointer(cloneJson(doc), ptr);
  },

  translatePatchForward(ops): JsonPatchOp[] {
    return ops.map((op) => ({ ...op }));
  },

  translatePatchBackward(ops, step): JsonPatchOp[] {
    const ptr = normalizePointer(step.path);
    return ops.filter(
      (op) =>
        !isPathOrDescendant(op.path, ptr) &&
        !((op.op === "move" || op.op === "copy") && isPathOrDescendant(op.from, ptr))
    );
  },
};
