import { execPatchStepBackward, execPatchStepForward } from "./compiled-patch.js";
import type { CompiledLens } from "./compiled-types.js";
import { compileLens } from "./compiler.js";
import { applyPatch } from "./patch-engine.js";
import type { JsonPatchOp, JsonValue, LensStep } from "./types.js";

export function translatePatchForwardCompiled(
  ops: readonly JsonPatchOp[],
  compiled: CompiledLens
): JsonPatchOp[] {
  let current: JsonPatchOp[] = ops.map((op) => ({ ...op }));
  for (const step of compiled.steps) {
    current = execPatchStepForward(current, step);
  }
  return current;
}

export function translatePatchBackwardCompiled(
  ops: readonly JsonPatchOp[],
  compiled: CompiledLens
): JsonPatchOp[] {
  let current: JsonPatchOp[] = ops.map((op) => ({ ...op }));
  for (let i = compiled.steps.length - 1; i >= 0; i--) {
    current = execPatchStepBackward(current, compiled.steps[i]!);
  }
  return current;
}

export function translatePatchForward(
  ops: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonPatchOp[] {
  return translatePatchForwardCompiled(ops, compileLens(steps));
}

export function translatePatchBackward(
  ops: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonPatchOp[] {
  return translatePatchBackwardCompiled(ops, compileLens(steps));
}

export function applyV1PatchToV2(
  currentV2Doc: JsonValue,
  v1PatchOps: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonValue {
  const translatedOps = translatePatchForward(v1PatchOps, steps);
  return applyPatch(currentV2Doc, translatedOps);
}
