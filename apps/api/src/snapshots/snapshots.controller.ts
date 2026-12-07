import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { type SaveSnapshotInput, SnapshotsService } from "./snapshots.service.js";

@Controller("api/snapshots")
export class SnapshotsController {
  constructor(private readonly snapshots: SnapshotsService) {}

  @Post()
  save(@Body() body: SaveSnapshotInput) {
    return this.snapshots.saveSnapshot(body);
  }

  @Get(":slug")
  load(@Param("slug") slug: string) {
    return this.snapshots.loadSnapshot(slug);
  }
}
