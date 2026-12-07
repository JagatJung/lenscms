import { describe, expect, it } from "vitest";
import { evolveSchema } from "../src/schema-evolver.js";
import type { JSONSchema7, LensStep } from "../src/types.js";

describe("schema-evolver", () => {
  it("evolves v1 JSON Schema through all lens primitives", () => {
    const v1: JSONSchema7 = {
      type: "object",
      required: ["headline", "author", "tag", "status"],
      properties: {
        headline: { type: "string" },
        author: { type: "string" },
        tag: { type: "string" },
        status: { type: "string", enum: ["draft", "live"] },
        legacyCode: { type: "integer" },
      },
    };

    const steps: LensStep[] = [
      { kind: "rename", from: "/headline", to: "/title" },
      { kind: "add", path: "/subtitle", defaultValue: "" },
      { kind: "remove", path: "/legacyCode", fallbackValue: 0 },
      { kind: "plunge", field: "/author", container: "/meta" },
      { kind: "wrap", path: "/tag" },
      {
        kind: "convert",
        path: "/status",
        forwardMap: { draft: 0, live: 1 },
        reverseMap: { "0": "draft", "1": "live" },
      },
    ];

    const v2 = evolveSchema(v1, steps);
    expect(v2).toEqual({
      type: "object",
      required: ["tag", "status", "title"],
      properties: {
        title: { type: "string" },
        subtitle: { type: "string", default: "" },
        meta: {
          type: "object",
          required: ["author"],
          properties: { author: { type: "string" } },
        },
        tag: { type: "array", items: { type: "string" } },
        status: { type: "integer", enum: [0, 1] },
      },
    });
  });
});
