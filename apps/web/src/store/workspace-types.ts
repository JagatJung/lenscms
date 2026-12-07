import type {
  JSONSchema7,
  JSONSchema7Type,
  JsonPatchOp,
  JsonValue,
  LensStep,
} from "@lens-cms/core";
import type { BranchData } from "../seed/default-workspace.js";
import type { HistoryState } from "./history-middleware.js";

export interface WorkspaceState {
  workspaceName: string;
  collectionName: string;
  v1Schema: JSONSchema7;
  stepsHistory: HistoryState<LensStep[]>;
  branches: Record<string, BranchData>;
  activeBranch: string;
  activeV1Doc: JsonValue;
  v1Offline: boolean;
  pendingV1Patches: JsonPatchOp[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  resetWorkspace: () => Promise<void>;
  setActiveBranch: (branchName: string) => void;
  createBranch: (name: string) => void;
  mergeBranchIntoMain: (sourceBranch: string) => void;
  setActiveEntry: (entryId: string) => void;
  addV1SchemaField: (name: string, type: JSONSchema7Type, required: boolean) => void;
  setSteps: (steps: LensStep[]) => void;
  addStep: (step: LensStep) => void;
  removeStep: (index: number) => void;
  reorderSteps: (fromIndex: number, toIndex: number) => void;
  undo: () => void;
  redo: () => void;
  updateV2Pointer: (pointer: string, value: JsonValue) => void;
  updateV1Pointer: (pointer: string, value: JsonValue) => void;
  applyExternalV2Ops: (branchName: string, entryId: string, ops: readonly JsonPatchOp[]) => void;
  toggleV1Offline: () => void;
  flushV1Queue: () => void;
}
