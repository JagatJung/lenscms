import type { LensStep } from "@lens-cms/core";
import type { Prisma } from "@prisma/client";

export function toInputJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

export function parseLensSteps(raw: unknown): LensStep[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is LensStep =>
      typeof item === "object" && item !== null && "kind" in item && typeof item.kind === "string"
  );
}
