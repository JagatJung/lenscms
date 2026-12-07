import { del, get, set } from "idb-keyval";
import type { JsonPatchOp, LensStep } from "@lens-cms/core";
import type { BranchData } from "../seed/default-workspace.js";

const STORAGE_KEY = "lenscms:workspace:v1";

export interface PersistedWorkspaceState {
  steps: LensStep[];
  branches: Record<string, BranchData>;
  activeBranch: string;
  v1Offline: boolean;
  pendingV1Patches: JsonPatchOp[];
}

export async function loadWorkspaceFromIdb(): Promise<PersistedWorkspaceState | undefined> {
  try {
    return await get<PersistedWorkspaceState>(STORAGE_KEY);
  } catch (err) {
    console.warn("[idb-storage] Failed to load workspace:", err);
    return undefined;
  }
}

export async function saveWorkspaceToIdb(state: PersistedWorkspaceState): Promise<void> {
  try {
    await set(STORAGE_KEY, state);
  } catch (err) {
    console.warn("[idb-storage] Failed to save workspace:", err);
  }
}

export async function clearWorkspaceIdb(): Promise<void> {
  try {
    await del(STORAGE_KEY);
  } catch (err) {
    console.warn("[idb-storage] Failed to clear workspace:", err);
  }
}
