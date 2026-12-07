import fc from "fast-check";
import { transformBackward, transformForward } from "./doc-transformer.js";
import { deepEqual } from "./patch-engine.js";
import type { JSONSchema7, JsonObject, JsonValue, LensStep } from "./types.js";

export interface VerificationCounterexample {
  input: JsonValue;
  expected: JsonValue;
  actual: JsonValue;
}

export interface VerificationReport {
  passed: boolean;
  runs: number;
  durationMs: number;
  violatedLaw?: "GetPut" | "PutGet";
  counterexample?: VerificationCounterexample;
}

function schemaToArbitrary(schema: JSONSchema7): fc.Arbitrary<JsonValue> {
  if (schema.enum && schema.enum.length > 0) {
    return fc.constantFrom(...schema.enum);
  }
  if (schema.type === "array") {
    const itemArb = schema.items ? schemaToArbitrary(schema.items) : fc.string();
    return fc.array(itemArb, { maxLength: 5 });
  }
  if (schema.type === "object" || schema.properties) {
    return objectArbitrary(schema);
  }
  if (schema.type === "integer") return fc.integer({ min: -1000, max: 1000 });
  if (schema.type === "number") {
    return fc.double({ min: -1000, max: 1000, noNaN: true, noDefaultInfinity: true });
  }
  if (schema.type === "boolean") return fc.boolean();
  if (schema.type === "null") return fc.constant(null);
  return fc.string({ maxLength: 24 });
}

function objectArbitrary(schema: JSONSchema7): fc.Arbitrary<JsonObject> {
  const props = schema.properties ?? {};
  const entries = Object.entries(props);
  if (entries.length === 0) return fc.constant({});
  const recordModel: Record<string, fc.Arbitrary<JsonValue>> = {};
  const required = new Set(schema.required ?? []);
  const requiredKeys: string[] = [];
  for (const [key, propSchema] of entries) {
    recordModel[key] = schemaToArbitrary(propSchema);
    if (required.has(key)) requiredKeys.push(key);
  }
  return fc.record(recordModel, { requiredKeys });
}

function checkGetPut(
  arb: fc.Arbitrary<JsonValue>,
  steps: readonly LensStep[],
  numRuns: number
): VerificationCounterexample | undefined {
  let failure: VerificationCounterexample | undefined;
  const result = fc.check(
    fc.property(arb, (s) => {
      const actual = transformBackward(transformForward(s, steps), steps, s);
      if (!deepEqual(actual, s)) {
        failure = { input: s, expected: s, actual };
        return false;
      }
      return true;
    }),
    { numRuns }
  );
  if (result.failed) return failure;
  return undefined;
}

function checkPutGet(
  arb: fc.Arbitrary<JsonValue>,
  steps: readonly LensStep[],
  numRuns: number
): VerificationCounterexample | undefined {
  let failure: VerificationCounterexample | undefined;
  const result = fc.check(
    fc.property(arb, arb, (s, s2) => {
      const v = transformForward(s2, steps);
      const putResult = transformBackward(v, steps, s);
      const actual = transformForward(putResult, steps, v);
      if (!deepEqual(actual, v)) {
        failure = { input: v, expected: v, actual };
        return false;
      }
      return true;
    }),
    { numRuns }
  );
  if (result.failed) return failure;
  return undefined;
}

export function verifyLensLaws(
  v1Schema: JSONSchema7,
  steps: readonly LensStep[],
  numRuns = 500
): VerificationReport {
  const start = Date.now();
  const arb = schemaToArbitrary(v1Schema);

  const getPutFailure = checkGetPut(arb, steps, numRuns);
  if (getPutFailure) {
    return {
      passed: false,
      runs: numRuns,
      durationMs: Date.now() - start,
      violatedLaw: "GetPut",
      counterexample: getPutFailure,
    };
  }

  const putGetFailure = checkPutGet(arb, steps, numRuns);
  if (putGetFailure) {
    return {
      passed: false,
      runs: numRuns,
      durationMs: Date.now() - start,
      violatedLaw: "PutGet",
      counterexample: putGetFailure,
    };
  }

  return {
    passed: true,
    runs: numRuns,
    durationMs: Date.now() - start,
  };
}
