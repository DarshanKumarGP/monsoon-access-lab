import assert from "node:assert/strict";
import test from "node:test";
import { initialScenario, scenarioAnalysis } from "../src/exercise.mjs";
import { compareImpacts, rankImpacts } from "../src/impact.mjs";

test("reopening candidates change one road and report the communities that regain access", () => {
  const settings = initialScenario();
  const analysis = scenarioAnalysis(settings);
  const { before, cases } = compareImpacts(settings, analysis, "recovery");
  const [best] = rankImpacts(cases, "recovery", "care");
  assert.equal(cases.length, 3);
  assert.equal(best.label, "Reopen Marathahalli Underpass");
  assert.equal(before.covered, 35900);
  assert.equal(best.after.covered, 42200);
  assert.equal(best.careChange, 6300);
  assert.deepEqual(best.communities.map(place => [place.name, place.gained]), [["Seetharampalya", true], ["Munnekollal", true]]);
  assert.deepEqual(best.next, { ...settings, closed: ["kad-mun", "nall-var"] });
  assert.ok(settings.closed.includes("mara-kund"));
  assert.equal(scenarioAnalysis(best.next).coverage.covered, best.after.covered);
});

test("additional failures include care outages and rank the largest loss first", () => {
  const settings = initialScenario();
  const analysis = scenarioAnalysis(settings);
  const { cases } = compareImpacts(settings, analysis, "failure");
  const [worst] = rankImpacts(cases, "failure", "care");
  assert.equal(worst.label, "Suspend Mahadevapura care site");
  assert.equal(worst.careChange, -23900);
  assert.deepEqual(worst.next, { ...settings, unavailableCare: ["mah"] });
  assert.equal(worst.communities.reduce((sum, place) => sum + (place.gained ? 1 : -1) * place.residents, 0), worst.careChange);
});

test("road-trip ranking prefers fewer disconnected trips during recovery and exposes the worst failure", () => {
  const options = [
    { label: "A", careChange: 300, tripsChange: -20 },
    { label: "B", careChange: 200, tripsChange: -40 },
    { label: "C", careChange: 100, tripsChange: -40 }
  ];
  assert.deepEqual(rankImpacts(options, "recovery", "road").map(item => item.label), ["B", "C", "A"]);
  assert.deepEqual(rankImpacts(options, "failure", "road").map(item => item.label), ["A", "C", "B"]);
  const settings = { ...initialScenario(), closed: [], unavailableCare: [] };
  assert.deepEqual(compareImpacts(settings, scenarioAnalysis(settings), "recovery").cases, []);
});
