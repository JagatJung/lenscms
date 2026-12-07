import {
  applyV1PatchToV2,
  cloneJson,
  isJsonObject,
  transformBackward,
  type JSONSchema7,
  type JSONSchema7Type,
  type JsonObject,
  type JsonPatchOp,
  type JsonValue,
  type LensStep,
} from "@lens-cms/core";
import type { BranchData, WorkspaceEntry } from "../seed/default-workspace.js";
import { saveWorkspaceToIdb } from "./idb-storage.js";
import type { WorkspaceState } from "./workspace-types.js";

export function getCurrentV2(
  branches: Record<string, BranchData>,
  activeBranch: string
): JsonObject {
  const branch = branches[activeBranch];
  const entry = branch?.entries[branch.activeEntryId];
  return entry?.v2Doc ?? {};
}

export function updateCurrentV2(
  branches: Record<string, BranchData>,
  activeBranch: string,
  nextDoc: JsonObject
): Record<string, BranchData> {
  const branch = branches[activeBranch];
  if (!branch) return branches;
  const entry = branch.entries[branch.activeEntryId];
  if (!entry) return branches;
  return {
    ...branches,
    [activeBranch]: {
      ...branch,
      entries: { ...branch.entries, [entry.id]: { ...entry, v2Doc: nextDoc } },
    },
  };
}

export function flushPendingPatches(
  branches: Record<string, BranchData>,
  activeBranch: string,
  pending: readonly JsonPatchOp[],
  steps: readonly LensStep[]
): { branches: Record<string, BranchData>; activeV1Doc: JsonValue } {
  const currentV2 = getCurrentV2(branches, activeBranch);
  const flushed = pending.length > 0 ? applyV1PatchToV2(currentV2, pending, steps) : currentV2;
  const nextV2 = isJsonObject(flushed) ? flushed : currentV2;
  return {
    branches: updateCurrentV2(branches, activeBranch, nextV2),
    activeV1Doc: transformBackward(nextV2, steps),
  };
}

export function cloneBranch(source: BranchData, newName: string): BranchData {
  const entries: Record<string, WorkspaceEntry> = {};
  for (const [id, entry] of Object.entries(source.entries)) {
    entries[id] = { id, v2Doc: cloneJson(entry.v2Doc) };
  }
  return { name: newName, activeEntryId: source.activeEntryId, entries };
}

export function mergeBranchInto(
  branches: Record<string, BranchData>,
  sourceName: string,
  targetName: string
): Record<string, BranchData> {
  const source = branches[sourceName];
  const target = branches[targetName];
  if (!source || !target) return branches;
  const mergedEntries: Record<string, WorkspaceEntry> = { ...target.entries };
  for (const [id, entry] of Object.entries(source.entries)) {
    mergedEntries[id] = { id, v2Doc: cloneJson(entry.v2Doc) };
  }
  return { ...branches, [targetName]: { ...target, entries: mergedEntries } };
}

export function addFieldToSchema(
  schema: JSONSchema7,
  name: string,
  type: JSONSchema7Type,
  required: boolean
): JSONSchema7 {
  const props = { ...(schema.properties ?? {}), [name]: { type, title: name } };
  const req = new Set(schema.required ?? []);
  if (required) req.add(name);
  return { ...schema, properties: props, required: [...req] };
}

export function reorderItems<T>(items: readonly T[], from: number, to: number): T[] {
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

export function persistWorkspaceState(s: WorkspaceState): void {
  void saveWorkspaceToIdb({
    steps: s.stepsHistory.present,
    branches: s.branches,
    activeBranch: s.activeBranch,
    v1Offline: s.v1Offline,
    pendingV1Patches: s.pendingV1Patches,
  });
}
