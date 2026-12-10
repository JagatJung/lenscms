export const LENS_CORE_VERSION = "0.1.0";

export type {
  AddStep,
  ConvertStep,
  HoistStep,
  JSONSchema7,
  JSONSchema7Type,
  JsonArray,
  JsonObject,
  JsonPatchOp,
  JsonPrimitive,
  JsonValue,
  LensStep,
  PlungeStep,
  PrimitiveLens,
  RemoveStep,
  RenameStep,
  UnwrapStep,
  WrapStep,
} from "./types.js";

export type { CompiledLens, CompiledStep } from "./compiled-types.js";

export {
  cloneJson,
  deleteAtPointer,
  escapeSegment,
  formatPointer,
  getAtPointer,
  getAtSegments,
  hasPointer,
  isJsonArray,
  isJsonObject,
  parsePointer,
  setAtPointer,
  unescapeSegment,
} from "./json-pointer.js";

export { applyPatch, deepEqual, diffDocs } from "./patch-engine.js";
export { compileLens, composeLens, invertLens, invertStep } from "./compiler.js";
export {
  transformBackward,
  transformBackwardCompiled,
  transformForward,
  transformForwardCompiled,
} from "./doc-transformer.js";
export {
  applyV1PatchToV2,
  translatePatchBackward,
  translatePatchBackwardCompiled,
  translatePatchForward,
  translatePatchForwardCompiled,
} from "./patch-translator.js";
export { evolveSchema } from "./schema-evolver.js";
export { generateArtifacts, type GeneratedArtifacts } from "./codegen.js";
export {
  verifyLensLaws,
  type VerificationCounterexample,
  type VerificationReport,
} from "./verifier.js";
export {
  runScalingBenchmark,
  type BenchmarkReport,
  type DepthBenchmarkResult,
} from "./profiler.js";
