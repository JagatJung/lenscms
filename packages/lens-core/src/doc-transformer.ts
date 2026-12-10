import { execStepBackwardMut, execStepForwardMut } from "./compiled-exec.js";
import type { CompiledLens } from "./compiled-types.js";
import { compileLens } from "./compiler.js";
import { cloneJson } from "./json-pointer.js";
import type { JsonValue, LensStep } from "./types.js";

function buildBackwardBases(baseV2Doc: JsonValue, compiled: CompiledLens): JsonValue[] {
  const len = compiled.steps.length;
  const bases: JsonValue[] = new Array<JsonValue>(len + 1);
  bases[len] = baseV2Doc;
  for (let i = len - 1; i >= 0; i--) {
    const step = compiled.steps[i]!;
    const nextBase = cloneJson(bases[i + 1]!);
    bases[i] = execStepBackwardMut(nextBase, step);
  }
  return bases;
}

function buildForwardBases(baseV1Doc: JsonValue, compiled: CompiledLens): JsonValue[] {
  const len = compiled.steps.length;
  const bases: JsonValue[] = new Array<JsonValue>(len + 1);
  bases[0] = baseV1Doc;
  for (let i = 0; i < len; i++) {
    const step = compiled.steps[i]!;
    const prevBase = cloneJson(bases[i]!);
    bases[i + 1] = execStepForwardMut(prevBase, step);
  }
  return bases;
}

export function transformForwardCompiled(
  v1Doc: JsonValue,
  compiled: CompiledLens,
  baseV2Doc?: JsonValue
): JsonValue {
  let current = cloneJson(v1Doc);
  const bases =
    baseV2Doc !== undefined && compiled.needsBaseForward
      ? buildBackwardBases(baseV2Doc, compiled)
      : undefined;
  for (let i = 0; i < compiled.steps.length; i++) {
    current = execStepForwardMut(current, compiled.steps[i]!, bases?.[i + 1]);
  }
  return current;
}

export function transformBackwardCompiled(
  v2Doc: JsonValue,
  compiled: CompiledLens,
  baseV1Doc?: JsonValue
): JsonValue {
  let current = cloneJson(v2Doc);
  const bases =
    baseV1Doc !== undefined && compiled.needsBaseBackward
      ? buildForwardBases(baseV1Doc, compiled)
      : undefined;
  for (let i = compiled.steps.length - 1; i >= 0; i--) {
    current = execStepBackwardMut(current, compiled.steps[i]!, bases?.[i]);
  }
  return current;
}

export function transformForward(
  v1Doc: JsonValue,
  steps: readonly LensStep[],
  baseV2Doc?: JsonValue
): JsonValue {
  if (steps.length === 0) return cloneJson(v1Doc);
  return transformForwardCompiled(v1Doc, compileLens(steps), baseV2Doc);
}

export function transformBackward(
  v2Doc: JsonValue,
  steps: readonly LensStep[],
  baseV1Doc?: JsonValue
): JsonValue {
  if (steps.length === 0) return cloneJson(v2Doc);
  return transformBackwardCompiled(v2Doc, compileLens(steps), baseV1Doc);
}
