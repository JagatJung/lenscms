import {
  runScalingBenchmark,
  verifyLensLaws,
  type BenchmarkReport,
  type VerificationReport,
} from "@lens-cms/core";
import { Activity, Play, X } from "lucide-react";
import { useState } from "react";
import { useWorkspaceStore } from "../store/workspace-store.js";

interface FormalLawsDrawerProps {
  onClose: () => void;
}

export function FormalLawsDrawer({ onClose }: FormalLawsDrawerProps) {
  const v1Schema = useWorkspaceStore((s) => s.v1Schema);
  const steps = useWorkspaceStore((s) => s.stepsHistory.present);

  const [lawReport, setLawReport] = useState<VerificationReport | null>(null);
  const [benchReport, setBenchReport] = useState<BenchmarkReport | null>(null);

  const handleVerify = (): void => {
    setLawReport(verifyLensLaws(v1Schema, steps, 500));
  };

  const handleBenchmark = (): void => {
    setBenchReport(runScalingBenchmark(steps, 10000));
  };

  const getPutStatus = !lawReport
    ? "PENDING"
    : lawReport.passed || lawReport.violatedLaw !== "GetPut"
      ? "PASS"
      : "FAIL";
  const putGetStatus = !lawReport
    ? "PENDING"
    : lawReport.passed || lawReport.violatedLaw !== "PutGet"
      ? "PASS"
      : "FAIL";
  const avgLatency = benchReport?.results[0]?.patchLatencyUs ?? null;

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-[#d5dbdb] bg-white">
      <div className="flex h-10 items-center justify-between border-b border-[#d5dbdb] bg-[#232f3e] px-3 text-white">
        <h3 className="text-[13px] font-semibold">Formal Laws & Scaling Profiler</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close formal laws drawer"
          className="rounded-[2px] p-1 text-[#d5dbdb] hover:bg-[#2b394a] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-auto bg-[#f2f3f3] p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="cs-panel p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">GetPut Law</div>
            <div
              className={`mt-1 font-mono text-[18px] font-semibold ${
                getPutStatus === "PASS"
                  ? "text-[#037f0c]"
                  : getPutStatus === "FAIL"
                    ? "text-[#d91515]"
                    : "text-[#5f6b7a]"
              }`}
            >
              {getPutStatus}
            </div>
          </div>
          <div className="cs-panel p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">PutGet Law</div>
            <div
              className={`mt-1 font-mono text-[18px] font-semibold ${
                putGetStatus === "PASS"
                  ? "text-[#037f0c]"
                  : putGetStatus === "FAIL"
                    ? "text-[#d91515]"
                    : "text-[#5f6b7a]"
              }`}
            >
              {putGetStatus}
            </div>
          </div>
          <div className="cs-panel p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">Fuzz Runs</div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-[#16191f]">
              {lawReport ? lawReport.runs : "—"}
            </div>
          </div>
          <div className="cs-panel p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">Avg Latency</div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-[#0972d3]">
              {avgLatency !== null ? `${avgLatency} µs/op` : "—"}
            </div>
          </div>
        </div>

        <section className="cs-panel">
          <div className="cs-subheader flex items-center justify-between gap-2">
            <div>
              <h4 className="text-[13px] font-semibold text-[#16191f]">Lens Law Property-Based Verifier</h4>
              <p className="text-[11px] text-[#5f6b7a]">Runs 500 fast-check fuzz tests for GetPut & PutGet laws</p>
            </div>
            <button type="button" onClick={handleVerify} className="cs-btn-primary h-7">
              <Play className="h-3.5 w-3.5" /> Run 500-Case Verifier
            </button>
          </div>
          {lawReport ? (
            <div className="space-y-2 p-3">
              <div
                className={`border-l-4 px-3 py-2 text-[12px] ${
                  lawReport.passed
                    ? "border-[#037f0c] bg-[#f2f8f0] text-[#037f0c]"
                    : "border-[#d91515] bg-[#fdf3f1] text-[#d91515]"
                }`}
              >
                <div className="flex items-center justify-between font-mono font-semibold">
                  <span>{lawReport.passed ? "PASS: GetPut & PutGet satisfied" : `FAIL: ${lawReport.violatedLaw} violated`}</span>
                  <span>{lawReport.runs} runs · {lawReport.durationMs} ms</span>
                </div>
              </div>
              {lawReport.counterexample ? (
                <pre className="max-h-44 overflow-auto rounded-[2px] border border-[#2d333b] bg-[#1e2127] p-2.5 font-mono text-[12px] text-[#f5b3a8]">
                  {JSON.stringify(lawReport.counterexample, null, 2)}
                </pre>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="cs-panel">
          <div className="cs-subheader flex items-center justify-between gap-2">
            <div>
              <h4 className="text-[13px] font-semibold text-[#16191f]">Pipeline Scaling Profiler</h4>
              <p className="text-[11px] text-[#5f6b7a]">Measures patch latency (µs) & throughput (docs/sec) up to 10,000 docs</p>
            </div>
            <button type="button" onClick={handleBenchmark} className="cs-btn-secondary h-7">
              <Activity className="h-3.5 w-3.5 text-[#0972d3]" /> Run Benchmark
            </button>
          </div>
          {benchReport ? (
            <table className="w-full border-collapse text-left font-mono text-[12px]">
              <thead className="border-b border-[#eaeded] bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-[#5f6b7a]">
                <tr>
                  <th className="px-3 py-1.5">Depth</th>
                  <th className="px-3 py-1.5">Latency (µs)</th>
                  <th className="px-3 py-1.5">Throughput (docs/sec)</th>
                  <th className="px-3 py-1.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeded] text-[#16191f]">
                {benchReport.results.map((r) => (
                  <tr key={r.depth} className="hover:bg-[#fafafa]">
                    <td className="px-3 py-1.5">{r.depth} steps</td>
                    <td className="px-3 py-1.5 text-[#0972d3]">{r.patchLatencyUs} µs/op</td>
                    <td className="px-3 py-1.5 text-[#037f0c]">{r.docsPerSec.toLocaleString()} docs/s</td>
                    <td className="px-3 py-1.5 text-right text-[#5f6b7a]">{r.totalMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>
      </div>
    </aside>
  );
}
