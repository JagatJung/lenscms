import type { CompiledStep } from "./compiled-types.js";
import { cloneJson, isJsonArray } from "./json-pointer.js";
import type { JsonPatchOp, JsonValue } from "./types.js";

function matchesPrefix(path: string, prefix: string, prefixSlash: string): boolean {
  return path === prefix || path.startsWith(prefixSlash);
}

function rewritePrefix(path: string, fromPtr: string, fromSlash: string, toPtr: string): string {
  if (path === fromPtr) return toPtr;
  if (path.startsWith(fromSlash)) return toPtr + path.slice(fromPtr.length);
  return path;
}

function rewriteOp(op: JsonPatchOp, fn: (p: string) => string): JsonPatchOp {
  const path = fn(op.path);
  if (op.op === "move" || op.op === "copy") {
    const from = fn(op.from);
    if (path === op.path && from === op.from) return op;
    return { ...op, from, path };
  }
  return path === op.path ? op : { ...op, path };
}

function filterOutPrefix(ops: JsonPatchOp[], prefix: string, prefixSlash: string): JsonPatchOp[] {
  let changed = false;
  for (const op of ops) {
    if (
      matchesPrefix(op.path, prefix, prefixSlash) ||
      ((op.op === "move" || op.op === "copy") && matchesPrefix(op.from, prefix, prefixSlash))
    ) {
      changed = true;
      break;
    }
  }
  if (!changed) return ops;
  return ops.filter(
    (op) =>
      !matchesPrefix(op.path, prefix, prefixSlash) &&
      !((op.op === "move" || op.op === "copy") && matchesPrefix(op.from, prefix, prefixSlash))
  );
}

function mapWrapForward(ops: JsonPatchOp[], ptr: string, prefixSlash: string, zeroPtr: string): JsonPatchOp[] {
  const rewriteFrom = (p: string): string =>
    p === ptr ? zeroPtr : p.startsWith(prefixSlash) ? rewritePrefix(p, ptr, prefixSlash, zeroPtr) : p;
  return ops.map((op) => {
    if (op.path === ptr) {
      if (op.op === "replace") return { op: "replace", path: zeroPtr, value: op.value };
      if (op.op === "add") return { op: "add", path: ptr, value: [op.value] };
      if (op.op === "remove") return { op: "remove", path: zeroPtr };
      return { ...op, from: rewriteFrom(op.from), path: zeroPtr };
    }
    return rewriteOp(op, rewriteFrom);
  });
}

function mapWrapBackward(
  ops: JsonPatchOp[],
  ptr: string,
  prefixSlash: string,
  zeroPtr: string,
  zeroSlash: string
): JsonPatchOp[] {
  const out: JsonPatchOp[] = [];
  for (const op of ops) {
    if ((op.op === "move" || op.op === "copy") && matchesPrefix(op.from, ptr, prefixSlash) && !matchesPrefix(op.from, zeroPtr, zeroSlash)) {
      continue;
    }
    const nextFrom = (op.op === "move" || op.op === "copy") ? rewritePrefix(op.from, zeroPtr, zeroSlash, ptr) : undefined;
    if (matchesPrefix(op.path, zeroPtr, zeroSlash)) {
      const path = rewritePrefix(op.path, zeroPtr, zeroSlash, ptr);
      out.push(nextFrom !== undefined ? { ...(op as Extract<JsonPatchOp, { from: string }>), from: nextFrom, path } : { ...op, path });
    } else if (op.path !== ptr) {
      if (!op.path.startsWith(prefixSlash)) {
        out.push(nextFrom !== undefined ? { ...(op as Extract<JsonPatchOp, { from: string }>), from: nextFrom } : op);
      }
    } else if ((op.op === "add" || op.op === "replace") && isJsonArray(op.value)) {
      const first = op.value[0];
      out.push(first !== undefined ? { op: op.op, path: ptr, value: first } : { op: "remove", path: ptr });
    } else if (op.op === "remove") {
      out.push({ op: "remove", path: ptr });
    }
  }
  return out;
}

function mapConvert(ops: JsonPatchOp[], ptr: string, lookup: Map<string, JsonValue>): JsonPatchOp[] {
  return ops.map((op) => {
    if (op.path === ptr && (op.op === "add" || op.op === "replace")) {
      const key = typeof op.value === "string" ? op.value : JSON.stringify(op.value);
      const mapped = lookup.get(key);
      if (mapped !== undefined) return { ...op, value: cloneJson(mapped) };
    }
    return op;
  });
}

export function execPatchStepForward(ops: JsonPatchOp[], step: CompiledStep): JsonPatchOp[] {
  switch (step.kind) {
    case "rename":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.fromPtr, step.fromPrefixSlash, step.toPtr)));
    case "add":
      return ops;
    case "remove":
      return filterOutPrefix(ops, step.ptr, step.prefixSlash);
    case "plunge":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.fieldPtr, step.fieldPrefixSlash, step.targetPtr)));
    case "hoist":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.targetPtr, step.targetPrefixSlash, step.fieldPtr)));
    case "wrap":
      return mapWrapForward(ops, step.ptr, step.prefixSlash, step.zeroPtr);
    case "unwrap":
      return mapWrapBackward(ops, step.ptr, step.prefixSlash, step.zeroPtr, step.zeroPrefixSlash);
    case "convert":
      return mapConvert(ops, step.ptr, step.forwardLookup);
  }
}

export function execPatchStepBackward(ops: JsonPatchOp[], step: CompiledStep): JsonPatchOp[] {
  switch (step.kind) {
    case "rename":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.toPtr, step.toPrefixSlash, step.fromPtr)));
    case "add":
      return filterOutPrefix(ops, step.ptr, step.prefixSlash);
    case "remove":
      return ops;
    case "plunge":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.targetPtr, step.targetPrefixSlash, step.fieldPtr)));
    case "hoist":
      return ops.map((op) => rewriteOp(op, (p) => rewritePrefix(p, step.fieldPtr, step.fieldPrefixSlash, step.targetPtr)));
    case "wrap":
      return mapWrapBackward(ops, step.ptr, step.prefixSlash, step.zeroPtr, step.zeroPrefixSlash);
    case "unwrap":
      return mapWrapForward(ops, step.ptr, step.prefixSlash, step.zeroPtr);
    case "convert":
      return mapConvert(ops, step.ptr, step.reverseLookup);
  }
}
