import type { JsonPatchOp } from "@lens-cms/core";
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";

export interface SyncDeltaPayload {
  entryId: string;
  collectionSlug: string;
  v1Ops: JsonPatchOp[];
  v2Ops: JsonPatchOp[];
}

@WebSocketGateway({ cors: { origin: "*" } })
export class SyncGateway {
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage("join")
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() workspaceSlug: string
  ): { joined: string } {
    void client.join(workspaceSlug);
    return { joined: workspaceSlug };
  }

  broadcastDelta(workspaceSlug: string, payload: SyncDeltaPayload): void {
    this.server?.to(workspaceSlug).emit("sync:delta", payload);
  }
}
