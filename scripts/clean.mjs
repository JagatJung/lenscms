import { rmSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const TARGET_DIRS = new Set([
  "dist",
  "build",
  ".vite",
  ".vitest",
  ".turbo",
  ".cache",
  "coverage",
  "playwright-report",
  "test-results",
  "blob-report",
]);

const SKIP_DIRS = new Set([".git", ".pnpm-store"]);
const includeNodeModules = process.argv.includes("--all");

function walkAndClean(dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    let stat;
    try {
      stat = statSync(fullPath);
    } catch {
      continue;
    }
    if (stat.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      if (entry === "node_modules") {
        if (includeNodeModules) {
          rmSync(fullPath, { recursive: true, force: true });
          console.log("Removed:", fullPath);
        } else {
          const cacheDir = join(fullPath, ".cache");
          rmSync(cacheDir, { recursive: true, force: true });
        }
        continue;
      }
      if (TARGET_DIRS.has(entry)) {
        rmSync(fullPath, { recursive: true, force: true });
        console.log("Removed:", fullPath);
        continue;
      }
      walkAndClean(fullPath);
    } else if (entry.endsWith(".tsbuildinfo")) {
      rmSync(fullPath, { force: true });
      console.log("Removed:", fullPath);
    }
  }
}

walkAndClean(ROOT);
console.log(includeNodeModules ? "Full clean complete." : "Cache & build clean complete.");
