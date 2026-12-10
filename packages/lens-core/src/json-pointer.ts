import type { JsonArray, JsonObject, JsonValue } from "./types.js";

export function isJsonObject(val: JsonValue | undefined): val is JsonObject {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

export function isJsonArray(val: JsonValue | undefined): val is JsonArray {
  return Array.isArray(val);
}

export function escapeSegment(segment: string): string {
  return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}

export function unescapeSegment(segment: string): string {
  return segment.replace(/~1/g, "/").replace(/~0/g, "~");
}

export function parsePointer(pointer: string): string[] {
  if (pointer === "") return [];
  if (!pointer.startsWith("/")) {
    throw new Error(`Invalid JSON Pointer: "${pointer}"`);
  }
  return pointer.slice(1).split("/").map(unescapeSegment);
}

export function formatPointer(segments: readonly string[]): string {
  if (segments.length === 0) return "";
  return "/" + segments.map(escapeSegment).join("/");
}

export function cloneJson<T extends JsonValue>(val: T): T {
  if (val === null || typeof val !== "object") return val;
  if (Array.isArray(val)) {
    return val.map((item) => cloneJson(item)) as T;
  }
  const out: JsonObject = {};
  for (const [k, v] of Object.entries(val)) {
    out[k] = cloneJson(v);
  }
  return out as T;
}

export function getAtSegments(
  doc: JsonValue,
  segments: readonly string[]
): JsonValue | undefined {
  let cur: JsonValue | undefined = doc;
  for (const seg of segments) {
    if (isJsonArray(cur)) {
      const idx = parseArrayIndex(seg, cur.length, false);
      if (idx === undefined) return undefined;
      cur = cur[idx];
    } else if (isJsonObject(cur)) {
      if (!Object.prototype.hasOwnProperty.call(cur, seg)) return undefined;
      cur = cur[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

export function getAtPointer(doc: JsonValue, pointer: string): JsonValue | undefined {
  return getAtSegments(doc, parsePointer(pointer));
}

export function hasPointer(doc: JsonValue, pointer: string): boolean {
  return getAtPointer(doc, pointer) !== undefined;
}

export function setAtPointer(
  doc: JsonValue,
  pointer: string,
  value: JsonValue
): JsonValue {
  const segments = parsePointer(pointer);
  if (segments.length === 0) return cloneJson(value);
  return setRecursive(doc, segments, 0, cloneJson(value));
}

export function deleteAtPointer(doc: JsonValue, pointer: string): JsonValue {
  const segments = parsePointer(pointer);
  if (segments.length === 0) return doc;
  return deleteRecursive(doc, segments, 0);
}

export function parseArrayIndex(
  seg: string,
  length: number,
  allowAppend: boolean
): number | undefined {
  if (seg === "-" && allowAppend) return length;
  if (!/^(0|[1-9][0-9]*)$/.test(seg)) return undefined;
  const idx = Number(seg);
  if (idx < 0 || idx >= length) return undefined;
  return idx;
}

function setRecursive(
  node: JsonValue,
  segments: readonly string[],
  depth: number,
  value: JsonValue
): JsonValue {
  const seg = segments[depth];
  if (seg === undefined) return value;
  const isLast = depth === segments.length - 1;
  if (isJsonArray(node)) {
    return setInArray(node, seg, segments, depth, isLast, value);
  }
  const obj: JsonObject = isJsonObject(node) ? { ...node } : {};
  const child = Object.prototype.hasOwnProperty.call(obj, seg) ? obj[seg] : undefined;
  obj[seg] = isLast
    ? value
    : setRecursive(child ?? {}, segments, depth + 1, value);
  return obj;
}

function setInArray(
  arr: JsonArray,
  seg: string,
  segments: readonly string[],
  depth: number,
  isLast: boolean,
  value: JsonValue
): JsonArray {
  const idx = parseArrayIndex(seg, arr.length, isLast);
  if (idx === undefined) {
    throw new Error(`Invalid array index "${seg}" at depth ${depth}`);
  }
  const next = arr.slice();
  if (isLast) {
    if (idx === next.length) next.push(value);
    else next[idx] = value;
  } else {
    const existing = next[idx];
    if (existing === undefined) throw new Error(`Missing array element at ${idx}`);
    next[idx] = setRecursive(existing, segments, depth + 1, value);
  }
  return next;
}

function deleteRecursive(
  node: JsonValue,
  segments: readonly string[],
  depth: number
): JsonValue {
  const seg = segments[depth];
  if (seg === undefined) return node;
  const isLast = depth === segments.length - 1;
  if (isJsonArray(node)) {
    const idx = parseArrayIndex(seg, node.length, false);
    if (idx === undefined) return node;
    const next = node.slice();
    if (isLast) {
      next.splice(idx, 1);
      return next;
    }
    const existing = next[idx];
    if (existing !== undefined) {
      next[idx] = deleteRecursive(existing, segments, depth + 1);
    }
    return next;
  }
  if (!isJsonObject(node) || !Object.prototype.hasOwnProperty.call(node, seg)) {
    return node;
  }
  const next: JsonObject = { ...node };
  if (isLast) {
    delete next[seg];
    return next;
  }
  const child = next[seg];
  if (child !== undefined) {
    next[seg] = deleteRecursive(child, segments, depth + 1);
  }
  return next;
}
