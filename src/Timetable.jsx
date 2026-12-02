import React, { useState } from "react";
import { BusFront, CalendarDays, TrainFront } from "lucide-react";
import { scheduledClock, timetableComparison } from "./timetable.mjs";
import data from "./data/east-timetables.json";

const duration = seconds => Math.ceil(seconds / 60) + " min";

function ScheduledOption({ mode, route, suspended, preferred, readyAt }) {
  const bus = mode === "bus";
  const Icon = bus ? BusFront : TrainFront;
  const title = bus ? "BMTC bus" : "Namma Metro";
  return <article className="panel inner-panel timetable-option">
    <div className="timetable-option-heading">
      <span className={"mode-icon " + mode}><Icon size={19} aria-hidden="true" /></span>
      <div><h2>{title}</h2>{route && <p>{bus ? route.route : route.route + " Line"}</p>}</div>
      {preferred && <span className="timetable-tag">Earliest arrival</span>}
    </div>
    {suspended ? <p className="timetable-note">Bus boarding is suspended in this exercise.
      {route && " With boarding open, estimated arrival would be " + scheduledClock(route.arrival) + "."}</p>
      : route ? <>
        <div className="timetable-arrival"><strong>{scheduledClock(route.arrival)}</strong>
          <span>estimated arrival · {duration(route.arrival - readyAt)} from origin</span></div>
        <ol className="timetable-steps">
          <li><span>Board at {route.stops[0]}<small>{duration(route.walkIn)} to reach the stop · {route.wait ? duration(route.wait) + " wait" : "no wait"}</small></span>
            <strong>{scheduledClock(route.boarding)}</strong></li>
          <li><span>Get off at {route.stops[1]}<small>{duration(route.walkOut)} to reach the destination</small></span>
            <strong>{scheduledClock(route.alighting)}</strong></li>
        </ol>
      </> : <p className="timetable-note">No remaining departure on this date in the bundled sample.</p>}
  </article>;
}

export function Timetable() {
  const [date, setDate] = useState("2026-12-02");
  const [time, setTime] = useState("08:20");
  const [busSuspended, setBusSuspended] = useState(false);
  const comparison = timetableComparison(data, date, time, busSuspended);
  return <>
    <section className="panel inner-panel" aria-labelledby="timetable-journey">
      <div className="panel-heading tight title-with-icon"><CalendarDays size={18} aria-hidden="true" />
        <h2 id="timetable-journey">KR Puram Metro entrance to Pattandur Agrahara Metro entrance</h2>
      </div>
      <div className="timetable-controls">
        <div><label htmlFor="service-date">Service date</label><input id="service-date" type="date" min={data.start} max={data.end} value={date}
          onInput={event => setDate(event.currentTarget.value)} /></div>
        <div><label htmlFor="ready-time">Ready at origin (IST)</label><input id="ready-time" type="time" value={time}
          onInput={event => setTime(event.currentTarget.value)} /></div>
        <label className="timetable-toggle"><input type="checkbox" checked={busSuspended}
          onChange={event => setBusSuspended(event.target.checked)} /> Simulate bus boarding suspension at KR Puram</label>
      </div>
    </section>
    <div aria-live="polite" className="section-gap">
      {comparison ? <div className="timetable-results">
        <ScheduledOption mode="bus" route={comparison.bus} suspended={busSuspended} preferred={comparison.best === "bus"} readyAt={comparison.readyAt} />
        <ScheduledOption mode="metro" route={comparison.metro} preferred={comparison.best === "metro"} readyAt={comparison.readyAt} />
      </div> : <p className="panel inner-panel">Choose a valid time and a service date between {data.start} and {data.end}.</p>}
    </div>
    <p className="muted timetable-sources">This exercise uses selected direct trips from dated, unofficial timetables. Bus walks and metro station access are estimates. The boarding switch applies to this comparison.
      {" "}<a href={data.bus.source}>Bus data</a> · <a href={data.metro.source}>Metro data</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a></p>
  </>;
}
