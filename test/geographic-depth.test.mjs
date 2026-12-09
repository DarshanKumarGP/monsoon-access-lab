import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { areaTrip, areas } from "../src/area-routing.mjs";
import { routeOnStreets } from "../src/street-routing.mjs";

const load = name => JSON.parse(readFileSync(new URL("../src/data/"+name+"-modes.json",import.meta.url)));
const hoodi = load("hoodi"), mara = load("marathahalli");

test("both multimodal extracts have valid bounded topology and mapped closure IDs", () => {
  for (const [area,data] of [["hoodi",hoodi],["marathahalli",mara]]) {
    const [w,s,e,n] = data.bounds;
    assert.ok(data.points.every(([lat,lon]) => lat >= s && lat <= n && lon >= w && lon <= e));
    for (const [, ,speed,direction,parts,mode] of data.ways) {
      assert.ok(speed > 0 && [-1,0,1].includes(direction) && ["walk","cycle","drive"].includes(mode));
      assert.ok(parts.every(p=>p.length>1 && p.every(i=>Number.isInteger(i) && i>=0 && i<data.points.length)));
    }
    for (const c of areas[area].closures) assert.ok(data.ways.some(w=>w[0]===c.id));
  }
});

test("pedestrians can use a bidirectional footpath while cyclists and drivers obey independent permissions", () => {
  const d={points:[[0,0],[0,.001],[0,.002]],ways:[
    [1,"Street",30,1,[[0,1]],"drive"],[1,"Street",15,-1,[[0,1]],"cycle"],
    [1,"Street",4.8,0,[[0,1]],"walk"],[2,"Steps",3,0,[[1,2]],"walk"]]};
  assert.equal(routeOnStreets(d,1,0,null,"drive"),null);
  assert.ok(routeOnStreets(d,1,0,null,"cycle"));
  assert.equal(routeOnStreets(d,0,1,null,"cycle"),null);
  assert.equal(routeOnStreets(d,1,2,null,"cycle"),null);
  assert.deepEqual(routeOnStreets(d,2,0,null,"walk").nodes,[2,1,0]);
  assert.equal(routeOnStreets(d,2,0,2,"walk"),null);
});

test("Marathahalli closure changes driving and cycling while the walking route stays open", () => {
  for (const [mode,before,after] of [["drive","4.9","9.8"],["walk","20.2","20.2"],["cycle","10.8","16.6"]]) {
    const trip=areaTrip(mara,"marathahalli","dod","cross",mode,426988256);
    assert.equal(trip.normal.minutes.toFixed(1),before);
    assert.equal(trip.disruption.minutes.toFixed(1),after);
    assert.ok(trip.disruption.steps.every(s=>s.way!==426988256));
  }
});

test("Hoodi transit access compares sampled stops by walking time and respects a broken approach", () => {
  for (const [mode,expected,minutes] of [["bus","bhoruka","11.0"],["metro","garuda","4.1"]]) {
    const trip=areaTrip(hoodi,"hoodi","clinic","circle",mode,82904910);
    assert.equal(trip.normal.end.place.id,expected);
    assert.equal(trip.normal.minutes.toFixed(1),minutes);
    assert.ok(trip.normal.steps.length>0);
    assert.equal(trip.disruption,null);
    assert.ok(trip.start.offset<=.12 && trip.normal.end.offset<=.12);
  }
});
