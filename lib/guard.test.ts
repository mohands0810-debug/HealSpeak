import test from "node:test";
import assert from "node:assert/strict";
import { runCriticalWordGuard } from "./guard.ts";
import type { InstructionFields } from "./schemas.ts";

const baseFields: InstructionFields = {
  drug: "Paracetamol",
  dose_amount: 1,
  dose_unit: "tablet",
  frequency_per_day: 2,
  timing: "after_meals",
  duration_days: 5,
  negations: ["no_alcohol"],
  warnings: ["drink plenty of water"],
};

test("passes when all critical fields match", () => {
  const back: InstructionFields = {
    ...baseFields,
    dose_unit: "tablets", // plural normalization should match
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, true);
  assert.equal(
    result.fields.find((f) => f.field === "dose")?.status,
    "match"
  );
});

test("normalizes Kannada dose units to match English back-translation", () => {
  const knOrig: InstructionFields = {
    ...baseFields,
    dose_unit: "ಮಾತ್ರೆ",
  };
  const enBack: InstructionFields = {
    ...baseFields,
    dose_unit: "tablet",
  };
  const result = runCriticalWordGuard(knOrig, enBack);
  assert.equal(result.verified, true);
  assert.equal(
    result.fields.find((f) => f.field === "dose")?.status,
    "match"
  );
});

test("fails when dose amount mismatches", () => {
  const back: InstructionFields = {
    ...baseFields,
    dose_amount: 2,
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, false);
  assert.equal(
    result.fields.find((f) => f.field === "dose")?.status,
    "mismatch"
  );
});

test("fails when timing is missing in back-translation", () => {
  const back: InstructionFields = {
    ...baseFields,
    timing: null,
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, false);
  assert.equal(
    result.fields.find((f) => f.field === "timing")?.status,
    "missing"
  );
});

test("fails when negation is dropped", () => {
  const back: InstructionFields = {
    ...baseFields,
    negations: [],
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, false);
  assert.equal(
    result.fields.find((f) => f.field === "negations")?.status,
    "missing"
  );
});

test("passes when negations are reordered but identical as sets", () => {
  const orig: InstructionFields = {
    ...baseFields,
    negations: ["no_alcohol", "do_not_crush"],
  };
  const back: InstructionFields = {
    ...baseFields,
    negations: ["do_not_crush", "no_alcohol"],
  };
  const result = runCriticalWordGuard(orig, back);
  assert.equal(result.verified, true);
});

test("fails when duration_days mismatches", () => {
  const back: InstructionFields = {
    ...baseFields,
    duration_days: 3,
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, false);
  assert.equal(
    result.fields.find((f) => f.field === "duration_days")?.status,
    "mismatch"
  );
});

test("warnings difference alone does not fail verification (informational)", () => {
  const back: InstructionFields = {
    ...baseFields,
    warnings: [],
  };
  const result = runCriticalWordGuard(baseFields, back);
  assert.equal(result.verified, true);
  assert.equal(
    result.fields.find((f) => f.field === "warnings")?.status,
    "missing"
  );
});
