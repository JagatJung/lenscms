import { describe, expect, it } from "vitest";
import {
  applyV1PatchToV2,
  composeLens,
  diffDocs,
  invertLens,
  transformBackward,
  transformForward,
  translatePatchBackward,
  translatePatchForward,
} from "../src/index.js";
import type { LensStep } from "../src/types.js";

const articleV1ToV2: LensStep[] = [
  { kind: "rename", from: "/headline", to: "/title" },
  { kind: "add", path: "/subtitle", defaultValue: "" },
  { kind: "plunge", field: "/author", container: "/meta" },
  { kind: "wrap", path: "/tags" },
  {
    kind: "convert",
    path: "/status",
    forwardMap: { draft: "DRAFT", live: "PUBLISHED" },
    reverseMap: { DRAFT: "draft", PUBLISHED: "live" },
  },
];

describe("multi-step lens pipeline", () => {
  it("transforms documents forward and backward with complement preservation", () => {
    const v1 = {
      headline: "Hello Cambria",
      author: "Ada",
      tags: "architecture",
      status: "live",
    };

    const v2 = transformForward(v1, articleV1ToV2);
    expect(v2).toEqual({
      title: "Hello Cambria",
      subtitle: "",
      meta: { author: "Ada" },
      tags: ["architecture"],
      status: "PUBLISHED",
    });

    expect(transformBackward(v2, articleV1ToV2)).toEqual(v1);

    const richV2 = {
      title: "Old Title",
      subtitle: "Deep Dive",
      meta: { author: "Ada" },
      tags: ["old", "lenses", "cms"],
      status: "PUBLISHED",
    };
    expect(transformForward(v1, articleV1ToV2, richV2)).toEqual({
      title: "Hello Cambria",
      subtitle: "Deep Dive",
      meta: { author: "Ada" },
      tags: ["architecture", "lenses", "cms"],
      status: "PUBLISHED",
    });
  });

  it("applies v1 patches to v2 without overwriting v2-only fields or array tails", () => {
    const currentV2 = {
      title: "Original",
      subtitle: "Preserved Subtitle",
      meta: { author: "Ada" },
      tags: ["primary", "secondary"],
      status: "DRAFT",
    };

    const currentV1View = transformBackward(currentV2, articleV1ToV2);
    const editedV1 = {
      headline: "Updated by v1",
      author: "Grace",
      tags: "updated-primary",
      status: "live",
    };

    const v1Patch = diffDocs(currentV1View, editedV1);
    const nextV2 = applyV1PatchToV2(currentV2, v1Patch, articleV1ToV2);

    expect(nextV2).toEqual({
      title: "Updated by v1",
      subtitle: "Preserved Subtitle",
      meta: { author: "Grace" },
      tags: ["updated-primary", "secondary"],
      status: "PUBLISHED",
    });
  });

  it("composes and inverts pipelines consistently", () => {
    const inv = invertLens(articleV1ToV2);
    const composed = composeLens(articleV1ToV2, inv);
    expect(composed).toHaveLength(articleV1ToV2.length * 2);

    const v1Ops = translatePatchBackward(
      translatePatchForward([{ op: "replace", path: "/headline", value: "X" }], articleV1ToV2),
      articleV1ToV2
    );
    expect(v1Ops).toEqual([{ op: "replace", path: "/headline", value: "X" }]);
  });
});
