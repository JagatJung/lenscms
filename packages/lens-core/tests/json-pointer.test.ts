import { describe, expect, it } from "vitest";
import {
  cloneJson,
  deleteAtPointer,
  escapeSegment,
  formatPointer,
  getAtPointer,
  hasPointer,
  parsePointer,
  setAtPointer,
  unescapeSegment,
} from "../src/json-pointer.js";

describe("json-pointer (RFC 6901)", () => {
  it("escapes and unescapes ~ and /", () => {
    expect(escapeSegment("a/b~c")).toBe("a~1b~0c");
    expect(unescapeSegment("a~1b~0c")).toBe("a/b~c");
    expect(unescapeSegment("~01")).toBe("~1");
  });

  it("parses and formats pointers", () => {
    expect(parsePointer("")).toEqual([]);
    expect(parsePointer("/a/b~1c/~0")).toEqual(["a", "b/c", "~"]);
    expect(formatPointer(["a", "b/c", "~"])).toBe("/a/b~1c/~0");
    expect(formatPointer([])).toBe("");
    expect(() => parsePointer("no-slash")).toThrow();
  });

  it("reads, checks, sets, and deletes immutably", () => {
    const doc = { user: { name: "Ada" }, tags: ["a", "b"] };
    expect(getAtPointer(doc, "/user/name")).toBe("Ada");
    expect(getAtPointer(doc, "/tags/1")).toBe("b");
    expect(hasPointer(doc, "/user/missing")).toBe(false);

    const updated = setAtPointer(doc, "/user/name", "Grace");
    expect(getAtPointer(updated, "/user/name")).toBe("Grace");
    expect(getAtPointer(doc, "/user/name")).toBe("Ada");

    const appended = setAtPointer(doc, "/tags/-", "c");
    expect(getAtPointer(appended, "/tags/2")).toBe("c");
    expect(doc.tags).toEqual(["a", "b"]);

    const deleted = deleteAtPointer(appended, "/tags/1");
    expect(getAtPointer(deleted, "/tags")).toEqual(["a", "c"]);
    expect(cloneJson(doc)).toEqual(doc);
  });
});
