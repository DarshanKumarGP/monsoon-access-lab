# Monsoon Access Lab

Monsoon Access Lab is a tabletop planning tool for disruptions to roads and essential services. Changing a road closure recalculates road, bus and metro trips, congestion estimates, access to primary care, and relief-site options.

## Run the exercise

Open the [live app](https://darshankumargp.github.io/monsoon-access-lab/), or download the standalone `monsoon-access-lab.html` from a GitHub Release and open it directly. The file includes its scripts, styles, fonts, and map data. In the source checkout, `site/index.html` links to these entry points.

For development, install Node.js 22 or newer and run:

~~~sh
npm ci
npm test
npm run dev
~~~

Open the local URL printed by Vite. Run `npm run build` to produce the static site in `dist` and the offline HTML file in `releases`.

## Demonstration

For a four-minute path with expected results, use the [reviewer walkthrough](DEMO.md).

1. In **Overview**, choose Monsoon disruption. Change a road closure or take an exercise care site out of service. At the default 15-minute target, the unedited scenario moves 6,300 modeled residents outside the target. Use the table’s **Change** column to see small travel-time differences or lost access. Open **Population** or **Mapped care** to inspect sourced reference data. Use **Expand map** for a larger exercise view and **Fit all points** to reset the framing. **Open this area in Google Maps** opens the current viewport in Google.
2. In **Travel**, compare road, walking, bus and metro options. The comparison shows normal and active times and names closed links that the normal route used. Select a mode to see its path and how its minutes break down. In **Test a street closure**, choose two streets in Marathahalli, then switch between **Normal route** and **With closure** on the map.
3. In **Relief**, compare worst-case and average coverage for the recommended plan and its alternative. Use **Inspect scenario on map** to see where each plan restores access and which communities remain outside the target. Switch to one team to see what changes.
4. In **Brief**, choose the intended review team and inspect **Exercise alert** and **Dispatch brief**. Mark them reviewed to download the selected text. You can simulate dispatch if a site is reachable. Changing the scenario, trip, plan or review team returns both documents to draft.
5. Use **Save scenario file** to share the exercise inputs with another reviewer. They can open the live app or the standalone HTML, go to **Brief**, and select **Load scenario file**. The exercise recalculates locally and both previews start in draft.

For a timetable example, open **Travel → Compare scheduled bus and metro**. On 2 December 2026 at 08:20 IST, the bundled sample estimates arrival near ITPL at 08:52 by BMTC bus 304-K and 09:03 by Purple Line metro. Simulate a bus boarding suspension to compare the remaining option. The timetable is a separate corridor exercise that runs offline.

From **Overview**, open **Test what-if changes** to compare a recovery action or additional outage against the active exercise. With the default scenario, reopening the modeled Marathahalli Underpass link brings 6,300 residents in Seetharampalya and Munnekollal within 15 minutes of care. You can inspect other options before applying one to the shared exercise.

## Model and data

The map includes a dated OpenStreetMap street and water extract, community-mapped healthcare facilities, and the WorldPop 2020 population grid. The planning engine still uses simplified exercise links, assumed travel times, demand, capacities, facilities, populations, and transit schedules. The reference layers give geographic context alongside the model. The clinic controls affect both relief comparison scenarios.

The road model assigns a fixed set of trip volumes to shortest-time paths and recomputes link travel times over 12 rounds. A link is marked heavily loaded at 85% of its assumed capacity. Bus ride times include road delays and a one-minute stop allowance per segment. Metro rail times are fixed, and closures can still affect station access walks. Each transit option boards one service and adds half its modeled headway.

The relief planner enumerates every combination within the one- or two-site limit. It includes each site only in scenarios where the depot can reach it. It ranks plans by worst-case population coverage, average coverage, fewer teams, and then shorter maximum dispatch time. Each community's population is counted once. The map and community table show changes for the inspected scenario. The brief covers the active exercise scenario. A site's hours and service capacity are outside this geographic model.

Review and dispatch actions are local exercise states. Both documents carry the exercise label. The versioned JSON scenario file carries the exercise inputs and selected relief sites. Review and simulated dispatch status are session-local. Scenario files are read in the browser.

- [Build plan](PLAN.md)
- [Data sources and current validation](SOURCES.md)
- [Codex Evidence Pack](EVIDENCE.md)
- [Contest submission links](SUBMISSION.md)
