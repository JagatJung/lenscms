import type { JSONSchema7, JsonObject, JsonPatchOp, LensStep } from "@lens-cms/core";
import type { BranchData } from "../seed/default-workspace.js";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export interface SnapshotPayload {
  slug?: string;
  workspaceName: string;
  collectionSlug: string;
  v1Schema: JSONSchema7;
  steps: LensStep[];
  branches: Record<string, BranchData>;
}

export interface SnapshotResponse {
  slug: string;
  studioUrl: string;
}

export function isApiConfigured(): boolean {
  return API_URL.trim().length > 0;
}

export async function saveSnapshotRemote(
  payload: SnapshotPayload
): Promise<SnapshotResponse | null> {
  if (!isApiConfigured()) return null;
  try {
    const res = await fetch(`${API_URL}/api/snapshots`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok ? ((await res.json()) as SnapshotResponse) : null;
  } catch (err) {
    console.warn("[api-client] Remote snapshot save unavailable:", err);
    return null;
  }
}

export async function loadSnapshotRemote(slug: string): Promise<SnapshotPayload | null> {
  if (!isApiConfigured()) return null;
  try {
    const res = await fetch(`${API_URL}/api/snapshots/${encodeURIComponent(slug)}`);
    return res.ok ? ((await res.json()) as SnapshotPayload) : null;
  } catch (err) {
    console.warn("[api-client] Remote snapshot load unavailable:", err);
    return null;
  }
}

export async function pushRemotePatch(
  collectionSlug: string,
  entryId: string,
  version: "v1" | "v2",
  ops: readonly JsonPatchOp[]
): Promise<boolean> {
  if (!isApiConfigured() || ops.length === 0) return false;
  try {
    const res = await fetch(
      `${API_URL}/api/${version}/${encodeURIComponent(collectionSlug)}/entries/${encodeURIComponent(entryId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ops),
      }
    );
    return res.ok;
  } catch (err) {
    console.warn("[api-client] Remote patch failed:", err);
    return false;
  }
}

export function encodeLocalSnapshotSlug(doc: JsonObject): string {
  const raw = JSON.stringify(doc).slice(0, 12);
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return `local-${hash.toString(16)}`;
}
