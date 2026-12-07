import type { JsonPatchOp, LensStep } from "@lens-cms/core";
import { describe, expect, it } from "vitest";
import { computeNextV2, projectEntryForVersion } from "../src/entries/entries.service.js";
import { signWebhookPayload } from "../src/webhooks/webhook.service.js";

const steps: LensStep[] = [
  { kind: "rename", from: "/status", to: "/state" },
  {
    kind: "convert",
    path: "/state",
    forwardMap: { todo: false, done: true },
    reverseMap: { "false": "todo", "true": "done" },
  },
  { kind: "plunge", field: "/assignee", container: "/owner" },
  { kind: "wrap", path: "/tag" },
  { kind: "rename", from: "/tag", to: "/tags" },
  { kind: "add", path: "/priority", defaultValue: "medium" },
];

describe("entries v1/v2 translation service", () => {
  const currentV2 = {
    title: "Fix bug",
    state: false,
    owner: { assignee: "Ada" },
    tags: ["core", "urgent-fix"],
    priority: "high",
  };

  it("projects canonical v2 record to v1 and back without losing v2-only fields", () => {
    const v1View = projectEntryForVersion(currentV2, steps, "v1");
    expect(v1View).toEqual({
      title: "Fix bug",
      status: "todo",
      assignee: "Ada",
      tag: "core",
    });

    const v1Patch: JsonPatchOp[] = [
      { op: "replace", path: "/status", value: "done" },
      { op: "replace", path: "/tag", value: "backend" },
    ];
    const nextV2 = computeNextV2(currentV2, v1Patch, steps, "v1");
    expect(nextV2).toEqual({
      title: "Fix bug",
      state: true,
      owner: { assignee: "Ada" },
      tags: ["backend", "urgent-fix"],
      priority: "high",
    });
  });

  it("applies v2 patches directly and signs webhook payloads", () => {
    const v2Patch: JsonPatchOp[] = [{ op: "replace", path: "/priority", value: "low" }];
    const nextV2 = computeNextV2(currentV2, v2Patch, steps, "v2");
    expect(nextV2).toEqual({ ...currentV2, priority: "low" });

    const sig = signWebhookPayload("secret", '{"ok":true}');
    expect(sig).toMatch(/^sha256=[a-f0-9]{64}$/);
  });
});
