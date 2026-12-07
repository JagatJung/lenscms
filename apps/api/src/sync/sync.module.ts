import { Global, Module } from "@nestjs/common";
import { SyncGateway } from "./sync.gateway.js";

@Global()
@Module({
  providers: [SyncGateway],
  exports: [SyncGateway],
})
export class SyncModule {}
