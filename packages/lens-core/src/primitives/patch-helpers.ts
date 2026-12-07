import {
  deleteAtPointer,
  formatPointer,
  getAtPointer,
  hasPointer,
  isJsonObject,
  parsePointer,
} from "../json-pointer.js";
import type { JsonPatchOp, JsonValue } from "../types.js";

export function normalizePointer(pointer: string): string {
  if (pointer === "" || pointer.startsWith("/")) return pointer;
  return "/" + pointer;
}

export function joinContainerField(container: string, field: string): string {
  const containerSegs = parsePointer(normalizePointer(container));
  const fieldSegs = parsePointer(normalizePointer(field));
  const lastField = fieldSegs[fieldSegs.length - 1];
  if (lastField === undefined) return normalizePointer(container);
  return formatPointer([...containerSegs, lastField]);
}

export function isPathOrDescendant(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(prefix + "/");
}

export function rewritePointerPrefix(
  pointer: string,
  fromPrefix: string,
  toPrefix: string
): string {
  if (pointer === fromPrefix) return toPrefix;
  if (pointer.startsWith(fromPrefix + "/")) {
    return toPrefix + pointer.slice(fromPrefix.length);
  }
  return pointer;
}

export function mapOpPaths(
  op: JsonPatchOp,
  fn: (pointer: string) => string
): JsonPatchOp {
  const path = fn(op.path);
  if (op.op === "move" || op.op === "copy") {
    return { ...op, from: fn(op.from), path };
  }
  return { ...op, path };
}

export function cleanupEmptyContainer(
  doc: JsonValue,
  containerPtr: string,
  baseDoc?: JsonValue
): JsonValue {
  const containerVal = getAtPointer(doc, containerPtr);
  if (
    isJsonObject(containerVal) &&
    Object.keys(containerVal).length === 0 &&
    (baseDoc === undefined || !hasPointer(baseDoc, containerPtr))
  ) {
    return deleteAtPointer(doc, containerPtr);
  }
  return doc;
}
