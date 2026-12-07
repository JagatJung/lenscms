import {
  applyPatch,
  applyV1PatchToV2,
  diffDocs,
  isJsonObject,
  setAtPointer,
  transformBackward,
} from "@lens-cms/core";
import { create } from "zustand";
import {
  createDefaultBranches,
  DEFAULT_COLLECTION_NAME,
  DEFAULT_LENS_STEPS,
  DEFAULT_V1_SCHEMA,
  DEFAULT_WORKSPACE_NAME,
} from "../seed/default-workspace.js";
import {
  addFieldToSchema,
  cloneBranch,
  flushPendingPatches,
  getCurrentV2,
  mergeBranchInto,
  persistWorkspaceState,
  reorderItems,
  updateCurrentV2,
} from "./branch-helpers.js";
import { createHistory, pushHistory, redoHistory, undoHistory } from "./history-middleware.js";
import { clearWorkspaceIdb, loadWorkspaceFromIdb } from "./idb-storage.js";
import type { WorkspaceState } from "./workspace-types.js";

const initialBranches = createDefaultBranches();

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaceName: DEFAULT_WORKSPACE_NAME,
  collectionName: DEFAULT_COLLECTION_NAME,
  v1Schema: DEFAULT_V1_SCHEMA,
  stepsHistory: createHistory(DEFAULT_LENS_STEPS),
  branches: initialBranches,
  activeBranch: "main",
  activeV1Doc: transformBackward(getCurrentV2(initialBranches, "main"), DEFAULT_LENS_STEPS),
  v1Offline: false,
  pendingV1Patches: [],
  hydrated: false,

  async hydrate() {
    const saved = await loadWorkspaceFromIdb();
    if (!saved) return set({ hydrated: true });
    const v2Doc = getCurrentV2(saved.branches, saved.activeBranch);
    set({
      stepsHistory: createHistory(saved.steps),
      branches: saved.branches,
      activeBranch: saved.activeBranch,
      v1Offline: saved.v1Offline,
      pendingV1Patches: saved.pendingV1Patches,
      activeV1Doc: transformBackward(v2Doc, saved.steps),
      hydrated: true,
    });
  },

  async resetWorkspace() {
    await clearWorkspaceIdb();
    const branches = createDefaultBranches();
    set({
      v1Schema: DEFAULT_V1_SCHEMA,
      stepsHistory: createHistory(DEFAULT_LENS_STEPS),
      branches,
      activeBranch: "main",
      v1Offline: false,
      pendingV1Patches: [],
      activeV1Doc: transformBackward(getCurrentV2(branches, "main"), DEFAULT_LENS_STEPS),
    });
  },

  setActiveBranch(branchName) {
    const s = get();
    if (!s.branches[branchName]) return;
    const v2Doc = getCurrentV2(s.branches, branchName);
    set({ activeBranch: branchName, activeV1Doc: transformBackward(v2Doc, s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  createBranch(name) {
    const trimmed = name.trim();
    const s = get();
    const source = s.branches[s.activeBranch];
    if (!trimmed || s.branches[trimmed] || !source) return;
    set({ branches: { ...s.branches, [trimmed]: cloneBranch(source, trimmed) }, activeBranch: trimmed });
    persistWorkspaceState(get());
  },

  mergeBranchIntoMain(sourceBranch) {
    const s = get();
    const branches = mergeBranchInto(s.branches, sourceBranch, "main");
    const v2Doc = getCurrentV2(branches, "main");
    set({ branches, activeBranch: "main", activeV1Doc: transformBackward(v2Doc, s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  setActiveEntry(entryId) {
    const s = get();
    const branch = s.branches[s.activeBranch];
    if (!branch?.entries[entryId]) return;
    const branches = { ...s.branches, [s.activeBranch]: { ...branch, activeEntryId: entryId } };
    set({ branches, activeV1Doc: transformBackward(getCurrentV2(branches, s.activeBranch), s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  addV1SchemaField(name, type, required) {
    const trimmed = name.trim();
    if (trimmed) set({ v1Schema: addFieldToSchema(get().v1Schema, trimmed, type, required) });
  },

  setSteps(steps) {
    const s = get();
    const v2Doc = getCurrentV2(s.branches, s.activeBranch);
    set({ stepsHistory: pushHistory(s.stepsHistory, steps), activeV1Doc: transformBackward(v2Doc, steps) });
    persistWorkspaceState(get());
  },

  addStep: (step) => get().setSteps([...get().stepsHistory.present, step]),
  removeStep: (index) => get().setSteps(get().stepsHistory.present.filter((_, i) => i !== index)),
  reorderSteps: (from, to) => get().setSteps(reorderItems(get().stepsHistory.present, from, to)),

  undo() {
    const s = get();
    const nextHist = undoHistory(s.stepsHistory);
    set({ stepsHistory: nextHist, activeV1Doc: transformBackward(getCurrentV2(s.branches, s.activeBranch), nextHist.present) });
    persistWorkspaceState(get());
  },

  redo() {
    const s = get();
    const nextHist = redoHistory(s.stepsHistory);
    set({ stepsHistory: nextHist, activeV1Doc: transformBackward(getCurrentV2(s.branches, s.activeBranch), nextHist.present) });
    persistWorkspaceState(get());
  },

  updateV2Pointer(pointer, value) {
    const s = get();
    const updated = setAtPointer(getCurrentV2(s.branches, s.activeBranch), pointer, value);
    if (!isJsonObject(updated)) return;
    const branches = updateCurrentV2(s.branches, s.activeBranch, updated);
    set({ branches, activeV1Doc: s.v1Offline ? s.activeV1Doc : transformBackward(updated, s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  updateV1Pointer(pointer, value) {
    const s = get();
    const nextV1 = setAtPointer(s.activeV1Doc, pointer, value);
    const ops = diffDocs(s.activeV1Doc, nextV1);
    if (s.v1Offline) {
      set({ activeV1Doc: nextV1, pendingV1Patches: [...s.pendingV1Patches, ...ops] });
      return persistWorkspaceState(get());
    }
    const nextV2 = applyV1PatchToV2(getCurrentV2(s.branches, s.activeBranch), ops, s.stepsHistory.present);
    if (!isJsonObject(nextV2)) return;
    set({ branches: updateCurrentV2(s.branches, s.activeBranch, nextV2), activeV1Doc: transformBackward(nextV2, s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  toggleV1Offline() {
    const s = get();
    if (!s.v1Offline) {
      set({ v1Offline: true });
      return persistWorkspaceState(get());
    }
    const flushed = flushPendingPatches(s.branches, s.activeBranch, s.pendingV1Patches, s.stepsHistory.present);
    set({ v1Offline: false, pendingV1Patches: [], ...flushed });
    persistWorkspaceState(get());
  },

  applyExternalV2Ops(branchName, entryId, ops) {
    const s = get();
    const branch = s.branches[branchName];
    const entry = branch?.entries[entryId];
    if (!branch || !entry || ops.length === 0) return;
    const patched = applyPatch(entry.v2Doc, ops);
    if (!isJsonObject(patched)) return;
    const branches = { ...s.branches, [branchName]: { ...branch, entries: { ...branch.entries, [entryId]: { ...entry, v2Doc: patched } } } };
    const activeV2 = getCurrentV2(branches, s.activeBranch);
    set({ branches, activeV1Doc: s.v1Offline ? s.activeV1Doc : transformBackward(activeV2, s.stepsHistory.present) });
    persistWorkspaceState(get());
  },

  flushV1Queue() {
    const s = get();
    const flushed = flushPendingPatches(s.branches, s.activeBranch, s.pendingV1Patches, s.stepsHistory.present);
    set({ pendingV1Patches: [], ...flushed });
    persistWorkspaceState(get());
  },
}));
