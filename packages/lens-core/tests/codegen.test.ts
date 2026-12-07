import { describe, expect, it } from "vitest";
import { generateArtifacts } from "../src/codegen.js";
import type { JSONSchema7, LensStep } from "../src/types.js";

describe("codegen", () => {
  it("generates RecordV1/RecordV2 TS interfaces, Zod schemas, and LensClient SDK", () => {
    const v1Schema: JSONSchema7 = {
      type: "object",
      required: ["headline", "status"],
      properties: {
        headline: { type: "string" },
        status: { type: "string", enum: ["draft", "live"] },
      },
    };
    const steps: LensStep[] = [
      { kind: "rename", from: "/headline", to: "/title" },
      { kind: "add", path: "/views", defaultValue: 0 },
    ];

    const artifacts = generateArtifacts("articles", v1Schema, steps);
    expect(artifacts.tsInterfaces).toContain("export interface RecordV1");
    expect(artifacts.tsInterfaces).toContain("headline: string;");
    expect(artifacts.tsInterfaces).toContain("export interface RecordV2");
    expect(artifacts.tsInterfaces).toContain("title: string;");
    expect(artifacts.tsInterfaces).toContain("views?: number;");

    expect(artifacts.zodSchemas).toContain(`import { z } from "zod";`);
    expect(artifacts.zodSchemas).toContain("RecordV1Schema = z.object(");
    expect(artifacts.zodSchemas).toContain(`z.enum(["draft", "live"])`);
    expect(artifacts.zodSchemas).toContain("views: z.number().int().optional()");

    expect(artifacts.fetchClientSdk).toContain("export class LensClient");
    expect(artifacts.fetchClientSdk).toContain("/api/${this.version}/articles");
    expect(artifacts.fetchClientSdk).toContain("async list()");
    expect(artifacts.fetchClientSdk).toContain("async get(id: string)");
    expect(artifacts.fetchClientSdk).toContain("async create(");
    expect(artifacts.fetchClientSdk).toContain("async patch(");
  });
});
