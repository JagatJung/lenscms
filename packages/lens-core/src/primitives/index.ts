import type { JsonPatchOp, JsonValue, LensStep } from "../types.js";
import { addLens } from "./add.js";
import { convertLens } from "./convert.js";
import { hoistLens } from "./hoist.js";
import { plungeLens } from "./plunge.js";
import { removeLens } from "./remove.js";
import { renameLens } from "./rename.js";
import { unwrapLens } from "./unwrap.js";
import { wrapLens } from "./wrap.js";

export function stepForward(doc: JsonValue, step: LensStep, baseDoc?: JsonValue): JsonValue {
  switch (step.kind) {
    case "rename": return renameLens.transformForward(doc, step, baseDoc);
    case "add": return addLens.transformForward(doc, step, baseDoc);
    case "remove": return removeLens.transformForward(doc, step, baseDoc);
    case "plunge": return plungeLens.transformForward(doc, step, baseDoc);
    case "hoist": return hoistLens.transformForward(doc, step, baseDoc);
    case "wrap": return wrapLens.transformForward(doc, step, baseDoc);
    case "unwrap": return unwrapLens.transformForward(doc, step, baseDoc);
    case "convert": return convertLens.transformForward(doc, step, baseDoc);
  }
}

export function stepBackward(doc: JsonValue, step: LensStep, baseDoc?: JsonValue): JsonValue {
  switch (step.kind) {
    case "rename": return renameLens.transformBackward(doc, step, baseDoc);
    case "add": return addLens.transformBackward(doc, step, baseDoc);
    case "remove": return removeLens.transformBackward(doc, step, baseDoc);
    case "plunge": return plungeLens.transformBackward(doc, step, baseDoc);
    case "hoist": return hoistLens.transformBackward(doc, step, baseDoc);
    case "wrap": return wrapLens.transformBackward(doc, step, baseDoc);
    case "unwrap": return unwrapLens.transformBackward(doc, step, baseDoc);
    case "convert": return convertLens.transformBackward(doc, step, baseDoc);
  }
}

export function stepPatchForward(ops: readonly JsonPatchOp[], step: LensStep): JsonPatchOp[] {
  switch (step.kind) {
    case "rename": return renameLens.translatePatchForward(ops, step);
    case "add": return addLens.translatePatchForward(ops, step);
    case "remove": return removeLens.translatePatchForward(ops, step);
    case "plunge": return plungeLens.translatePatchForward(ops, step);
    case "hoist": return hoistLens.translatePatchForward(ops, step);
    case "wrap": return wrapLens.translatePatchForward(ops, step);
    case "unwrap": return unwrapLens.translatePatchForward(ops, step);
    case "convert": return convertLens.translatePatchForward(ops, step);
  }
}

export function stepPatchBackward(ops: readonly JsonPatchOp[], step: LensStep): JsonPatchOp[] {
  switch (step.kind) {
    case "rename": return renameLens.translatePatchBackward(ops, step);
    case "add": return addLens.translatePatchBackward(ops, step);
    case "remove": return removeLens.translatePatchBackward(ops, step);
    case "plunge": return plungeLens.translatePatchBackward(ops, step);
    case "hoist": return hoistLens.translatePatchBackward(ops, step);
    case "wrap": return wrapLens.translatePatchBackward(ops, step);
    case "unwrap": return unwrapLens.translatePatchBackward(ops, step);
    case "convert": return convertLens.translatePatchBackward(ops, step);
  }
}
