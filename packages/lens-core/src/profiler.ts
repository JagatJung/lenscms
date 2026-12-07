import { transformForward } from "./doc-transformer.js";
import { translatePatchForward } from "./patch-translator.js";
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

function benchmarkDepth(
  docs: readonly JsonObject[],
  pipeline: readonly LensStep[],
  depth: number
): DepthBenchmarkResult {
  const patchOps: JsonPatchOp[] = [{ op: "replace", path: "/headline", value: "Benchmarked" }];
  const patchIterations = 1000;
  const pStart = Date.now();
  for (let i = 0; i < patchIterations; i++) {
    translatePatchForward(patchOps, pipeline);
  }
  const pElapsedMs = Date.now() - pStart;
  const patchLatencyUs = Math.round(((pElapsedMs * 1000) / patchIterations) * 100) / 100;

  const dStart = Date.now();
  for (const doc of docs) {
    transformForward(doc, pipeline);
  }
  const dElapsedMs = Math.max(Date.now() - dStart, 1);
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
