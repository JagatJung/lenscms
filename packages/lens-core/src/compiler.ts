import type { CompiledLens, CompiledStep } from "./compiled-types.js";
import { parsePointer } from "./json-pointer.js";
import { joinContainerField, normalizePointer } from "./primitives/patch-helpers.js";
import type { JsonValue, LensStep } from "./types.js";

function toLookupMap(record: Record<string, JsonValue>): Map<string, JsonValue> {
  const map = new Map<string, JsonValue>();
  for (const [k, v] of Object.entries(record)) {
    map.set(k, v);
  }
  return map;
}

function compileStep(step: LensStep): CompiledStep {
  switch (step.kind) {
    case "rename": {
      const fromPtr = normalizePointer(step.from);
      const toPtr = normalizePointer(step.to);
      return {
        kind: "rename",
        fromPtr,
        toPtr,
        fromPrefixSlash: fromPtr + "/",
        toPrefixSlash: toPtr + "/",
        fromSegs: parsePointer(fromPtr),
        toSegs: parsePointer(toPtr),
      };
    }
    case "add": {
      const ptr = normalizePointer(step.path);
      return { kind: "add", ptr, prefixSlash: ptr + "/", segs: parsePointer(ptr), defaultValue: step.defaultValue };
    }
    case "remove": {
      const ptr = normalizePointer(step.path);
      return { kind: "remove", ptr, prefixSlash: ptr + "/", segs: parsePointer(ptr), fallbackValue: step.fallbackValue };
    }
    case "plunge":
    case "hoist": {
      const fieldPtr = normalizePointer(step.field);
      const containerPtr = normalizePointer(step.container);
      const targetPtr = joinContainerField(containerPtr, fieldPtr);
      return {
        kind: step.kind,
        fieldPtr,
        containerPtr,
        targetPtr,
        fieldPrefixSlash: fieldPtr + "/",
        targetPrefixSlash: targetPtr + "/",
        fieldSegs: parsePointer(fieldPtr),
        containerSegs: parsePointer(containerPtr),
        targetSegs: parsePointer(targetPtr),
      };
    }
    case "wrap":
    case "unwrap": {
      const ptr = normalizePointer(step.path);
      const zeroPtr = `${ptr}/0`;
      return { kind: step.kind, ptr, prefixSlash: ptr + "/", zeroPtr, zeroPrefixSlash: zeroPtr + "/", segs: parsePointer(ptr) };
    }
    case "convert": {
      const ptr = normalizePointer(step.path);
      return {
        kind: "convert",
        ptr,
        segs: parsePointer(ptr),
        forwardLookup: toLookupMap(step.forwardMap),
        reverseLookup: toLookupMap(step.reverseMap),
      };
    }
  }
}

export function compileLens(steps: readonly LensStep[]): CompiledLens {
  const compiled = steps.map(compileStep);
  let needsBaseForward = false;
  let needsBaseBackward = false;
  for (const s of compiled) {
    if (s.kind === "add" || s.kind === "wrap" || s.kind === "unwrap" || s.kind === "hoist") {
      needsBaseForward = true;
    }
    if (s.kind === "remove" || s.kind === "plunge" || s.kind === "wrap" || s.kind === "unwrap") {
      needsBaseBackward = true;
    }
  }
  return { steps: compiled, needsBaseForward, needsBaseBackward };
}

export function invertStep(step: LensStep): LensStep {
  switch (step.kind) {
    case "rename":
      return { kind: "rename", from: step.to, to: step.from };
    case "add":
      return { kind: "remove", path: step.path, fallbackValue: step.defaultValue };
    case "remove":
      return { kind: "add", path: step.path, defaultValue: step.fallbackValue };
    case "plunge":
      return { kind: "hoist", container: step.container, field: step.field };
    case "hoist":
      return { kind: "plunge", field: step.field, container: step.container };
    case "wrap":
      return { kind: "unwrap", path: step.path };
    case "unwrap":
      return { kind: "wrap", path: step.path };
    case "convert":
      return { kind: "convert", path: step.path, forwardMap: step.reverseMap, reverseMap: step.forwardMap };
  }
}

export function invertLens(steps: readonly LensStep[]): LensStep[] {
  return steps.slice().reverse().map(invertStep);
}

export function composeLens(...pipelines: readonly (readonly LensStep[])[]): LensStep[] {
  const composed: LensStep[] = [];
  for (const pipeline of pipelines) {
    for (const step of pipeline) {
      composed.push(step);
    }
  }
  return composed;
}
