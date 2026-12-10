import test from "node:test";
import assert from "node:assert/strict";
import { allocateRequests, capacityBrief, defaults, limits, readCapacity } from "../src/capacity.mjs";
import { initialScenario, scenarioAnalysis, reliefChoices } from "../src/exercise.mjs";
import { serializeScenario, readScenarioFile } from "../src/scenario-file.mjs";
import { pilot } from "../site/data/east-bengaluru.mjs";

const settings = initialScenario();
function choices(budget, changes = {}, overrides = {}) {
  const exercise = { ...settings, ...overrides };
  return reliefChoices(scenarioAnalysis(exercise), exercise.threshold, budget, { ...defaults, ...changes });
}

test("a flexible request moves to the second clinic to preserve the only option for another community", () => {
  const result = allocateRequests([
    { requests: 4, targets: ["a", "b"] }, { requests: 3, targets: ["a"] }, { requests: 2, targets: [] }
  ], [{ id: "a", slots: 3 }, { id: "b", slots: 4 }], 0);
  assert.deepEqual(result.rows.map(r => r.served), [4, 3, 0]);
  assert.deepEqual([result.total, result.outside, result.shortfall], [9, 2, 0]);
});

test("two teams share three kits, a clinic serves two more and one community is isolated", () => {
  const result = allocateRequests([
    { requests: 8, targets: ["c", "one", "two"] }, { requests: 2, targets: [] }
  ], [{ id: "c", slots: 2 }, { id: "one", mobile: true, slots: 2 }, { id: "two", mobile: true, slots: 2 }], 3);
  assert.deepEqual([result.served, result.unmet, result.shortfall, result.outside, result.kitsUsed], [5, 5, 3, 2, 3]);
  assert.deepEqual(result.sites.map(s => s.used), [2, 2, 1]);
});

test("two-scenario ranking, extra kits and geographic differences match the pilot example", () => {
  const [plan, alt] = choices(2);
  assert.deepEqual(plan.sites, ["mun", "bell"]);
  assert.ok(plan.worstServed >= alt.worstServed);
  assert.deepEqual(plan.results.map(({ allocation: a, baselineServed }) =>
    [a.total, baselineServed, a.served, a.outside, a.shortfall, a.extraKitGain]),
  [[527, 270, 420, 0, 107, 25], [527, 270, 420, 49, 58, 25]]);
  assert.match(capacityBrief(plan).join("\n"), /Unmet: 107 .*outside target: 0 .*capacity shortfall: 107/);
  assert.equal(choices(1)[0].results[0].allocation.extraKitGain, 0);
  assert.equal(choices(2, { kits: 175 })[0].worstServed, 445);
});

test("no teams, kits, slots or demand never generates a dispatch", () => {
  for (const plans of [choices(0), choices(2, { kits: 0 }), choices(1, { perTeam: 0 }), choices(2, { rate: 0 })]) {
    assert.equal(plans.length, 1);
    assert.deepEqual(plans[0].sites, []);
    for (const r of plans[0].results) {
      assert.deepEqual(r.deployments, []);
      assert.equal(r.allocation.served, r.baselineServed);
      assert.equal(r.allocation.kitsUsed, 0);
    }
  }
  assert.equal(choices(2, { rate: 0 })[0].results[0].allocation.total, 0);
});

test("clinics with no slots and clinics out of service have distinct unmet causes", () => {
  const zero = choices(0, { mah: 0, white: 0 })[0].results[0].allocation;
  assert.deepEqual([zero.served, zero.shortfall, zero.outside], [0, 359, 168]);
  const outage = choices(0, {}, { unavailableCare: ["mah", "white"] })[0];
  for (const { allocation: a } of outage.results) {
    assert.deepEqual([a.served, a.shortfall, a.outside], [0, 0, 527]);
    assert.ok(a.sites.every(s => s.closed && !s.slots));
  }
});

test("isolating the depot removes active dispatch even when the comparison can use teams", () => {
  const plan = choices(2, {}, { closed: pilot.roads.map(r => r.id) })[0];
  assert.deepEqual(plan.results[0].deployments, []);
  assert.equal(plan.results[0].allocation.kitsUsed, 0);
  assert.ok(plan.results[1].allocation.kitsUsed > 0);
  assert.match(capacityBrief(plan).join("\n"), /Outreach kits used: 0 of 150/);
});

test("allocations conserve requests, slots and stock across budgets, thresholds and outages", () => {
  for (const budget of [0, 1, 2]) for (const threshold of [5, 15, 30]) for (const kits of [1, 63, 1000]) {
    const plans = choices(budget, { kits, rate: 7 }, { threshold, unavailableCare: ["mah"] });
    for (const plan of plans) for (const { allocation: a, deployments, baselineServed } of plan.results) {
      assert.ok(deployments.length <= budget && a.kitsUsed <= kits && a.served >= baselineServed);
      assert.equal(a.kitsUsed, a.sites.filter(s => s.mobile).reduce((n, s) => n + s.used, 0));
      assert.equal(a.served, a.sites.reduce((n, s) => n + s.used, 0));
      assert.ok(a.sites.every(s => s.used <= s.slots && (!s.closed || !s.used)));
      assert.ok(a.rows.every(r => r.served >= 0 && r.requests === r.unmet + r.served && !r.targets.includes("mah")));
      assert.equal(a.total, a.served + a.shortfall + a.outside);
    }
  }
});

test("capacity snapshots recompute an alternative or clinic-only plan and discard untrusted results", () => {
  for (const [budget, planIndex] of [[2, 1], [0, 0]]) {
    const plan = choices(budget)[planIndex];
    const state = { settings, budget, journey: { from: "var", to: "krp" }, audience: "Transit operations" };
    const value = JSON.parse(serializeScenario({ ...state, plan }));
    assert.equal(value.version, 2);
    value.relief.served = 99999;
    value.reviewed = true;
    assert.deepEqual(readScenarioFile(JSON.stringify(value)), { ...state, planIndex, capacity: defaults });
    assert.throws(() => readScenarioFile(JSON.stringify({ ...value, version: 1 })), /version 2/);
    value.relief.capacity.kits = -1;
    assert.throws(() => readScenarioFile(JSON.stringify(value)), /Invalid response capacity/);
  }
});

test("malformed demand and resource fields fail closed", () => {
  for (const [field, max] of Object.entries(limits)) for (const bad of [-1, max + 1, 2.5, null, "10", undefined]) {
    assert.throws(() => readCapacity({ ...defaults, [field]: bad }), /Invalid response capacity/);
  }
  assert.throws(() => choices(3));
});
