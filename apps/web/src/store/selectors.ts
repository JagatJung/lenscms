import { getAtPointer, type JsonObject, type JsonValue } from "@lens-cms/core";
import { useWorkspaceStore } from "./workspace-store.js";
import type { WorkspaceState } from "./workspace-types.js";

function selectActiveV2Doc(s: WorkspaceState): JsonObject {
  const branch = s.branches[s.activeBranch];
  const entry = branch?.entries[branch.activeEntryId];
  return entry?.v2Doc ?? {};
}

export function useV2PointerValue(pointer: string): JsonValue | undefined {
  return useWorkspaceStore((s) => getAtPointer(selectActiveV2Doc(s), pointer));
}

export function useV1PointerValue(pointer: string): JsonValue | undefined {
  return useWorkspaceStore((s) => getAtPointer(s.activeV1Doc, pointer));
}

export function usePointerValue(
  version: "v1" | "v2",
  pointer: string
): JsonValue | undefined {
  return useWorkspaceStore((s) =>
    version === "v1"
      ? getAtPointer(s.activeV1Doc, pointer)
      : getAtPointer(selectActiveV2Doc(s), pointer)
  );
}

export function usePointerUpdater(
  version: "v1" | "v2"
): (pointer: string, value: JsonValue) => void {
  return useWorkspaceStore((s) =>
    version === "v1" ? s.updateV1Pointer : s.updateV2Pointer
  );
}
