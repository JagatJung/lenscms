import type { JsonValue } from "./types.js";

export type CompiledRenameStep = {
  kind: "rename";
  fromPtr: string;
  toPtr: string;
  fromPrefixSlash: string;
  toPrefixSlash: string;
  fromSegs: string[];
  toSegs: string[];
};

export type CompiledAddStep = {
  kind: "add";
  ptr: string;
  prefixSlash: string;
  segs: string[];
  defaultValue: JsonValue;
};

export type CompiledRemoveStep = {
  kind: "remove";
  ptr: string;
  prefixSlash: string;
  segs: string[];
  fallbackValue: JsonValue;
};

export type CompiledPlungeStep = {
  kind: "plunge";
  fieldPtr: string;
  containerPtr: string;
  targetPtr: string;
  fieldPrefixSlash: string;
  targetPrefixSlash: string;
  fieldSegs: string[];
  containerSegs: string[];
  targetSegs: string[];
};

export type CompiledHoistStep = {
  kind: "hoist";
  fieldPtr: string;
  containerPtr: string;
  targetPtr: string;
  fieldPrefixSlash: string;
  targetPrefixSlash: string;
  fieldSegs: string[];
  containerSegs: string[];
  targetSegs: string[];
};

export type CompiledWrapStep = {
  kind: "wrap";
  ptr: string;
  prefixSlash: string;
  zeroPtr: string;
  zeroPrefixSlash: string;
  segs: string[];
};

export type CompiledUnwrapStep = {
  kind: "unwrap";
  ptr: string;
  prefixSlash: string;
  zeroPtr: string;
  zeroPrefixSlash: string;
  segs: string[];
};

export type CompiledConvertStep = {
  kind: "convert";
  ptr: string;
  segs: string[];
  forwardLookup: Map<string, JsonValue>;
  reverseLookup: Map<string, JsonValue>;
};

export type CompiledStep =
  | CompiledRenameStep
  | CompiledAddStep
  | CompiledRemoveStep
  | CompiledPlungeStep
  | CompiledHoistStep
  | CompiledWrapStep
  | CompiledUnwrapStep
  | CompiledConvertStep;

export interface CompiledLens {
  steps: CompiledStep[];
  needsBaseForward: boolean;
  needsBaseBackward: boolean;
}
