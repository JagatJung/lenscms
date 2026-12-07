import type { PrimitiveLens, UnwrapStep } from "../types.js";
import {
  translateArrayToScalarOps,
  translateScalarToArrayOps,
  unwrapAtPath,
  wrapAtPath,
} from "./wrap.js";

export const unwrapLens: PrimitiveLens<UnwrapStep> = {
  transformForward(doc, step) {
    return unwrapAtPath(doc, step.path);
  },
  transformBackward(doc, step, baseDoc) {
    return wrapAtPath(doc, step.path, baseDoc);
  },
  translatePatchForward(ops, step) {
    return translateArrayToScalarOps(ops, step.path);
  },
  translatePatchBackward(ops, step) {
    return translateScalarToArrayOps(ops, step.path);
  },
};
