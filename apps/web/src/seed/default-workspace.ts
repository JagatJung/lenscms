import type { JSONSchema7, JsonObject, LensStep } from "@lens-cms/core";

export interface WorkspaceEntry {
  id: string;
  v2Doc: JsonObject;
}

export interface BranchData {
  name: string;
  entries: Record<string, WorkspaceEntry>;
  activeEntryId: string;
}

export const DEFAULT_WORKSPACE_NAME = "Issue Tracker";
export const DEFAULT_COLLECTION_NAME = "issues";

export const DEFAULT_V1_SCHEMA: JSONSchema7 = {
  type: "object",
  required: ["title", "status", "assignee", "tag", "legacyId"],
  properties: {
    title: { type: "string", title: "Title" },
    status: { type: "string", title: "Status", enum: ["todo", "done"] },
    assignee: { type: "string", title: "Assignee" },
    tag: { type: "string", title: "Tag" },
    legacyId: { type: "string", title: "Legacy ID" },
  },
};

export const DEFAULT_LENS_STEPS: LensStep[] = [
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
  { kind: "remove", path: "/legacyId", fallbackValue: "LEGACY-000" },
];

export function createDefaultBranches(): Record<string, BranchData> {
  return {
    main: {
      name: "main",
      activeEntryId: "iss-1",
      entries: {
        "iss-1": {
          id: "iss-1",
          v2Doc: {
            title: "Ship bidirectional edit lenses",
            state: false,
            owner: { assignee: "Ada Lovelace" },
            tags: ["core", "cambria"],
            priority: "high",
          },
        },
        "iss-2": {
          id: "iss-2",
          v2Doc: {
            title: "Verify GetPut and PutGet laws",
            state: true,
            owner: { assignee: "Grace Hopper" },
            tags: ["testing", "fast-check"],
            priority: "medium",
          },
        },
      },
    },
    "draft/q4-launch": {
      name: "draft/q4-launch",
      activeEntryId: "iss-3",
      entries: {
        "iss-3": {
          id: "iss-3",
          v2Doc: {
            title: "Publish Q4 release notes",
            state: false,
            owner: { assignee: "Margaret Hamilton" },
            tags: ["launch", "docs"],
            priority: "urgent",
          },
        },
      },
    },
  };
}
