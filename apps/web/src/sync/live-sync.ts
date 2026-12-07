import { applyPatch, type JsonObject, type JsonPatchOp } from "@lens-cms/core";
import { io, type Socket } from "socket.io-client";
import { isApiConfigured } from "./api-client.js";

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export type PinnedClientMode = "v1" | "v2" | null;

export interface CrossTabSyncMessage {
  branchName: string;
  entryId: string;
  v2Ops: JsonPatchOp[];
  senderId: string;
}

const TAB_ID = Math.random().toString(36).slice(2, 10);

export function getPinnedClientMode(): PinnedClientMode {
  const param = new URLSearchParams(window.location.search).get("client");
  if (param === "v1" || param === "v2") return param;
  return null;
}

export function getSnapshotSlugFromPath(): string | null {
  const match = window.location.pathname.match(/^\/studio\/([^/]+)$/);
  return match?.[1] ?? null;
}

export class LiveSyncChannel {
  private readonly bc: BroadcastChannel | null;
  private socket: Socket | null = null;

  constructor(
    private readonly workspaceSlug: string,
    private readonly onRemoteV2Ops: (msg: CrossTabSyncMessage) => void
  ) {
    this.bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("lenscms:live-sync") : null;
    if (this.bc) {
      this.bc.onmessage = (ev: MessageEvent<CrossTabSyncMessage>) => {
        if (ev.data.senderId !== TAB_ID) this.onRemoteV2Ops(ev.data);
      };
    }
    if (isApiConfigured()) {
      this.socket = io(API_URL, { transports: ["websocket"] });
      this.socket.emit("join", this.workspaceSlug);
      this.socket.on("sync:delta", (payload: { entryId: string; v2Ops: JsonPatchOp[] }) => {
        this.onRemoteV2Ops({
          branchName: "main",
          entryId: payload.entryId,
          v2Ops: payload.v2Ops,
          senderId: "server",
        });
      });
    }
  }

  broadcast(branchName: string, entryId: string, v2Ops: JsonPatchOp[]): void {
    if (!this.bc || v2Ops.length === 0) return;
    this.bc.postMessage({ branchName, entryId, v2Ops, senderId: TAB_ID });
  }

  close(): void {
    this.bc?.close();
    this.socket?.disconnect();
  }
}

export function applySyncV2Ops(doc: JsonObject, ops: readonly JsonPatchOp[]): JsonObject {
  const next = applyPatch(doc, ops);
  return typeof next === "object" && next !== null && !Array.isArray(next) ? next : doc;
}
