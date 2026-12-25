const { test } = require("node:test");
const assert = require("node:assert");
const { PLANS, PRESETS, validateUsage, simulate, compare, sensitivity, createStore } = require("../lib/cost");
const byId = (id) => PLANS.find((p) => p.id === id);

test("moderate use: balanced plan wins with hand-checked total", () => {
  const c = compare(PRESETS.moderate);
  assert.equal(c.bestPlanId, "plan-balanced");
  // copays 240 + deductible 1500 + 20% of 2500=500 -> OOP 2240; premium 3840; total 6080
  assert.equal(c.bestTotalCents, 608000);
});
test("moderate use: high-deductible breakdown is exact", () => {
  const r = simulate(byId("plan-hd"), PRESETS.moderate);
  assert.equal(r.copaysCents, 32000);
  assert.equal(r.deductiblePaidCents, 300000);
  assert.equal(r.coinsuranceCents, 30000);
  assert.equal(r.outOfPocketCents, 362000);
  assert.equal(r.totalCostCents, 312000 + 362000 - 50000);
});
test("low use: high-deductible plan wins (premium dominates)", () => {
  const c = compare(PRESETS.low);
  assert.equal(c.bestPlanId, "plan-hd");
  assert.equal(c.bestTotalCents, 320000); // 3120 premium + 580 OOP (80 copays + 500 deductible) - 500 employer
});
test("high use: low-deductible plan wins and caps bind", () => {
  const c = compare(PRESETS.high);
  assert.equal(c.bestPlanId, "plan-low");
  assert.equal(c.bestTotalCents, 857000);
  const hd = c.results.find((r) => r.planId === "plan-hd");
  assert.equal(hd.hitOutOfPocketMax, true);
  assert.equal(hd.outOfPocketCents, 700000);
  assert.ok(hd.capSavedCents > 0);
});
test("zero use costs premium minus employer contribution only", () => {
  const r = simulate(byId("plan-hd"), { primaryVisits: 0, specialistVisits: 0, otherCareCents: 0 });
  assert.equal(r.outOfPocketCents, 0);
  assert.equal(r.totalCostCents, 262000);
  assert.equal(r.deductibleMet, false);
});
test("other care below deductible: no coinsurance", () => {
  const r = simulate(byId("plan-balanced"), { primaryVisits: 0, specialistVisits: 0, otherCareCents: 90000 });
  assert.equal(r.deductiblePaidCents, 90000);
  assert.equal(r.coinsuranceCents, 0);
});
test("worst case is premium + OOP max - employer contribution", () => {
  assert.equal(simulate(byId("plan-low"), PRESETS.low).worstCaseCents, 576000 + 300000);
  assert.equal(simulate(byId("plan-hd"), PRESETS.low).worstCaseCents, 312000 + 700000 - 50000);
});
test("compare sorts ascending and marks extra vs best", () => {
  const c = compare(PRESETS.moderate);
  for (let i = 1; i < c.results.length; i++) assert.ok(c.results[i].totalCostCents >= c.results[i - 1].totalCostCents);
  assert.equal(c.results[0].extraVsBestCents, 0);
  assert.equal(c.savingsVsWorstCents, c.results[3].totalCostCents - c.results[0].totalCostCents);
});
test("sensitivity finds crossover bands in order", () => {
  const bands = sensitivity({ primaryVisits: 4, specialistVisits: 2, otherCareCents: 0 });
  assert.ok(bands.length >= 2);
  assert.equal(bands[0].bestPlanId, "plan-hd");
  assert.equal(bands[bands.length - 1].fromOtherCareCents <= 3000000, true);
  for (let i = 1; i < bands.length; i++) assert.notEqual(bands[i].bestPlanId, bands[i - 1].bestPlanId);
});
test("validation rejects negative, fractional and huge inputs", () => {
  assert.ok(validateUsage({ primaryVisits: -1, specialistVisits: 0, otherCareCents: 0 }).primaryVisits);
  assert.ok(validateUsage({ primaryVisits: 1.5, specialistVisits: 0, otherCareCents: 0 }).primaryVisits);
  assert.ok(validateUsage({ primaryVisits: 0, specialistVisits: 0, otherCareCents: -5 }).otherCareCents);
  assert.deepEqual(validateUsage(PRESETS.low), {});
});
test("store: seeded scenarios carry comparisons", () => {
  const s = createStore();
  const list = s.listScenarios();
  assert.equal(list.length, 2);
  assert.equal(list[0].comparison.bestPlanId, "plan-balanced");
});
test("store: add validates, assigns id, delete works once", () => {
  const s = createStore();
  assert.ok(s.addScenario({ name: "", primaryVisits: 0, specialistVisits: 0, otherCareCents: 0 }).errors.name);
  const { scenario } = s.addScenario({ name: "My year", primaryVisits: 3, specialistVisits: 1, otherCareCents: 200000 });
  assert.equal(scenario.id, "SCN-003");
  assert.equal(s.deleteScenario("SCN-003"), true);
  assert.equal(s.deleteScenario("SCN-003"), false);
});
test("plan pays the remainder after deductible and coinsurance", () => {
  const r = simulate(byId("plan-balanced"), PRESETS.moderate);
  // other care 4000 - deductible 1500 - coinsurance 500 = 2000 paid by plan
  assert.equal(r.planPaysCents, 200000);
});
test("all money outputs are integer cents", () => {
  for (const r of compare({ primaryVisits: 3, specialistVisits: 1, otherCareCents: 123456 }).results)
    for (const k of ["copaysCents", "coinsuranceCents", "outOfPocketCents", "totalCostCents"])
      assert.ok(Number.isInteger(r[k]), k);
});
