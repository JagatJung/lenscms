import { cloneJson, isJsonObject, parsePointer } from "./json-pointer.js";
import { joinContainerField, normalizePointer } from "./primitives/patch-helpers.js";
import type { JSONSchema7, JSONSchema7Type, JsonValue, LensStep } from "./types.js";

function cloneSchema(schema: JSONSchema7): JSONSchema7 {
  return JSON.parse(JSON.stringify(schema)) as JSONSchema7;
}

function getPropAndReq(
  root: JSONSchema7,
  rawPath: string
): { prop: JSONSchema7 | undefined; required: boolean } {
  const segs = parsePointer(normalizePointer(rawPath));
  let cur: JSONSchema7 | undefined = root;
  let required = false;
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (!cur?.properties || seg === undefined) return { prop: undefined, required: false };
    required = cur.required?.includes(seg) ?? false;
    cur = cur.properties[seg];
  }
  return { prop: cur, required };
}

function setPropAndReq(
  root: JSONSchema7,
  rawPath: string,
  prop: JSONSchema7,
  required: boolean
): JSONSchema7 {
  const segs = parsePointer(normalizePointer(rawPath));
  if (segs.length === 0) return cloneSchema(prop);
  const next = cloneSchema(root);
  let cur = next;
  for (let i = 0; i < segs.length - 1; i++) {
    const seg = segs[i];
    if (seg === undefined) continue;
    cur.properties ??= {};
    cur.properties[seg] ??= { type: "object", properties: {} };
    cur = cur.properties[seg] as JSONSchema7;
  }
  const last = segs[segs.length - 1];
  if (last === undefined) return next;
  cur.properties ??= {};
  cur.properties[last] = cloneSchema(prop);
  const req = new Set(cur.required ?? []);
  if (required) req.add(last);
  else req.delete(last);
  if (req.size > 0) cur.required = [...req];
  else delete cur.required;
  return next;
}

function deleteProp(root: JSONSchema7, rawPath: string): JSONSchema7 {
  const segs = parsePointer(normalizePointer(rawPath));
  if (segs.length === 0) return root;
  const next = cloneSchema(root);
  let cur: JSONSchema7 | undefined = next;
  for (let i = 0; i < segs.length - 1; i++) {
    const seg = segs[i];
    if (!cur?.properties || seg === undefined) return next;
    cur = cur.properties[seg];
  }
  const last = segs[segs.length - 1];
  if (!cur?.properties || last === undefined) return next;
  delete cur.properties[last];
  if (cur.required) {
    const filtered = cur.required.filter((r) => r !== last);
    if (filtered.length > 0) cur.required = filtered;
    else delete cur.required;
  }
  return next;
}

function inferSchemaFromValue(val: JsonValue): JSONSchema7 {
  if (val === null) return { type: "null", default: null };
  if (typeof val === "string") return { type: "string", default: val };
  if (typeof val === "boolean") return { type: "boolean", default: val };
  if (typeof val === "number") {
    return { type: Number.isInteger(val) ? "integer" : "number", default: val };
  }
  if (Array.isArray(val)) {
    const item = val[0] !== undefined ? inferSchemaFromValue(val[0]) : { type: "string" as const };
    return { type: "array", items: item, default: cloneJson(val) };
  }
  const properties: Record<string, JSONSchema7> = {};
  if (isJsonObject(val)) {
    for (const [k, v] of Object.entries(val)) properties[k] = inferSchemaFromValue(v);
  }
  return { type: "object", properties, default: cloneJson(val) };
}

function inferTypeFromValues(vals: readonly JsonValue[]): JSONSchema7Type | undefined {
  if (vals.length === 0) return undefined;
  const first = vals[0];
  if (typeof first === "string" && vals.every((v) => typeof v === "string")) return "string";
  if (typeof first === "boolean" && vals.every((v) => typeof v === "boolean")) return "boolean";
  if (typeof first === "number" && vals.every((v) => typeof v === "number")) {
    return vals.every((v) => typeof v === "number" && Number.isInteger(v)) ? "integer" : "number";
  }
  return undefined;
}

function moveSchemaProp(root: JSONSchema7, from: string, to: string): JSONSchema7 {
  const { prop, required } = getPropAndReq(root, from);
  if (!prop) return root;
  return setPropAndReq(deleteProp(root, from), to, prop, required);
}

function applySchemaStep(schema: JSONSchema7, step: LensStep): JSONSchema7 {
  switch (step.kind) {
    case "rename":
      return moveSchemaProp(schema, step.from, step.to);
    case "add":
      return setPropAndReq(schema, step.path, inferSchemaFromValue(step.defaultValue), false);
    case "remove":
      return deleteProp(schema, step.path);
    case "plunge":
      return moveSchemaProp(schema, step.field, joinContainerField(step.container, step.field));
    case "hoist": {
      const target = joinContainerField(step.container, step.field);
      const moved = moveSchemaProp(schema, target, step.field);
      const containerInfo = getPropAndReq(moved, step.container);
      const isEmpty = containerInfo.prop?.properties && Object.keys(containerInfo.prop.properties).length === 0;
      return isEmpty ? deleteProp(moved, step.container) : moved;
    }
    case "wrap": {
      const { prop, required } = getPropAndReq(schema, step.path);
      return prop ? setPropAndReq(schema, step.path, { type: "array", items: prop }, required) : schema;
    }
    case "unwrap": {
      const { prop, required } = getPropAndReq(schema, step.path);
      return prop?.type === "array" && prop.items
        ? setPropAndReq(schema, step.path, prop.items, required)
        : schema;
    }
    case "convert": {
      const { prop, required } = getPropAndReq(schema, step.path);
      if (!prop) return schema;
      const mappedVals = Object.values(step.forwardMap);
      const nextProp: JSONSchema7 = { ...prop };
      const inferred = inferTypeFromValues(mappedVals);
      if (inferred) nextProp.type = inferred;
      if (prop.enum || mappedVals.length > 0) nextProp.enum = cloneJson(mappedVals);
      return setPropAndReq(schema, step.path, nextProp, required);
    }
  }
}

export function evolveSchema(v1Schema: JSONSchema7, steps: readonly LensStep[]): JSONSchema7 {
  let current = cloneSchema(v1Schema);
  for (const step of steps) {
    current = applySchemaStep(current, step);
  }
  return current;
}
