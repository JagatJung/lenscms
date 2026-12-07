import type { JsonPatchOp, JsonValue } from "@lens-cms/core";
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { EntriesService } from "./entries.service.js";

@Controller("api/v2/:collectionSlug/entries")
export class EntriesV2Controller {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  list(
    @Param("collectionSlug") collectionSlug: string,
    @Query("branch") branch = "main"
  ) {
    return this.entries.list(collectionSlug, "v2", branch);
  }

  @Get(":id")
  getOne(
    @Param("collectionSlug") collectionSlug: string,
    @Param("id") id: string
  ) {
    return this.entries.getOne(collectionSlug, id, "v2");
  }

  @Post()
  create(
    @Param("collectionSlug") collectionSlug: string,
    @Body() body: JsonValue,
    @Query("branch") branch = "main"
  ) {
    return this.entries.create(collectionSlug, "v2", body, branch);
  }

  @Patch(":id")
  patch(
    @Param("collectionSlug") collectionSlug: string,
    @Param("id") id: string,
    @Body() body: JsonValue | JsonPatchOp[]
  ) {
    return this.entries.patch(collectionSlug, id, "v2", body);
  }

  @Delete(":id")
  remove(
    @Param("collectionSlug") collectionSlug: string,
    @Param("id") id: string
  ) {
    return this.entries.remove(collectionSlug, id);
  }
}
