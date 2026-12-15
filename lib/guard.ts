import type {
  GuardFieldResult,
  GuardFieldStatus,
  GuardResult,
  InstructionFields,
} from "./schemas";

function normalizeUnit(unit: string | null): string | null {
  if (!unit) return null;
  const u = unit.trim().toLowerCase();
  if (
    u === "tablets" ||
    u === "tab" ||
    u === "tabs" ||
    u === "ಮಾತ್ರೆ" ||
    u === "ಮಾತ್ರೆಗಳು" ||
    u === "ಗುಳಿಗೆ" ||
    u === "ತಗೊಂದು"
  ) {
    return "tablet";
  }
  if (u === "capsules" || u === "cap" || u === "caps" || u === "ಕ್ಯಾಪ್ಸೂಲ್") {
    return "capsule";
  }
  if (u === "drops" || u === "drop" || u === "ಹನಿ" || u === "ಹನಿಗಳು") {
    return "drop";
  }
  if (u === "puffs" || u === "puff") return "puff";
  if (u === "spoons" || u === "spoon" || u === "tsp" || u === "ಚಮಚ") {
    return "tsp";
  }
  return u;
}

function formatDose(fields: InstructionFields): string | null {
  if (fields.dose_amount === null && !fields.dose_unit) return null;
  const amount = fields.dose_amount !== null ? String(fields.dose_amount) : "?";
  const unit = normalizeUnit(fields.dose_unit) ?? "";
  return unit ? `${amount} ${unit}` : amount;
}

function compareScalar(
  orig: string | number | null,
  trans: string | number | null
): GuardFieldStatus {
  const o = orig === null ? null : String(orig);
  const t = trans === null ? null : String(trans);
  if (o === null && t === null) return "match";
  if (o !== null && t === null) return "missing";
  if (o === null && t !== null) return "mismatch";
  return o === t ? "match" : "mismatch";
}

function compareNegations(
  origArr: string[],
  transArr: string[]
): GuardFieldStatus {
  const origSet = new Set(origArr.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const transSet = new Set(transArr.map((s) => s.trim().toLowerCase()).filter(Boolean));

  if (origSet.size === 0 && transSet.size === 0) return "match";
  if (origSet.size > 0 && transSet.size === 0) return "missing";
  if (origSet.size !== transSet.size) return "mismatch";
  for (const item of origSet) {
    if (!transSet.has(item)) return "mismatch";
  }
  return "match";
}

function compareWarnings(
  origArr: string[],
  transArr: string[]
): GuardFieldStatus {
  if (origArr.length === 0 && transArr.length === 0) return "match";
  if (origArr.length > 0 && transArr.length === 0) return "missing";
  const o = origArr.map((w) => w.trim().toLowerCase()).sort().join("|");
  const t = transArr.map((w) => w.trim().toLowerCase()).sort().join("|");
  return o === t ? "match" : "mismatch";
}

/**
 * Deterministic Critical-Word Guard (NO LLM).
 * Compares extracted fields from original instruction (Call A) vs back-translation (Call D).
 * Any mismatch/missing on dose, frequency, timing, duration, or negations => verified = false.
 * Drug and warnings are informational.
 */
export function runCriticalWordGuard(
  original: InstructionFields,
  translated: InstructionFields
): GuardResult {
  const origDose = formatDose(original);
  const transDose = formatDose(translated);

  const doseStatus = compareScalar(origDose, transDose);
  const freqStatus = compareScalar(
    original.frequency_per_day,
    translated.frequency_per_day
  );
  const timingStatus = compareScalar(original.timing, translated.timing);
  const durationStatus = compareScalar(
    original.duration_days,
    translated.duration_days
  );
  const negationsStatus = compareNegations(
    original.negations,
    translated.negations
  );
  const drugStatus = compareScalar(
    original.drug ? original.drug.trim().toLowerCase() : null,
    translated.drug ? translated.drug.trim().toLowerCase() : null
  );
  const warningsStatus = compareWarnings(
    original.warnings,
    translated.warnings
  );

  const fields: GuardFieldResult[] = [
    {
      field: "dose",
      original: origDose,
      translated: transDose,
      status: doseStatus,
    },
    {
      field: "frequency_per_day",
      original:
        original.frequency_per_day !== null
          ? String(original.frequency_per_day)
          : null,
      translated:
        translated.frequency_per_day !== null
          ? String(translated.frequency_per_day)
          : null,
      status: freqStatus,
    },
    {
      field: "timing",
      original: original.timing,
      translated: translated.timing,
      status: timingStatus,
    },
    {
      field: "duration_days",
      original:
        original.duration_days !== null ? String(original.duration_days) : null,
      translated:
        translated.duration_days !== null
          ? String(translated.duration_days)
          : null,
      status: durationStatus,
    },
    {
      field: "negations",
      original:
        original.negations.length > 0 ? original.negations.join(", ") : null,
      translated:
        translated.negations.length > 0
          ? translated.negations.join(", ")
          : null,
      status: negationsStatus,
    },
    {
      field: "drug",
      original: original.drug,
      translated: translated.drug,
      status: drugStatus,
    },
    {
      field: "warnings",
      original:
        original.warnings.length > 0 ? original.warnings.join("; ") : null,
      translated:
        translated.warnings.length > 0 ? translated.warnings.join("; ") : null,
      status: warningsStatus,
    },
  ];

  const criticalStatuses = [
    doseStatus,
    freqStatus,
    timingStatus,
    durationStatus,
    negationsStatus,
  ];
  const verified = criticalStatuses.every((s) => s === "match");

  return { verified, fields };
}
