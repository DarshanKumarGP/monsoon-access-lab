import React from "react";
import { Boxes } from "lucide-react";
import { defaults, limits } from "./capacity.mjs";
import { places, whole } from "./exercise.mjs";

const fields = {
  rate: "Requests per 1,000", mah: "Mahadevapura slots", white: "Whitefield slots",
  perTeam: "Slots per team", kits: "Shared outreach kits"
};

export function CapacityControls({ capacity, changeCapacity, budget, changeBudget, outcome, threshold, sites }) {
  const a = outcome.allocation;
  const blocked = sites.filter(id => !outcome.reachable.includes(id));
  return <section className="panel inner-panel capacity-panel" aria-label="Relief planning mode">
    <div className="capacity-heading">
      <div className="title-with-icon"><Boxes size={18} /><h2>Planning goal</h2></div>
      <div className="capacity-switch" role="group" aria-label="Planning goal">
        <button type="button" aria-pressed={!capacity} onClick={() => capacity && changeCapacity(null)}>Geographic reach</button>
        <button type="button" aria-pressed={!!capacity} onClick={() => !capacity && changeCapacity(defaults)}>Response capacity</button>
      </div>
    </div>
    {!a ? <p className="muted">Geographic reach counts residents near a site. Choose Response capacity to set team slots and kits and count requests served.</p> : <>
      <p className="muted">One simulated shift. Each request needs one slot within {threshold} minutes. Outreach also uses one kit per request. All inputs are illustrative.</p>
      <div className="capacity-inputs">
        <div><label htmlFor="budget">Available teams</label>
          <select id="budget" value={budget} onChange={event => changeBudget(+event.target.value)}>
            <option value="0">0 teams</option><option value="1">1 team</option><option value="2">2 teams</option>
          </select></div>
        {Object.entries(fields).map(([key, label]) => {
          const step = key === "rate" ? 1 : 25;
          const choices = Array.from({ length: limits[key] / step + 1 }, (_, i) => i * step);
          if (!choices.includes(capacity[key])) choices.push(capacity[key]);
          const closed = a.sites.find(s => s.id === key)?.closed;
          return <div key={key}><label htmlFor={"capacity-" + key}>{label}</label>
            <select id={"capacity-" + key} value={capacity[key]} disabled={closed}
              onChange={event => changeCapacity({ ...capacity, [key]: +event.target.value })}>
              {choices.sort((x, y) => x - y).map(n => <option key={n} value={n}>{closed ? "Out of service" : whole.format(n)}</option>)}
            </select></div>;
        })}
      </div>
      <div className="shift-summary" role="status">
        <div className="capacity-heading"><h3>{outcome.name}</h3><span>Clinics alone serve {outcome.baselineServed} · Outreach adds {a.served - outcome.baselineServed}</span></div>
        <div className="capacity-track" aria-hidden="true">{[a.served, a.shortfall, a.outside].map((n, i) =>
          <i key={i} style={{ width: (100 * n / (a.total || 1)) + "%" }} />)}</div>
        <div className="capacity-legend"><strong>{a.served} of {a.total} served</strong><span>{a.shortfall} lack capacity</span><span>{a.outside} outside target</span><b>{a.unmet} unmet</b></div>
      </div>
      <div className="capacity-note">
        {!a.total ? <p>No requests at this demand level.</p> : <>
          {a.sites.filter(s => s.closed).map(site => <p key={site.id}>{places.get(site.id)} is out of service. Reopen it in Overview to use its slots.</p>)}
          {!!blocked.length && <p>No route from the depot to {blocked.map(id => places.get(id)).join(", ")} in this scenario.</p>}
          {a.shortfall > 0 && !sites.length && <p>Clinics in range have too few slots for the remaining requests.</p>}
          {!budget ? <p>No teams available. Only clinics can serve requests.</p> :
            !capacity.perTeam ? <p>Teams have no slots this shift.</p> :
            !capacity.kits ? <p>No kits available. Outreach requires one kit per request.</p> :
            !sites.length ? <p>No reachable outreach plan improves the two-scenario result.</p> : null}
          {a.shortfall > 0 && !!sites.length && <p>{a.extraKitGain > 0 ? "Another 25 kits could serve " + a.extraKitGain + " more requests at these sites." :
            "At these sites, extra kits alone serve no additional requests. Check slots and travel times."}</p>}
          {a.outside > 0 && <p>Requests outside the target need a closer site or a shorter route. More slots alone cannot help them.</p>}
        </>}
      </div>
    </>}
  </section>;
}

export function CapacityDetails({ outcome, plan }) {
  const a = outcome.allocation;
  return <section className="panel inner-panel section-gap" aria-label="Shift allocation">
    <div className="panel-heading tight"><div><h2>Shift allocation</h2>
      <p>{outcome.name} · {a.kitsUsed} of {plan.capacity.kits} outreach kits used</p></div></div>
    <div className="site-usage">{a.sites.map(site => <div key={site.id}>
      <span>{places.get(site.id)} · {site.mobile ? "Outreach" : "Clinic"}</span>
      <strong>{site.closed ? "Out of service" : site.used + " / " + site.slots + " slots used"}</strong>
    </div>)}</div>
    <div className="table-scroll" tabIndex={0} aria-label="Shift comparison">
      <table><thead><tr>{["Scenario", "Clinics alone", "With plan", "Unmet", "Outside target", "Lack capacity"].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>{plan.results.map(({ name, baselineServed, allocation: row }) => <tr key={name}><th scope="row">{name}</th>
          <td>{baselineServed}</td><td>{row.served}</td><td>{row.unmet}</td><td>{row.outside}</td><td>{row.shortfall}</td></tr>)}</tbody>
      </table>
    </div>
    <p className="muted">Requests are rounded up per community. The model maximizes total service. Several allocations can tie, so community counts illustrate one possible split. No clinical priority is assigned.</p>
  </section>;
}
