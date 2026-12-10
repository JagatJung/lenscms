import {
  cloneJson,
  deleteAtPointer,
  formatPointer,
  getAtPointer,
  hasPointer,
  isJsonArray,
  isJsonObject,
  parseArrayIndex,
  parsePointer,
  setAtPointer,
} from "./json-pointer.js";
import type { JsonArray, JsonObject, JsonPatchOp, JsonValue } from "./types.js";

export function applyPatch(doc: JsonValue, ops: readonly JsonPatchOp[]): JsonValue {
  let current = cloneJson(doc);
  for (const op of ops) {
    current = applySingleOp(current, op);
  }
  return current;
}

function applySingleOp(doc: JsonValue, op: JsonPatchOp): JsonValue {
  switch (op.op) {
    case "add":
      return applyAdd(doc, op.path, op.value);
    case "remove":
      return applyRemove(doc, op.path);
    case "replace":
      return applyReplace(doc, op.path, op.value);
    case "move":
      return applyMove(doc, op.from, op.path);
    case "copy":
      return applyCopy(doc, op.from, op.path);
  }
}

function applyAdd(doc: JsonValue, path: string, value: JsonValue): JsonValue {
  if (path === "") return cloneJson(value);
  const segs = parsePointer(path);
  const last = segs[segs.length - 1];
  const parentPath = formatPointer(segs.slice(0, -1));
  const parent = getAtPointer(doc, parentPath);
  if (parent === undefined || last === undefined) {
    throw new Error(`Parent path does not exist: "${parentPath}"`);
  }
  if (isJsonArray(parent)) {
    const idx = parseArrayIndex(last, parent.length, true);
    if (idx === undefined) throw new Error(`Invalid array index "${last}"`);
    const next = parent.slice();
    next.splice(idx, 0, cloneJson(value));
    return setAtPointer(doc, parentPath, next);
  }
  if (!isJsonObject(parent)) throw new Error(`Target parent is not a container`);
  return setAtPointer(doc, path, value);
}

function applyRemove(doc: JsonValue, path: string): JsonValue {
  if (path === "" || !hasPointer(doc, path)) {
    throw new Error(`Cannot remove missing path: "${path}"`);
  }
  return deleteAtPointer(doc, path);
}

function applyReplace(doc: JsonValue, path: string, value: JsonValue): JsonValue {
  if (path === "") return cloneJson(value);
  if (!hasPointer(doc, path)) {
    throw new Error(`Cannot replace missing path: "${path}"`);
  }
  return setAtPointer(doc, path, value);
}

function applyMove(doc: JsonValue, from: string, path: string): JsonValue {
  if (from === path) return doc;
  if (path.startsWith(from + "/")) {
    throw new Error(`Cannot move "${from}" into its own child "${path}"`);
  }
  const val = getAtPointer(doc, from);
  if (val === undefined) throw new Error(`Missing move source: "${from}"`);
  return applyAdd(applyRemove(doc, from), path, val);
}

function applyCopy(doc: JsonValue, from: string, path: string): JsonValue {
  const val = getAtPointer(doc, from);
  if (val === undefined) throw new Error(`Missing copy source: "${from}"`);
  return applyAdd(doc, path, val);
}

export function diffDocs(before: JsonValue, after: JsonValue): JsonPatchOp[] {
  const ops: JsonPatchOp[] = [];
  collectDiff(before, after, [], ops);
  return ops;
}

function collectDiff(
  before: JsonValue,
  after: JsonValue,
  segs: string[],
  ops: JsonPatchOp[]
): void {
  if (before === after) return;
  if (isJsonObject(before) && isJsonObject(after)) {
    diffObjects(before, after, segs, ops);
    return;
  }
  if (isJsonArray(before) && isJsonArray(after)) {
    diffArrays(before, after, segs, ops);
    return;
  }
  ops.push({ op: "replace", path: formatPointer(segs), value: cloneJson(after) });
}

function diffObjects(
  before: JsonObject,
  after: JsonObject,
  segs: string[],
  ops: JsonPatchOp[]
): void {
  for (const key of Object.keys(before)) {
    if (!Object.prototype.hasOwnProperty.call(after, key)) {
      segs.push(key);
      ops.push({ op: "remove", path: formatPointer(segs) });
      segs.pop();
    }
  }
  for (const key of Object.keys(after)) {
    const afterVal = after[key];
    if (afterVal === undefined) continue;
    segs.push(key);
    if (!Object.prototype.hasOwnProperty.call(before, key)) {
      ops.push({ op: "add", path: formatPointer(segs), value: cloneJson(afterVal) });
    } else {
      const beforeVal = before[key];
      if (beforeVal !== undefined) collectDiff(beforeVal, afterVal, segs, ops);
    }
    segs.pop();
  }
}

function diffArrays(
  before: JsonArray,
  after: JsonArray,
  segs: string[],
  ops: JsonPatchOp[]
): void {
  const minLen = Math.min(before.length, after.length);
  for (let i = 0; i < minLen; i++) {
    const b = before[i];
    const a = after[i];
    if (b !== undefined && a !== undefined) {
      segs.push(String(i));
      collectDiff(b, a, segs, ops);
      segs.pop();
    }
  }
  for (let i = before.length - 1; i >= after.length; i--) {
    segs.push(String(i));
    ops.push({ op: "remove", path: formatPointer(segs) });
    segs.pop();
  }
  for (let i = before.length; i < after.length; i++) {
    const a = after[i];
    if (a !== undefined) {
      segs.push(String(i));
      ops.push({ op: "add", path: formatPointer(segs), value: cloneJson(a) });
      segs.pop();
    }
  }
}

export function deepEqual(a: JsonValue | undefined, b: JsonValue | undefined): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined || a === null || b === null) return false;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isJsonObject(a) && isJsonObject(b)) {
    const keysA = Object.keys(a);
    if (keysA.length !== Object.keys(b).length) return false;
    return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}
