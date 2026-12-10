import { describe, expect, it } from "vitest";
import {
  compileLens,
  transformBackward,
  transformBackwardCompiled,
  transformForward,
  transformForwardCompiled,
  translatePatchBackward,
  translatePatchBackwardCompiled,
  translatePatchForward,
  translatePatchForwardCompiled,
} from "../src/index.js";
import type { JsonPatchOp, LensStep } from "../src/types.js";

describe("compiled lens & move/copy patch edge cases", () => {
  const steps: LensStep[] = [
    { kind: "rename", from: "/status", to: "/state" },
    {
      kind: "convert",
      path: "/state",
      forwardMap: { todo: false, done: true },
      reverseMap: { false: "todo", true: "done" },
    },
    { kind: "plunge", field: "/assignee", container: "/owner" },
    { kind: "wrap", path: "/tag" },
    { kind: "add", path: "/priority", defaultValue: "medium" },
    { kind: "remove", path: "/legacyId", fallbackValue: "LEGACY-000" },
  ];

  it("matches uncompiled forward/backward document and patch transforms", () => {
    const compiled = compileLens(steps);
    const v1 = { title: "Bug", status: "todo", assignee: "Ada", tag: "core", legacyId: "L-1" };
    const baseV2 = { title: "Old", state: true, owner: { assignee: "Grace" }, tag: ["old", "extra"], priority: "high" };

    expect(transformForwardCompiled(v1, compiled, baseV2)).toEqual(transformForward(v1, steps, baseV2));
    expect(transformBackwardCompiled(baseV2, compiled, v1)).toEqual(transformBackward(baseV2, steps, v1));

    const ops: JsonPatchOp[] = [
      { op: "replace", path: "/status", value: "done" },
      { op: "replace", path: "/tag", value: "perf" },
    ];
    expect(translatePatchForwardCompiled(ops, compiled)).toEqual(translatePatchForward(ops, steps));
    const v2Ops: JsonPatchOp[] = [
      { op: "replace", path: "/state", value: false },
      { op: "replace", path: "/priority", value: "low" },
    ];
    expect(translatePatchBackwardCompiled(v2Ops, compiled)).toEqual(translatePatchBackward(v2Ops, steps));
  });

  it("drops move/copy ops sourcing from v2-only or removed fields and rewrites wrap move/copy", () => {
    const compiled = compileLens(steps);
    const v2ToV1: JsonPatchOp[] = [
      { op: "move", from: "/priority", path: "/title" },
      { op: "copy", from: "/tag/1", path: "/title" },
      { op: "copy", from: "/tag/0", path: "/title" },
    ];
    expect(translatePatchBackwardCompiled(v2ToV1, compiled)).toEqual([
      { op: "copy", from: "/tag", path: "/title" },
    ]);

    const v1ToV2: JsonPatchOp[] = [
      { op: "move", from: "/legacyId", path: "/title" },
      { op: "copy", from: "/tag", path: "/title" },
    ];
    expect(translatePatchForwardCompiled(v1ToV2, compiled)).toEqual([
      { op: "copy", from: "/tag/0", path: "/title" },
    ]);
  });
});
