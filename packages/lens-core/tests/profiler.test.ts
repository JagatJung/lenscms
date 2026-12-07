import { describe, expect, it } from "vitest";
import { runScalingBenchmark } from "../src/profiler.js";
import type { LensStep } from "../src/types.js";

describe("profiler", () => {
  it("runs scaling benchmarks across pipeline depths", () => {
    const steps: LensStep[] = [
      { kind: "rename", from: "/headline", to: "/title" },
      { kind: "add", path: "/subtitle", defaultValue: "" },
    ];
    const report = runScalingBenchmark(steps, 100);
    expect(report.docCount).toBe(100);
    expect(report.results.map((r) => r.depth)).toEqual([1, 5, 10, 25, 50]);
    for (const row of report.results) {
      expect(row.patchLatencyUs).toBeGreaterThanOrEqual(0);
      expect(row.docsPerSec).toBeGreaterThan(0);
    }
  });
});
