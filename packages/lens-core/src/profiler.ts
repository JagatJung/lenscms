import { compileLens } from "./compiler.js";
import { transformForwardCompiled } from "./doc-transformer.js";
import { translatePatchForwardCompiled } from "./patch-translator.js";
import type { JsonObject, JsonPatchOp, LensStep } from "./types.js";

export interface DepthBenchmarkResult {
  depth: number;
  patchLatencyUs: number;
  docsPerSec: number;
  docCount: number;
  totalMs: number;
}

export interface BenchmarkReport {
  docCount: number;
  results: DepthBenchmarkResult[];
  generatedAt: string;
}

const DEFAULT_DEPTHS = [1, 5, 10, 25, 50] as const;

function buildPipelineOfDepth(baseSteps: readonly LensStep[], depth: number): LensStep[] {
  const out: LensStep[] = [];
  for (let i = 0; i < depth; i++) {
    const src = baseSteps[i];
    if (src !== undefined) {
      out.push(src);
    } else {
      out.push({ kind: "rename", from: `/field_${i}`, to: `/renamed_${i}` });
    }
  }
  return out;
}

function generateSyntheticDocs(count: number): JsonObject[] {
  const docs: JsonObject[] = new Array<JsonObject>(count);
  for (let i = 0; i < count; i++) {
    docs[i] = {
      headline: `Article ${i}`,
      author: `Author ${i % 20}`,
      tag: `tag-${i % 10}`,
      status: i % 2 === 0 ? "draft" : "live",
    };
  }
  return docs;
}

const nowMs = (): number => {
  const perf = (globalThis as { performance?: { now?: () => number } }).performance;
  return typeof perf?.now === "function" ? perf.now() : Date.now();
};

function benchmarkDepth(
  docs: readonly JsonObject[],
  pipeline: readonly LensStep[],
  depth: number
): DepthBenchmarkResult {
  const compiled = compileLens(pipeline);
  const patchOps: JsonPatchOp[] = [{ op: "replace", path: "/headline", value: "Benchmarked" }];
  const patchIterations = 10000;
  const pStart = nowMs();
  for (let i = 0; i < patchIterations; i++) {
    translatePatchForwardCompiled(patchOps, compiled);
  }
  const pElapsedMs = nowMs() - pStart;
  const patchLatencyUs = Math.round(((pElapsedMs * 1000) / patchIterations) * 100) / 100;

  const dStart = nowMs();
  for (const doc of docs) {
    transformForwardCompiled(doc, compiled);
  }
  const dElapsedMs = Math.max(nowMs() - dStart, 0.01);
  const docsPerSec = Math.round((docs.length / dElapsedMs) * 1000);

  return {
    depth,
    patchLatencyUs,
    docsPerSec,
    docCount: docs.length,
    totalMs: Math.round((pElapsedMs + dElapsedMs) * 100) / 100,
  };
}

export function runScalingBenchmark(
  steps: readonly LensStep[],
  docCount = 10000
): BenchmarkReport {
  const docs = generateSyntheticDocs(docCount);
  const results = DEFAULT_DEPTHS.map((depth) =>
    benchmarkDepth(docs, buildPipelineOfDepth(steps, depth), depth)
  );
  return {
    docCount,
    results,
    generatedAt: new Date().toISOString(),
  };
}
