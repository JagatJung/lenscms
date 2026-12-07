import { describe, expect, it } from "vitest";
import {
  stepBackward,
  stepForward,
  stepPatchBackward,
  stepPatchForward,
} from "../src/primitives/index.js";
import type { LensStep } from "../src/types.js";

describe("lens primitives", () => {
  it("rename: transforms docs and patches bidirectionally", () => {
    const step: LensStep = { kind: "rename", from: "/user/name", to: "/user/fullName" };
    const v1 = { user: { name: "Ada", role: "admin" } };
    const v2 = stepForward(v1, step);
    expect(v2).toEqual({ user: { fullName: "Ada", role: "admin" } });
    expect(stepBackward(v2, step)).toEqual(v1);

    const fwd = stepPatchForward([{ op: "replace", path: "/user/name", value: "Grace" }], step);
    expect(fwd).toEqual([{ op: "replace", path: "/user/fullName", value: "Grace" }]);
    expect(stepPatchBackward(fwd, step)).toEqual([
      { op: "replace", path: "/user/name", value: "Grace" },
    ]);
  });

  it("add & remove: hide/restore fields with baseDoc complement preservation", () => {
    const addStep: LensStep = { kind: "add", path: "/meta/subtitle", defaultValue: "Untitled" };
    const v1 = { meta: { title: "Hello" } };
    expect(stepForward(v1, addStep)).toEqual({ meta: { title: "Hello", subtitle: "Untitled" } });
    const baseV2 = { meta: { title: "Old", subtitle: "Custom Subtitle" } };
    expect(stepForward(v1, addStep, baseV2)).toEqual({
      meta: { title: "Hello", subtitle: "Custom Subtitle" },
    });
    expect(stepBackward(baseV2, addStep)).toEqual({ meta: { title: "Old" } });
    expect(
      stepPatchBackward(
        [
          { op: "replace", path: "/meta/title", value: "New" },
          { op: "replace", path: "/meta/subtitle", value: "Changed" },
        ],
        addStep
      )
    ).toEqual([{ op: "replace", path: "/meta/title", value: "New" }]);

    const removeStep: LensStep = { kind: "remove", path: "/legacyId", fallbackValue: 0 };
    expect(stepForward({ id: "a", legacyId: 42 }, removeStep)).toEqual({ id: "a" });
    expect(stepBackward({ id: "a" }, removeStep, { id: "a", legacyId: 42 })).toEqual({
      id: "a",
      legacyId: 42,
    });
    expect(stepBackward({ id: "a" }, removeStep)).toEqual({ id: "a", legacyId: 0 });
  });

  it("plunge & hoist: move fields into/out of containers", () => {
    const plunge: LensStep = { kind: "plunge", field: "/author", container: "/meta" };
    const v1 = { title: "Post", author: "Ada" };
    const v2 = stepForward(v1, plunge);
    expect(v2).toEqual({ title: "Post", meta: { author: "Ada" } });
    expect(stepBackward(v2, plunge)).toEqual(v1);
    expect(stepPatchForward([{ op: "replace", path: "/author", value: "Grace" }], plunge)).toEqual([
      { op: "replace", path: "/meta/author", value: "Grace" },
    ]);

    const hoist: LensStep = { kind: "hoist", container: "/meta", field: "/author" };
    expect(stepForward(v2, hoist)).toEqual(v1);
    expect(stepBackward(v1, hoist)).toEqual(v2);
  });

  it("wrap & unwrap: convert scalars <-> arrays while preserving tail elements", () => {
    const wrap: LensStep = { kind: "wrap", path: "/tag" };
    const v1 = { tag: "news" };
    expect(stepForward(v1, wrap)).toEqual({ tag: ["news"] });
    expect(stepForward(v1, wrap, { tag: ["old", "featured", "tech"] })).toEqual({
      tag: ["news", "featured", "tech"],
    });
    expect(stepBackward({ tag: ["news", "featured"] }, wrap)).toEqual({ tag: "news" });

    const fwd = stepPatchForward([{ op: "replace", path: "/tag", value: "blog" }], wrap);
    expect(fwd).toEqual([{ op: "replace", path: "/tag/0", value: "blog" }]);
    expect(
      stepPatchBackward(
        [
          { op: "replace", path: "/tag/0", value: "blog" },
          { op: "add", path: "/tag/1", value: "extra" },
        ],
        wrap
      )
    ).toEqual([{ op: "replace", path: "/tag", value: "blog" }]);

    const unwrap: LensStep = { kind: "unwrap", path: "/tag" };
    expect(stepForward({ tag: ["news", "extra"] }, unwrap)).toEqual({ tag: "news" });
    expect(stepBackward({ tag: "news" }, unwrap, { tag: ["old", "extra"] })).toEqual({
      tag: ["news", "extra"],
    });
  });

  it("convert: maps enum/scalar values in docs and patches", () => {
    const convert: LensStep = {
      kind: "convert",
      path: "/status",
      forwardMap: { draft: 0, published: 1 },
      reverseMap: { "0": "draft", "1": "published" },
    };
    expect(stepForward({ status: "published" }, convert)).toEqual({ status: 1 });
    expect(stepBackward({ status: 1 }, convert)).toEqual({ status: "published" });
    expect(stepPatchForward([{ op: "replace", path: "/status", value: "draft" }], convert)).toEqual(
      [{ op: "replace", path: "/status", value: 0 }]
    );
    expect(stepPatchBackward([{ op: "replace", path: "/status", value: 1 }], convert)).toEqual([
      { op: "replace", path: "/status", value: "published" },
    ]);
  });
});
