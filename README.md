# LensCMS — Bidirectional Schema Evolution Headless CMS

LensCMS is a version-resilient headless CMS powered by **Bidirectional Edit Lenses**, grounded in Ink & Switch's *Cambria* research paper (*Schema Evolution in Distributed Systems with Edit Lenses*).

Instead of forcing destructive SQL migrations, dual-write tables, or manual API versioning when a content model evolves, every visual schema edit compiles into a composable bidirectional lens pipeline ($L = L_1 \circ L_2 \circ \dots \circ L_n$). From a single lens definition, LensCMS derives the evolved schema, translates full documents forward and backward, and translates incremental `RFC 6902 JSON Patch` operations across versions with **Base-Document Complement Preservation**.

---

## Core Capabilities

1. **Zero-Migration Schema Evolution:** Evolve `v1` JSON Schemas into `v2` JSON Schemas deterministically (`evolveSchema`).
2. **Bidirectional Document & Patch Translation:** Legacy `v1` clients and modern `v2` clients read and mutate the same canonical `v2` record concurrently without overwriting `v2`-only fields or array tail elements.
3. **Zero-Codegen Contract Export:** Generate copy-ready TypeScript interfaces (`RecordV1`, `RecordV2`), Zod schemas (`RecordV1Schema`, `RecordV2Schema`), and a typed `LensClient` Fetch SDK (`generateArtifacts`).
4. **Formal Lens Law Verification:** Dynamically synthesize `fast-check` arbitraries from any `v1` JSON Schema and fuzz-test **GetPut** and **PutGet** round-trip laws, returning minimal counterexamples for lossy pipelines (`verifyLensLaws`).
5. **Local-First Studio + Optional Full-Stack Sync:** Boots immediately into a pre-seeded `"Issue Tracker"` workspace backed by `IndexedDB`, with optional NestJS + Prisma + PostgreSQL (`JSONB`) + Socket.IO live sync.

---

## Architecture

```mermaid
flowchart LR
  V1["Legacy Client (Schema v1.0)"] -- "RFC 6902 Patch / Form Edit" --> Core["@lens-cms/core (Lens Engine)"]
  Core -- "Complement-Preserving v2 Patch" --> Store["Zustand + IndexedDB / NestJS API"]
  Store -- "Canonical v2 JSONB" --> DB["PostgreSQL 16 (JSONB)"]
  Store -- "sync:delta (v1Ops + v2Ops)" --> V1
  Store -- "sync:delta (v1Ops + v2Ops)" --> V2["Modern Client (Schema v2.0)"]
  V2 -- "Direct v2 Edits" --> Store
  Store -- "afterPublish (X-LensCMS-Signature)" --> Hooks["Registered Webhooks"]
```

### Monorepo Layout

```text
lens-cms/
├── AGENTS.md                  # Mandatory TypeScript, modularity, and testing guardrails
├── package.json               # Root workspace scripts (start, dev, clean, typecheck, test, build)
├── pnpm-workspace.yaml        # Workspace packages: packages/* and apps/*
├── tsconfig.base.json         # Shared strict TypeScript compiler options
├── docker-compose.yml         # PostgreSQL 16 container (db/user/pass: lenscms, port 5432)
├── playwright.config.ts       # Playwright E2E configuration
├── scripts/
│   └── clean.mjs              # Cross-platform build & cache cleaner
├── packages/
│   └── lens-core/             # @lens-cms/core — zero-dependency isomorphic lens engine
│       ├── src/
│       │   ├── types.ts
│       │   ├── json-pointer.ts
│       │   ├── patch-engine.ts
│       │   ├── primitives/    # rename, add, remove, plunge, hoist, wrap, unwrap, convert
│       │   ├── compiler.ts
│       │   ├── doc-transformer.ts
│       │   ├── patch-translator.ts
│       │   ├── schema-evolver.ts
│       │   ├── codegen.ts
│       │   ├── codegen-sdk.ts
│       │   ├── verifier.ts
│       │   └── profiler.ts
│       └── tests/             # Vitest unit + fast-check property-based suites
├── apps/
│   ├── web/                   # @lens-cms/web — React 19 + Vite + Tailwind + Zustand + dnd-kit Studio
│   └── api/                   # @lens-cms/api — NestJS + Prisma + PostgreSQL (JSONB) + Socket.IO
└── e2e/                       # Playwright end-to-end test suite
```

---

## Bidirectional Lens Primitives (`@lens-cms/core`)

| Primitive | Step Shape | Forward (`v1 → v2`) | Backward (`v2 → v1`) & Complement Preservation |
| :--- | :--- | :--- | :--- |
| **`rename`** | `{ kind: "rename", from, to }` | Moves field `from` → `to` | Moves `to` → `from` |
| **`add`** | `{ kind: "add", path, defaultValue }` | Inserts `defaultValue` (or preserves `baseDoc` value) | Hides `path` from `v1`; ignores `v1` patches |
| **`remove`** | `{ kind: "remove", path, fallbackValue }` | Deletes `path` from `v2` | Restores `baseDoc` value first, else `fallbackValue` |
| **`plunge`** | `{ kind: "plunge", field, container }` | Moves `field` into `container` | Hoists back out; cleans empty container |
| **`hoist`** | `{ kind: "hoist", container, field }` | Moves `container/field` out to `field` | Plunges `field` back into `container` |
| **`wrap`** | `{ kind: "wrap", path }` | Wraps scalar `x` into `[x, ...tail]` | Extracts `[0]` (`x`), preserving `[1..n]` in `v2` |
| **`unwrap`** | `{ kind: "unwrap", path }` | Extracts `[0]` from array | Wraps `x` back into `[x, ...tail]` from `baseDoc` |
| **`convert`** | `{ kind: "convert", path, forwardMap, reverseMap }` | Maps value via `forwardMap` | Maps value via `reverseMap` |

