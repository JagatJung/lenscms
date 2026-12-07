import { createHmac } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

export function signWebhookPayload(secretHash: string, body: string): string {
  const digest = createHmac("sha256", secretHash).update(body).digest("hex");
  return `sha256=${digest}`;
}

@Injectable()
export class WebhookService {
  constructor(private readonly prisma: PrismaService) {}

  async dispatchAfterPublish(
    workspaceId: string,
    eventData: Record<string, unknown>
  ): Promise<void> {
    const hooks = await this.prisma.webhook.findMany({
      where: { workspaceId, eventType: "afterPublish" },
    });
    const body = JSON.stringify({ event: "afterPublish", ...eventData });
    await Promise.allSettled(
      hooks.map((hook) =>
        fetch(hook.targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-LensCMS-Signature": signWebhookPayload(hook.secretHash, body),
          },
          body,
        })
      )
    );
  }
}
