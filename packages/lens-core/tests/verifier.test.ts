import { describe, expect, it } from "vitest";
import { verifyLensLaws } from "../src/verifier.js";
import type { JSONSchema7, LensStep } from "../src/types.js";

describe("verifier (fast-check GetPut & PutGet laws)", () => {
  const schema: JSONSchema7 = {
    type: "object",
    required: ["headline", "author", "tag", "status"],
    properties: {
      headline: { type: "string" },
      author: { type: "string" },
      tag: { type: "string" },
      status: { type: "string", enum: ["draft", "live"] },
    },
  };

  it("passes 500 runs for a bijective pipeline", () => {
    const steps: LensStep[] = [
      { kind: "rename", from: "/headline", to: "/title" },
      { kind: "add", path: "/subtitle", defaultValue: "" },
      { kind: "plunge", field: "/author", container: "/meta" },
      { kind: "wrap", path: "/tag" },
      {
        kind: "convert",
        path: "/status",
        forwardMap: { draft: 0, live: 1 },
        reverseMap: { "0": "draft", "1": "live" },
      },
    ];
    const report = verifyLensLaws(schema, steps, 500);
    expect(report.passed).toBe(true);
    expect(report.runs).toBe(500);
    expect(report.violatedLaw).toBeUndefined();
  });

  it("detects GetPut violation and returns a counterexample for lossy convert", () => {
    const lossySteps: LensStep[] = [
      {
        kind: "convert",
        path: "/status",
        forwardMap: { draft: "published", live: "published" },
        reverseMap: { published: "draft" },
      },
    ];
    const report = verifyLensLaws(schema, lossySteps, 500);
    expect(report.passed).toBe(false);
    expect(report.violatedLaw).toBe("GetPut");
    expect(report.counterexample).toBeDefined();
  });
});
