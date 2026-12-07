import { Module } from "@nestjs/common";
import { EntriesModule } from "./entries/entries.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { SnapshotsModule } from "./snapshots/snapshots.module.js";
import { SyncModule } from "./sync/sync.module.js";
import { WebhookModule } from "./webhooks/webhook.module.js";

@Module({
  imports: [PrismaModule, SyncModule, WebhookModule, EntriesModule, SnapshotsModule],
})
export class AppModule {}
