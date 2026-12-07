import { describe, expect, it } from "vitest";
import { applyPatch, diffDocs } from "../src/patch-engine.js";
import type { JsonPatchOp } from "../src/types.js";

describe("patch-engine (RFC 6902)", () => {
  it("applies add, remove, replace, move, and copy immutably", () => {
    const doc = { title: "Hello", tags: ["a", "c"], meta: { views: 1 } };
    const ops: JsonPatchOp[] = [
      { op: "add", path: "/tags/1", value: "b" },
      { op: "replace", path: "/title", value: "World" },
      { op: "copy", from: "/meta/views", path: "/viewsCopy" },
      { op: "move", from: "/meta/views", path: "/views" },
      { op: "remove", path: "/meta" },
    ];
    const result = applyPatch(doc, ops);
    expect(result).toEqual({
      title: "World",
      tags: ["a", "b", "c"],
      viewsCopy: 1,
      views: 1,
    });
    expect(doc.tags).toEqual(["a", "c"]);
  });

  it("diffs two documents and round-trips via applyPatch", () => {
    const before = { a: 1, b: [1, 2, 3], c: { x: true, y: "old" } };
    const after = { a: 1, b: [1, 4], c: { x: true, z: "new" }, d: "added" };
    const patch = diffDocs(before, after);
    expect(applyPatch(before, patch)).toEqual(after);
  });

  it("throws on invalid RFC 6902 operations", () => {
    expect(() => applyPatch({ a: 1 }, [{ op: "remove", path: "/missing" }])).toThrow();
    expect(() => applyPatch({ a: 1 }, [{ op: "replace", path: "/missing", value: 2 }])).toThrow();
    expect(() =>
      applyPatch({ a: { b: 1 } }, [{ op: "move", from: "/a", path: "/a/b" }])
    ).toThrow();
  });
});
