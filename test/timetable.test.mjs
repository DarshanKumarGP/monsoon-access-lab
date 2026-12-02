import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { nextScheduledTrip, scheduledClock, timetableComparison } from "../src/timetable.mjs";

const data = JSON.parse(readFileSync(new URL("../src/data/east-timetables.json", import.meta.url)));

test("the bundled pilot compares complete door-to-door arrival estimates and preserves the open bus baseline", () => {
  const open = timetableComparison(data, "2026-12-02", "08:20", false);
  assert.equal(open.best, "bus");
  assert.equal(open.bus.route, "304-K");
  assert.equal(scheduledClock(open.bus.arrival), "08:52");
  assert.equal(scheduledClock(open.metro.arrival), "09:03");
  assert.equal(open.bus.boarding, open.readyAt + open.bus.walkIn + open.bus.wait);
  assert.equal(open.metro.arrival, open.metro.alighting + open.metro.walkOut);

  const suspended = timetableComparison(data, "2026-12-02", "08:20", true);
  assert.equal(suspended.best, "metro");
  assert.deepEqual(suspended.bus, open.bus);
  assert.deepEqual(suspended.metro, open.metro);
});

test("weekly metro service and the end of the schedule depend on the date and time", () => {
  const sunday = timetableComparison(data, "2026-12-06", "05:05", false);
  const monday = timetableComparison(data, "2026-12-07", "04:30", false);
  assert.equal(scheduledClock(sunday.metro.boarding), "07:57");
  assert.equal(scheduledClock(monday.metro.boarding), "05:12");
  const overnight = timetableComparison(data, "2026-12-02", "23:59", false);
  assert.equal(overnight.bus, null);
  assert.equal(overnight.metro, null);
  assert.equal(overnight.best, null);
});

test("scheduled trip selection handles calendar exceptions, overnight boarding, and reaching the platform", () => {
  const feed = {
    calendars: {
      weekday: { start: "2026-12-01", end: "2026-12-31", days: [1, 1, 1, 1, 1, 0, 0], exceptions: { "2026-12-03": false } },
      holiday: { exceptions: { "2026-12-03": true } }
    },
    patterns: [
      { route: "Weekday", stops: ["A", "B"], service: "weekday", walk: [120, 60], times: [[28800, 29400], [86700, 87300]] },
      { route: "Holiday", stops: ["A", "B"], service: "holiday", walk: [120, 60], times: [[28800, 29400], [29100, 29700]] }
    ]
  };
  assert.equal(nextScheduledTrip(feed, "2026-12-03", 0).route, "Weekday");
  assert.equal(nextScheduledTrip(feed, "2026-12-03", 0).boarding, 300);
  const holiday = nextScheduledTrip(feed, "2026-12-03", 28740);
  assert.equal(holiday.route, "Holiday");
  assert.equal(holiday.boarding, 29100);
  assert.equal(scheduledClock(86700), "00:05 next day");
});

test("invalid and out-of-range date or time fields leave the comparison empty", () => {
  for (const [date, time] of [["2026-11-08", "08:20"], ["2026-11-99", "08:20"],
    ["2027-02-30", "08:20"], ["2026-12-02", "24:00"], ["2026-12-02", ""], ["", "08:20"]]) {
    assert.equal(timetableComparison(data, date, time, false), null);
  }
});
