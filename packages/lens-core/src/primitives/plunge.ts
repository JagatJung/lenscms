import { cloneJson, deleteAtPointer, getAtPointer, setAtPointer } from "../json-pointer.js";
import type { JsonPatchOp, PlungeStep, PrimitiveLens } from "../types.js";
import {
  cleanupEmptyContainer,
  joinContainerField,
  mapOpPaths,
  normalizePointer,
  rewritePointerPrefix,
} from "./patch-helpers.js";

export const plungeLens: PrimitiveLens<PlungeStep> = {
  transformForward(doc, step) {
    const fieldPtr = normalizePointer(step.field);
    const targetPtr = joinContainerField(step.container, step.field);
    const val = getAtPointer(doc, fieldPtr);
    if (val === undefined) return cloneJson(doc);
    return setAtPointer(deleteAtPointer(doc, fieldPtr), targetPtr, val);
  },

  transformBackward(doc, step, baseDoc) {
    const fieldPtr = normalizePointer(step.field);
    const containerPtr = normalizePointer(step.container);
    const targetPtr = joinContainerField(step.container, step.field);
    const val = getAtPointer(doc, targetPtr);
    if (val === undefined) return cloneJson(doc);
    const moved = setAtPointer(deleteAtPointer(doc, targetPtr), fieldPtr, val);
    return cleanupEmptyContainer(moved, containerPtr, baseDoc);
  },

  translatePatchForward(ops, step): JsonPatchOp[] {
    const fieldPtr = normalizePointer(step.field);
    const targetPtr = joinContainerField(step.container, step.field);
    return ops.map((op) => mapOpPaths(op, (p) => rewritePointerPrefix(p, fieldPtr, targetPtr)));
  },

  translatePatchBackward(ops, step): JsonPatchOp[] {
    const fieldPtr = normalizePointer(step.field);
    const targetPtr = joinContainerField(step.container, step.field);
    return ops.map((op) => mapOpPaths(op, (p) => rewritePointerPrefix(p, targetPtr, fieldPtr)));
  },
};
