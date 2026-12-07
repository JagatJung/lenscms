import { cloneJson } from "./json-pointer.js";
import { stepBackward, stepForward } from "./primitives/index.js";
import type { JsonValue, LensStep } from "./types.js";

function buildBackwardBases(
  baseV2Doc: JsonValue,
  steps: readonly LensStep[]
): JsonValue[] {
  const bases: JsonValue[] = new Array<JsonValue>(steps.length + 1);
  bases[steps.length] = baseV2Doc;
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    const nextBase = bases[i + 1];
    if (step !== undefined && nextBase !== undefined) {
      bases[i] = stepBackward(nextBase, step);
    }
  }
  return bases;
}

function buildForwardBases(
  baseV1Doc: JsonValue,
  steps: readonly LensStep[]
): JsonValue[] {
  const bases: JsonValue[] = new Array<JsonValue>(steps.length + 1);
  bases[0] = baseV1Doc;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const prevBase = bases[i];
    if (step !== undefined && prevBase !== undefined) {
      bases[i + 1] = stepForward(prevBase, step);
    }
  }
  return bases;
}

export function transformForward(
  v1Doc: JsonValue,
  steps: readonly LensStep[],
  baseV2Doc?: JsonValue
): JsonValue {
  let current = cloneJson(v1Doc);
  const bases = baseV2Doc !== undefined ? buildBackwardBases(baseV2Doc, steps) : undefined;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step !== undefined) {
      current = stepForward(current, step, bases?.[i + 1]);
    }
  }
  return current;
}

export function transformBackward(
  v2Doc: JsonValue,
  steps: readonly LensStep[],
  baseV1Doc?: JsonValue
): JsonValue {
  let current = cloneJson(v2Doc);
  const bases = baseV1Doc !== undefined ? buildForwardBases(baseV1Doc, steps) : undefined;
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step !== undefined) {
      current = stepBackward(current, step, bases?.[i]);
    }
  }
  return current;
}
