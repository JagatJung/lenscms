import { randomBytes } from "node:crypto";
import type { JSONSchema7, JsonObject, LensStep } from "@lens-cms/core";
import { Injectable, NotFoundException } from "@nestjs/common";
import { toInputJson } from "../prisma/prisma-json.js";
import { PrismaService } from "../prisma/prisma.service.js";

export interface SaveSnapshotInput {
  slug?: string;
  workspaceName: string;
  collectionSlug: string;
  v1Schema: JSONSchema7;
  steps: LensStep[];
  branches: Record<string, { entries: Record<string, { id: string; v2Doc: JsonObject }> }>;
}

@Injectable()
export class SnapshotsService {
  constructor(private readonly prisma: PrismaService) {}

  async saveSnapshot(input: SaveSnapshotInput) {
    const slug = input.slug?.trim() || `snap-${randomBytes(4).toString("hex")}`;
    const workspace = await this.prisma.workspace.upsert({
      where: { slug },
      update: { name: input.workspaceName },
      create: { slug, name: input.workspaceName },
    });

    const collection = await this.prisma.collection.upsert({
      where: {
        workspaceId_slug: { workspaceId: workspace.id, slug: input.collectionSlug },
      },
      update: { baseV1SchemaJsonb: toInputJson(input.v1Schema) },
      create: {
        workspaceId: workspace.id,
        slug: input.collectionSlug,
        baseV1SchemaJsonb: toInputJson(input.v1Schema),
      },
    });

    await this.prisma.lensPipeline.updateMany({
      where: { collectionId: collection.id },
      data: { isActive: false },
    });
    await this.prisma.lensPipeline.create({
      data: {
        collectionId: collection.id,
        versionTag: "v2",
        stepsJsonb: toInputJson(input.steps),
        isActive: true,
      },
    });

    await this.prisma.entry.deleteMany({ where: { collectionId: collection.id } });
    for (const [branchName, branch] of Object.entries(input.branches)) {
      for (const entry of Object.values(branch.entries)) {
        await this.prisma.entry.create({
          data: {
            collectionId: collection.id,
            branchName,
            dataV2Jsonb: toInputJson(entry.v2Doc),
          },
        });
      }
    }

    return { slug, studioUrl: `/studio/${slug}` };
  }

  async loadSnapshot(slug: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { slug },
      include: {
        collections: {
          include: {
            pipelines: { where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 1 },
            entries: true,
          },
        },
      },
    });
    if (!workspace) throw new NotFoundException(`Snapshot "${slug}" not found`);
    return workspace;
  }
}