---

## Frontend Studio (`apps/web`)

- **3-Pane Visual Studio:**
  - **Left Pane (Legacy `v1.0`):** Recursive schema-driven form with an **Offline Edit Queue** toggle (queues `JsonPatchOp[]` while offline and flushes them in FIFO order with complement preservation on reconnect) and live `v1` projection inspector.
  - **Center Pane (Content-Type & Lens Pipeline):** Add new `v1` fields, drag-and-drop reorder `LensStep` cards via `@dnd-kit`, and append new steps across all 8 primitives.
  - **Right Pane (Modern `v2.0`):** Evolved `v2` form + canonical `v2` JSONB inspector showing `v2`-only fields preserved across `v1` edits.
- **Drawers & Collaboration:**
  - **Live SDK Export:** Copy-ready TypeScript interfaces, Zod schemas, and Fetch Client SDK.
  - **Branch Diff & Merge:** Compare `draft/q4-launch` (or custom branches) against `main` via `diffDocs` and merge into `main`.
  - **Engineering & Formal Laws:** Run 500 `fast-check` fuzz tests and a 1–50 step scaling benchmark (up to 10,000 synthetic docs).
  - **Two-Tab Cross-Version Live Sync:** Open `?client=v1` in Tab A and `?client=v2` in Tab B to watch edits sync live via `BroadcastChannel` (and Socket.IO when `VITE_API_URL` is configured).
  - **Shareable Snapshots:** Save and restore workspace snapshots at `/studio/:slug`.

---

## Backend Service (`apps/api`)

- **Database Models (`apps/api/prisma/schema.prisma`):** `Workspace`, `Collection`, `LensPipeline`, `Entry` (`dataV2Jsonb`), and `Webhook`.
- **Versioned REST Endpoints:**
  - `GET/POST/PATCH/DELETE /api/v1/:collectionSlug/entries` and `/:id` — translates `v1` payloads/patches onto `dataV2Jsonb` and returns `v1` projections.
  - `GET/POST/PATCH/DELETE /api/v2/:collectionSlug/entries` and `/:id` — reads/writes `dataV2Jsonb` directly.
  - `POST /api/snapshots` & `GET /api/snapshots/:slug` — persists and loads workspace snapshots.
- **Realtime & Webhooks:**
  - `SyncGateway` (Socket.IO) broadcasts `sync:delta` (`v1Ops` + `v2Ops`) to rooms keyed by `workspaceSlug`.
  - `WebhookService` dispatches `afterPublish` HTTP POST events signed with `X-LensCMS-Signature: sha256=...`.

---

## Getting Started

### Prerequisites
- **Node.js** `>= 22`
- **pnpm** `>= 10`
- **Docker** (optional, only required when running PostgreSQL + `apps/api`)

### Setup & Commands

```bash
# 1. Install workspace dependencies
pnpm install

# 2. (Optional) Start PostgreSQL 16 and generate Prisma client for apps/api
docker compose up -d
cp apps/api/.env.example apps/api/.env
pnpm --filter @lens-cms/api exec prisma generate
pnpm --filter @lens-cms/api exec prisma db push

# 3. Single startup command (builds @lens-cms/core and starts web + api in parallel)
pnpm start
# or
pnpm dev
```

For frontend-only local-first mode (no Postgres needed):
```bash
pnpm --filter @lens-cms/core build
pnpm --filter @lens-cms/web dev
```

### Quality, Testing & Cleanup Scripts

| Command | Description |
| :--- | :--- |
| `pnpm start` / `pnpm dev` | Builds `@lens-cms/core` and launches `apps/web` (`:5173`) + `apps/api` (`:4000`) |
| `pnpm typecheck` | Runs `tsc --noEmit` with strict settings across all packages |
| `pnpm test` | Runs Vitest unit and `fast-check` property-based suites |
| `pnpm build` | Builds `@lens-cms/core`, `@lens-cms/api`, and `@lens-cms/web` |
| `pnpm exec playwright test` | Runs Playwright E2E tests against the Vite dev server |
| `pnpm clean` | Removes all `dist/`, `.vite/`, `.vitest/`, `coverage/`, `test-results/`, and `*.tsbuildinfo` caches |
| `pnpm clean:all` | Performs a full clean including all `node_modules/` directories |

---

## Architecture Decision Records (ADRs)

### ADR-001: Cambria Edit Lenses & Base-Document Complement Preservation
- **Decision:** Model schema evolution as composable `LensStep[]` (`rename`, `add`, `remove`, `plunge`, `hoist`, `wrap`, `unwrap`, `convert`) with base-document complement preservation rather than destructive SQL migrations or one-way codegen.
- **Rationale:** Legacy `v1` clients can continue reading and patching records without wiping out `v2`-only fields (`priority`, `tags[1..n]`).

### ADR-002: Canonical `v2` `JSONB` Storage with `v1` Middleware Projection
- **Decision:** Store only the canonical `v2` document in `Entry.dataV2Jsonb` and project `v1` views/patches dynamically at the API/store boundary.
- **Rationale:** Avoids dual-table write synchronization bugs and keeps database migrations zero-downtime when a new lens step is published.

### ADR-003: Granular JSON-Pointer Zustand Selectors
- **Decision:** Bind every recursive form input (`StringField`, `NumberField`, `BooleanField`, `EnumSelectField`, `ArrayField`, `ObjectField`) to `usePointerValue(version, pointer)` instead of subscribing to the whole document object.
- **Rationale:** Typing in `/title` updates only `/title` along an immutable structural-sharing path, preventing sibling form fields from re-rendering.
