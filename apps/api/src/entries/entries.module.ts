import { Module } from "@nestjs/common";
import { EntriesService } from "./entries.service.js";
import { EntriesV1Controller } from "./entries.v1.controller.js";
import { EntriesV2Controller } from "./entries.v2.controller.js";

@Module({
  controllers: [EntriesV1Controller, EntriesV2Controller],
  providers: [EntriesService],
  exports: [EntriesService],
})
export class EntriesModule {}
