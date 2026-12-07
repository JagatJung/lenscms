import {
  runScalingBenchmark,
  verifyLensLaws,
  type BenchmarkReport,
  type VerificationReport,
} from "@lens-cms/core";
import { Activity, CheckCircle2, Play, ShieldAlert, X } from "lucide-react";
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

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-100">Engineering & Formal Laws</h3>
        <button type="button" onClick={onClose} aria-label="Close formal laws drawer" className="text-slate-400 hover:text-slate-200">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 space-y-6 overflow-auto p-5">
        <section className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Lens Law Property-Based Verifier</h4>
              <p className="text-xs text-slate-400">Runs 500 fast-check fuzz tests for GetPut & PutGet laws</p>
            </div>
            <button
              type="button"
              onClick={handleVerify}
              className="inline-flex items-center gap-1.5 rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <Play className="h-3.5 w-3.5" /> Run 500 Fuzz Tests
            </button>
          </div>
          {lawReport ? (
            <div className="rounded border border-slate-800 bg-slate-950 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${lawReport.passed ? "text-emerald-400" : "text-rose-400"}`}>
                  {lawReport.passed ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                  {lawReport.passed ? "PASSED (GetPut & PutGet)" : `FAILED (${lawReport.violatedLaw})`}
                </span>
                <span className="font-mono text-slate-400">{lawReport.runs} runs · {lawReport.durationMs} ms</span>
              </div>
              {lawReport.counterexample ? (
                <pre className="mt-2 max-h-44 overflow-auto rounded bg-slate-900 p-2 font-mono text-[11px] text-rose-300">
                  {JSON.stringify(lawReport.counterexample, null, 2)}
                </pre>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Pipeline Scaling Profiler</h4>
              <p className="text-xs text-slate-400">Measures patch latency (µs) & throughput (docs/sec) up to 10,000 docs</p>
            </div>
            <button
              type="button"
              onClick={handleBenchmark}
              className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
            >
              <Activity className="h-3.5 w-3.5" /> Run Benchmark
            </button>
          </div>
          {benchReport ? (
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-1.5">Depth</th>
                  <th className="py-1.5">Patch Latency</th>
                  <th className="py-1.5">Throughput</th>
                  <th className="py-1.5">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {benchReport.results.map((r) => (
                  <tr key={r.depth}>
                    <td className="py-1.5">{r.depth} steps</td>
                    <td className="py-1.5 text-indigo-300">{r.patchLatencyUs} µs/op</td>
                    <td className="py-1.5 text-emerald-300">{r.docsPerSec.toLocaleString()} docs/s</td>
                    <td className="py-1.5 text-slate-400">{r.totalMs} ms</td>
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
