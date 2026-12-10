import type { CompiledStep } from "./compiled-types.js";
import { cloneJson, getAtSegments, isJsonArray, isJsonObject } from "./json-pointer.js";
import { deleteAtSegmentsMut, setAtSegmentsMut } from "./json-pointer-mut.js";
import type { JsonValue } from "./types.js";

function moveMut(doc: JsonValue, fromSegs: readonly string[], toSegs: readonly string[]): JsonValue {
  const val = getAtSegments(doc, fromSegs);
  if (val === undefined) return doc;
  deleteAtSegmentsMut(doc, fromSegs);
  return setAtSegmentsMut(doc, toSegs, val);
}

function cleanupEmptyContainerMut(
  doc: JsonValue,
  containerSegs: readonly string[],
  baseDoc?: JsonValue
): JsonValue {
  const containerVal = getAtSegments(doc, containerSegs);
  if (
    isJsonObject(containerVal) &&
    Object.keys(containerVal).length === 0 &&
    (baseDoc === undefined || getAtSegments(baseDoc, containerSegs) === undefined)
  ) {
    return deleteAtSegmentsMut(doc, containerSegs);
  }
  return doc;
}

function wrapMut(doc: JsonValue, segs: readonly string[], baseDoc?: JsonValue): JsonValue {
  const val = getAtSegments(doc, segs);
  if (val === undefined) return doc;
  const baseArr = baseDoc !== undefined ? getAtSegments(baseDoc, segs) : undefined;
  const tail = isJsonArray(baseArr) && baseArr.length > 1 ? cloneJson(baseArr.slice(1)) : [];
  return setAtSegmentsMut(doc, segs, [val, ...tail]);
}

function unwrapMut(doc: JsonValue, segs: readonly string[]): JsonValue {
  const val = getAtSegments(doc, segs);
  if (!isJsonArray(val)) return doc;
  if (val.length === 0 || val[0] === undefined) return deleteAtSegmentsMut(doc, segs);
  return setAtSegmentsMut(doc, segs, val[0]);
}

function convertMut(doc: JsonValue, segs: readonly string[], lookup: Map<string, JsonValue>): JsonValue {
  const val = getAtSegments(doc, segs);
  if (val === undefined) return doc;
  const key = typeof val === "string" ? val : JSON.stringify(val);
  const mapped = lookup.get(key);
  if (mapped === undefined) return doc;
  return setAtSegmentsMut(doc, segs, cloneJson(mapped));
}

export function execStepForwardMut(doc: JsonValue, step: CompiledStep, baseDoc?: JsonValue): JsonValue {
  switch (step.kind) {
    case "rename":
      return moveMut(doc, step.fromSegs, step.toSegs);
    case "add": {
      if (baseDoc !== undefined) {
        const preserved = getAtSegments(baseDoc, step.segs);
        if (preserved !== undefined) return setAtSegmentsMut(doc, step.segs, cloneJson(preserved));
      }
      if (getAtSegments(doc, step.segs) !== undefined) return doc;
      return setAtSegmentsMut(doc, step.segs, cloneJson(step.defaultValue));
    }
    case "remove":
      return deleteAtSegmentsMut(doc, step.segs);
    case "plunge":
      return moveMut(doc, step.fieldSegs, step.targetSegs);
    case "hoist":
      return cleanupEmptyContainerMut(moveMut(doc, step.targetSegs, step.fieldSegs), step.containerSegs, baseDoc);
    case "wrap":
      return wrapMut(doc, step.segs, baseDoc);
    case "unwrap":
      return unwrapMut(doc, step.segs);
    case "convert":
      return convertMut(doc, step.segs, step.forwardLookup);
  }
}

export function execStepBackwardMut(doc: JsonValue, step: CompiledStep, baseDoc?: JsonValue): JsonValue {
  switch (step.kind) {
    case "rename":
      return moveMut(doc, step.toSegs, step.fromSegs);
    case "add":
      return deleteAtSegmentsMut(doc, step.segs);
    case "remove": {
      if (baseDoc !== undefined) {
        const preserved = getAtSegments(baseDoc, step.segs);
        if (preserved !== undefined) return setAtSegmentsMut(doc, step.segs, cloneJson(preserved));
      }
      if (getAtSegments(doc, step.segs) !== undefined) return doc;
      return setAtSegmentsMut(doc, step.segs, cloneJson(step.fallbackValue));
    }
    case "plunge":
      return cleanupEmptyContainerMut(moveMut(doc, step.targetSegs, step.fieldSegs), step.containerSegs, baseDoc);
    case "hoist":
      return moveMut(doc, step.fieldSegs, step.targetSegs);
    case "wrap":
      return unwrapMut(doc, step.segs);
    case "unwrap":
      return wrapMut(doc, step.segs, baseDoc);
    case "convert":
      return convertMut(doc, step.segs, step.reverseLookup);
  }
}
