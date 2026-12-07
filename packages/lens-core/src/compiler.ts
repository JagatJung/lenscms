import type { LensStep } from "./types.js";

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
      return {
        kind: "convert",
        path: step.path,
        forwardMap: step.reverseMap,
        reverseMap: step.forwardMap,
      };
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
