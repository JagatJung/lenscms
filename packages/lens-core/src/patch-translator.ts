import { applyPatch } from "./patch-engine.js";
import { stepPatchBackward, stepPatchForward } from "./primitives/index.js";
import type { JsonPatchOp, JsonValue, LensStep } from "./types.js";

export function translatePatchForward(
  ops: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonPatchOp[] {
  let current: JsonPatchOp[] = ops.map((op) => ({ ...op }));
  for (const step of steps) {
    current = stepPatchForward(current, step);
  }
  return current;
}

export function translatePatchBackward(
  ops: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonPatchOp[] {
  let current: JsonPatchOp[] = ops.map((op) => ({ ...op }));
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step !== undefined) {
      current = stepPatchBackward(current, step);
    }
  }
  return current;
}

export function applyV1PatchToV2(
  currentV2Doc: JsonValue,
  v1PatchOps: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): JsonValue {
  const translatedOps = translatePatchForward(v1PatchOps, steps);
  return applyPatch(currentV2Doc, translatedOps);
}
