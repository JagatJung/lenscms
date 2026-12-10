import { isJsonArray, isJsonObject, parseArrayIndex } from "./json-pointer.js";
import type { JsonValue } from "./types.js";

/** Mutates `doc` in place; caller must ensure `doc` is already an isolated clone. */
export function setAtSegmentsMut(
  doc: JsonValue,
  segments: readonly string[],
  value: JsonValue
): JsonValue {
  if (segments.length === 0) return value;
  let cur: JsonValue = doc;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]!;
    if (isJsonArray(cur)) {
      const idx = parseArrayIndex(seg, cur.length, false);
      if (idx === undefined) throw new Error(`Invalid array index "${seg}" at depth ${i}`);
      const existing = cur[idx];
      if (existing === undefined) throw new Error(`Missing array element at ${idx}`);
      cur = existing;
    } else if (isJsonObject(cur)) {
      let next = Object.prototype.hasOwnProperty.call(cur, seg) ? cur[seg] : undefined;
      if (next === undefined || (!isJsonObject(next) && !isJsonArray(next))) {
        next = {};
        cur[seg] = next;
      }
      cur = next;
    } else {
      return doc;
    }
  }
  const last = segments[segments.length - 1]!;
  if (isJsonArray(cur)) {
    const idx = parseArrayIndex(last, cur.length, true);
    if (idx === undefined) throw new Error(`Invalid array index "${last}"`);
    if (idx === cur.length) cur.push(value);
    else cur[idx] = value;
  } else if (isJsonObject(cur)) {
    cur[last] = value;
  }
  return doc;
}

/** Mutates `doc` in place; caller must ensure `doc` is already an isolated clone. */
export function deleteAtSegmentsMut(
  doc: JsonValue,
  segments: readonly string[]
): JsonValue {
  if (segments.length === 0) return doc;
  let cur: JsonValue | undefined = doc;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i]!;
    if (isJsonArray(cur)) {
      const idx = parseArrayIndex(seg, cur.length, false);
      if (idx === undefined) return doc;
      cur = cur[idx];
    } else if (isJsonObject(cur)) {
      if (!Object.prototype.hasOwnProperty.call(cur, seg)) return doc;
      cur = cur[seg];
    } else {
      return doc;
    }
  }
  const last = segments[segments.length - 1]!;
  if (isJsonArray(cur)) {
    const idx = parseArrayIndex(last, cur.length, false);
    if (idx !== undefined) cur.splice(idx, 1);
  } else if (isJsonObject(cur)) {
    delete cur[last];
  }
  return doc;
}
