import {
  applyPatch,
  applyV1PatchToV2,
  diffDocs,
  isJsonObject,
  transformBackward,
  transformForward,
  translatePatchBackward,
  type JsonPatchOp,
  type JsonValue,
  type LensStep,
} from "@lens-cms/core";
import { Injectable, NotFoundException } from "@nestjs/common";
import { parseLensSteps, toInputJson } from "../prisma/prisma-json.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { SyncGateway } from "../sync/sync.gateway.js";
import { WebhookService } from "../webhooks/webhook.service.js";

export type ApiVersion = "v1" | "v2";

function isPatchArray(body: JsonValue | JsonPatchOp[]): body is JsonPatchOp[] {
  return Array.isArray(body);
}

export function projectEntryForVersion(
  dataV2: JsonValue,
  steps: readonly LensStep[],
  version: ApiVersion
): JsonValue {
  return version === "v1" ? transformBackward(dataV2, steps) : dataV2;
}

export function computeNextV2(
  currentV2: JsonValue,
  body: JsonValue | JsonPatchOp[],
  steps: readonly LensStep[],
  version: ApiVersion
): JsonValue {
  if (version === "v2") {
    return isPatchArray(body)
      ? applyPatch(currentV2, body)
      : isJsonObject(currentV2) && isJsonObject(body)
        ? { ...currentV2, ...body }
        : body;
  }
  if (isPatchArray(body)) {
    return applyV1PatchToV2(currentV2, body, steps);
  }
  const currentV1 = transformBackward(currentV2, steps);
  const nextV1 = isJsonObject(currentV1) && isJsonObject(body) ? { ...currentV1, ...body } : body;
  return applyV1PatchToV2(currentV2, diffDocs(currentV1, nextV1), steps);
}

@Injectable()
export class EntriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sync: SyncGateway,
    private readonly webhooks: WebhookService
  ) {}

  private async resolveCollection(collectionSlug: string) {
    const col = await this.prisma.collection.findFirst({
      where: { slug: collectionSlug },
      include: {
        workspace: true,
        pipelines: { where: { isActive: true }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    if (!col) throw new NotFoundException(`Collection "${collectionSlug}" not found`);
    const steps = parseLensSteps(col.pipelines[0]?.stepsJsonb);
    return { col, steps };
  }

  async list(collectionSlug: string, version: ApiVersion, branchName = "main") {
    const { col, steps } = await this.resolveCollection(collectionSlug);
    const rows = await this.prisma.entry.findMany({
      where: { collectionId: col.id, branchName },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map((r) => ({
      id: r.id,
      branchName: r.branchName,
      data: projectEntryForVersion(r.dataV2Jsonb as JsonValue, steps, version),
      updatedAt: r.updatedAt,
    }));
  }

  async getOne(collectionSlug: string, id: string, version: ApiVersion) {
    const { col, steps } = await this.resolveCollection(collectionSlug);
    const row = await this.prisma.entry.findFirst({ where: { id, collectionId: col.id } });
    if (!row) throw new NotFoundException(`Entry "${id}" not found`);
    return {
      id: row.id,
      branchName: row.branchName,
      data: projectEntryForVersion(row.dataV2Jsonb as JsonValue, steps, version),
      updatedAt: row.updatedAt,
    };
  }

  async create(
    collectionSlug: string,
    version: ApiVersion,
    payload: JsonValue,
    branchName = "main"
  ) {
    const { col, steps } = await this.resolveCollection(collectionSlug);
    const v2Doc = version === "v1" ? transformForward(payload, steps) : payload;
    const created = await this.prisma.entry.create({
      data: { collectionId: col.id, branchName, dataV2Jsonb: toInputJson(v2Doc) },
    });
    const v2Ops = diffDocs({}, v2Doc);
    this.sync.broadcastDelta(col.workspace.slug, {
      entryId: created.id,
      collectionSlug,
      v1Ops: translatePatchBackward(v2Ops, steps),
      v2Ops,
    });
    void this.webhooks.dispatchAfterPublish(col.workspaceId, {
      collectionSlug,
      entryId: created.id,
      dataV2: v2Doc,
    });
    return {
      id: created.id,
      branchName: created.branchName,
      data: projectEntryForVersion(v2Doc, steps, version),
      updatedAt: created.updatedAt,
    };
  }

  async patch(
    collectionSlug: string,
    id: string,
    version: ApiVersion,
    body: JsonValue | JsonPatchOp[]
  ) {
    const { col, steps } = await this.resolveCollection(collectionSlug);
    const existing = await this.prisma.entry.findFirst({ where: { id, collectionId: col.id } });
    if (!existing) throw new NotFoundException(`Entry "${id}" not found`);
    const currentV2 = existing.dataV2Jsonb as JsonValue;
    const nextV2 = computeNextV2(currentV2, body, steps, version);
    const updated = await this.prisma.entry.update({
      where: { id: existing.id },
      data: { dataV2Jsonb: toInputJson(nextV2) },
    });
    const v2Ops = diffDocs(currentV2, nextV2);
    this.sync.broadcastDelta(col.workspace.slug, {
      entryId: updated.id,
      collectionSlug,
      v1Ops: translatePatchBackward(v2Ops, steps),
      v2Ops,
    });
    void this.webhooks.dispatchAfterPublish(col.workspaceId, {
      collectionSlug,
      entryId: updated.id,
      dataV2: nextV2,
    });
    return {
      id: updated.id,
      branchName: updated.branchName,
      data: projectEntryForVersion(nextV2, steps, version),
      updatedAt: updated.updatedAt,
    };
  }

  async remove(collectionSlug: string, id: string) {
    const { col } = await this.resolveCollection(collectionSlug);
    const existing = await this.prisma.entry.findFirst({ where: { id, collectionId: col.id } });
    if (!existing) throw new NotFoundException(`Entry "${id}" not found`);
    await this.prisma.entry.delete({ where: { id: existing.id } });
    return { deleted: true, id };
  }
}
