# Master Build Prompt: LensCMS — Bidirectional Schema Evolution Headless CMS

You are acting as a Principal Full-Stack TypeScript Systems Engineer building **LensCMS**, a version-resilient headless CMS powered by **Bidirectional Edit Lenses** (grounded in Ink & Switch's *Cambria* research paper: *Schema Evolution in Distributed Systems with Edit Lenses*).

## Core Product Definition
LensCMS solves breaking schema evolution in headless CMS platforms. Instead of forcing migrations or CLI codegen when a content model changes, every visual schema edit compiles into a composable Bidirectional Edit Lens ($L = L_1 \circ L_2 \circ \dots \circ L_n$). From a single lens definition, our pure TypeScript engine (`packages/lens-core`) automatically transforms:
1. **Schemas:** Derives the `v2` JSON Schema, strict TypeScript interfaces, Zod schemas, and a typed Fetch SDK directly from `v1`.
2. **Documents:** Translates full JSON records forward ($\text{v1} \rightarrow \text{v2}$) and backward ($\text{v2} \rightarrow \text{v1}$).
3. **Incremental Edits:** Translates `RFC 6902 JSON Patch` operations across versions with **Base-Document Complement Preservation**, allowing legacy `v1` clients and modern `v2` clients to read and mutate the same underlying `v2` PostgreSQL `JSONB` record simultaneously without wiping out `v2`-only fields.

---

## Mandatory Engineering & Architectural Rules
Before writing any code, create an `AGENTS.md` file at the repository root enforcing these non-negotiable standards across every file you generate:
1. **Strict TypeScript:** Enable `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`, and `"isolatedModules": true`. **Zero `any` types** and zero `@ts-ignore` comments anywhere in the codebase.
2. **Strict File & Function Modularity:**
   - Every source file MUST stay **under 200 lines**. Split complex logic into cohesive, single-responsibility modules.
   - Keep functions small and focused (target **under 20 lines** per function).
3. **Isomorphic Zero-Dependency Core:** `packages/lens-core` must have **zero runtime external dependencies** (only devDependencies like `vitest` and `fast-check`) so it runs identically in browsers and Node.js.
4. **Test-First Discipline:** For `packages/lens-core`, write interfaces and Vitest unit + `fast-check` property-based tests alongside or before implementation.
5. **Performance Discipline in React:** Never re-render the whole form on keystrokes. Use Zustand with granular JSON-Pointer selectors (`usePointerValue(version, pointer)`) so editing `/title` only re-renders the `/title` field component.

---

## Critical Execution Protocol (Gated Phased Delivery)
- **Execute strictly ONE phase per turn.**
- At the end of each phase, run verification commands (`pnpm -r typecheck` and `pnpm -r test`), resolve all errors or warnings, summarize the files created and test results, and **STOP and wait for my confirmation** before starting the next phase.

---

## Monorepo Architecture & Core Contracts

### Directory Layout
```text
lens-cms/
├── AGENTS.md
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── docker-compose.yml
├── packages/
│   └── lens-core/
│       ├── package.json
│       ├── tsconfig.json
│       ├── src/
│       │   ├── index.ts
│       │   ├── types.ts              # JsonValue, JsonPatchOp, LensStep, JSONSchema7
│       │   ├── json-pointer.ts       # RFC 6901 pointer parsing, get/set/delete helpers
│       │   ├── patch-engine.ts       # RFC 6902 patch apply, diff & complement merge
│       │   ├── primitives/           # One small file per primitive (rename, add, remove, plunge, hoist, wrap, convert)
│       │   ├── compiler.ts           # Composes & inverts LensStep[] pipelines
│       │   ├── doc-transformer.ts    # Forward/reverse document translation + complement preservation
│       │   ├── patch-translator.ts   # Forward/reverse RFC 6902 JSON Patch translation
│       │   ├── schema-evolver.ts     # JSON Schema v1 -> v2 derivation
│       │   ├── codegen.ts            # TS interfaces, Zod schemas & typed Fetch SDK generator
│       │   ├── verifier.ts           # fast-check GetPut & PutGet law verifier
│       │   └── profiler.ts           # Synthetic payload generator & scaling benchmark runner
│       └── tests/                    # Unit & property-based Vitest suites
├── apps/
│   ├── web/                          # React + Vite + Tailwind + Zustand + dnd-kit Studio
│   └── api/                          # Thin NestJS + Prisma + PostgreSQL (JSONB) + WebSockets API
└── e2e/                              # Playwright end-to-end tests