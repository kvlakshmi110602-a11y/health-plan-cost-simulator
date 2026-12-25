// Health Plan Cost Simulator — shared core. Sample/fake data only.
// Simplified model, labelled everywhere: copays count toward the out-of-pocket
// maximum but not the deductible; "other care" (labs, imaging, procedures)
// is subject to deductible then coinsurance; total out-of-pocket is capped
// at the plan maximum. Not insurance, tax, or financial advice.
// All money is integer cents.

const PLANS = [
  { id: "plan-hd", name: "Sample High-Deductible Plan", monthlyPremiumCents: 26000, deductibleCents: 300000, coinsurancePercent: 30, primaryCopayCents: 4000, specialistCopayCents: 8000, outOfPocketMaxCents: 700000, employerContributionCents: 50000 },
  { id: "plan-balanced", name: "Sample Balanced Plan", monthlyPremiumCents: 32000, deductibleCents: 150000, coinsurancePercent: 20, primaryCopayCents: 3000, specialistCopayCents: 6000, outOfPocketMaxCents: 500000, employerContributionCents: 0 },
  { id: "plan-low", name: "Sample Low-Deductible Plan", monthlyPremiumCents: 48000, deductibleCents: 50000, coinsurancePercent: 10, primaryCopayCents: 2000, specialistCopayCents: 4000, outOfPocketMaxCents: 300000, employerContributionCents: 0 },
  { id: "plan-copay", name: "Sample Copay-Focused Plan", monthlyPremiumCents: 40000, deductibleCents: 100000, coinsurancePercent: 25, primaryCopayCents: 1500, specialistCopayCents: 3000, outOfPocketMaxCents: 450000, employerContributionCents: 0 },
];

const PRESETS = {
  low: { label: "Low use", primaryVisits: 2, specialistVisits: 0, otherCareCents: 50000 },
  moderate: { label: "Moderate use", primaryVisits: 4, specialistVisits: 2, otherCareCents: 400000 },
  high: { label: "High use", primaryVisits: 6, specialistVisits: 6, otherCareCents: 2000000 },
};

function validateUsage(u) {
  const errors = {};
  if (!u || typeof u !== "object") return { usage: "Usage object is required" };
  for (const f of ["primaryVisits", "specialistVisits"]) {
    if (!Number.isInteger(u[f]) || u[f] < 0 || u[f] > 100) errors[f] = "Must be a whole number between 0 and 100";
  }
  if (!Number.isInteger(u.otherCareCents) || u.otherCareCents < 0 || u.otherCareCents > 100000000)
    errors.otherCareCents = "Must be integer cents between 0 and 100000000";
  return errors;
}

function simulate(plan, usage) {
  const copaysCents = usage.primaryVisits * plan.primaryCopayCents + usage.specialistVisits * plan.specialistCopayCents;
  const deductiblePaidCents = Math.min(usage.otherCareCents, plan.deductibleCents);
  const afterDeductibleCents = usage.otherCareCents - deductiblePaidCents;
  const coinsuranceCents = Math.round((afterDeductibleCents * plan.coinsurancePercent) / 100);
  const uncappedOutOfPocketCents = copaysCents + deductiblePaidCents + coinsuranceCents;
  const outOfPocketCents = Math.min(uncappedOutOfPocketCents, plan.outOfPocketMaxCents);
  const capSavedCents = uncappedOutOfPocketCents - outOfPocketCents;
  const annualPremiumCents = plan.monthlyPremiumCents * 12;
  const totalCostCents = annualPremiumCents + outOfPocketCents - plan.employerContributionCents;
  const worstCaseCents = annualPremiumCents + plan.outOfPocketMaxCents - plan.employerContributionCents;
  const planPaysCents = Math.max(0, usage.otherCareCents - deductiblePaidCents - coinsuranceCents) + capSavedCents;
  return {
    planId: plan.id, planName: plan.name, copaysCents, deductiblePaidCents, coinsuranceCents,
    uncappedOutOfPocketCents, outOfPocketCents, capSavedCents, hitOutOfPocketMax: capSavedCents > 0,
    annualPremiumCents, employerContributionCents: plan.employerContributionCents,
    totalCostCents, worstCaseCents, planPaysCents,
    deductibleMet: usage.otherCareCents >= plan.deductibleCents,
  };
}

function compare(usage, plans = PLANS) {
  const results = plans.map((p) => simulate(p, usage)).sort((a, b) => a.totalCostCents - b.totalCostCents);
  const best = results[0], worst = results[results.length - 1];
  for (const r of results) {
    r.isBest = r.planId === best.planId;
    r.extraVsBestCents = r.totalCostCents - best.totalCostCents;
  }
  return { usage, results, bestPlanId: best.planId, bestTotalCents: best.totalCostCents, savingsVsWorstCents: worst.totalCostCents - best.totalCostCents };
}

// Sweep "other care" spending and report which plan wins in each band —
// the crossover points are the real decision insight.
function sensitivity(baseUsage, maxOtherCareCents = 3000000, stepCents = 50000) {
  const bands = [];
  for (let other = 0; other <= maxOtherCareCents; other += stepCents) {
    const { bestPlanId, bestTotalCents } = compare({ ...baseUsage, otherCareCents: other });
    const last = bands[bands.length - 1];
    if (last && last.bestPlanId === bestPlanId) { last.toOtherCareCents = other; }
    else bands.push({ fromOtherCareCents: other, toOtherCareCents: other, bestPlanId, bestTotalAtStartCents: bestTotalCents });
  }
  return bands;
}

function createStore() {
  let scenarios = [
    { id: "SCN-001", name: "Moderate year (sample)", ...PRESETS.moderate },
    { id: "SCN-002", name: "Surgery year (sample)", ...PRESETS.high },
  ];
  let next = 3;
  return {
    plans: () => PLANS,
    presets: () => PRESETS,
    compare, sensitivity,
    listScenarios: () => scenarios.map((s) => ({ ...s, comparison: compare(s) })),
    addScenario(input) {
      const errors = validateUsage(input);
      if (!input || typeof input.name !== "string" || !input.name.trim()) errors.name = "Name is required";
      if (Object.keys(errors).length) return { errors };
      const s = { id: `SCN-${String(next++).padStart(3, "0")}`, name: input.name.trim(),
        primaryVisits: input.primaryVisits, specialistVisits: input.specialistVisits, otherCareCents: input.otherCareCents };
      scenarios.push(s);
      return { scenario: { ...s, comparison: compare(s) } };
    },
    deleteScenario(id) {
      const before = scenarios.length;
      scenarios = scenarios.filter((s) => s.id !== id);
      return scenarios.length < before;
    },
  };
}

module.exports = { PLANS, PRESETS, validateUsage, simulate, compare, sensitivity, createStore };
