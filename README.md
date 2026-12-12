# Monsoon Access Lab

Monsoon Access Lab is a tabletop planning tool for disruptions to roads and essential services. Changing a road closure recalculates road, bus and metro trips, congestion estimates, access to primary care, and relief-site options.

**New here?** [Try the four-step flood exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo) or [watch the captioned demo](https://darshankumargp.github.io/monsoon-access-lab/walkthrough.mp4). See the difference between being near a clinic and finding an available slot, then test where additional kits or a road reopening could help. The tour keeps your current exercise unchanged. [Transcript and reviewer tasks](DEMO.md)

## Run the exercise

Open the [live app](https://darshankumargp.github.io/monsoon-access-lab/), or download the standalone `monsoon-access-lab.html` from a GitHub Release and open it directly. The file includes its scripts, styles, fonts, and map data. In the source checkout, `site/index.html` links to these entry points.

For development, install Node.js 24.16 or newer and run:

~~~sh
npm ci
npm test
npm run dev
~~~

Open the local URL printed by Vite. Run `npm run build` to produce the static site in `dist` and the offline HTML file in `releases`.

## Response capacity

Open [Relief](https://darshankumargp.github.io/monsoon-access-lab/#/relief) and choose **Response capacity**. Set the number of teams, requests per 1,000 residents, clinic slots, slots per team and shared kits for one illustrative shift. Compare the recommended sites and an alternative when available. The scenario selector changes the map and breakdown. The dispatch brief always uses the active scenario.

The planner rounds demand up per community. It assigns each request at most once through an integer maximum-flow model. Only open clinics and depot-reachable outreach sites within the selected travel time can serve that community. Every assignment uses a slot and each outreach assignment also consumes one kit from the shared supply. The model repeats the allocation with 25 extra kits at the same sites to test what more stock could change.

Plans maximize the lower of the two served totals, then the average, then favor fewer teams and the geographic ranking. Unmet requests are split between those with no site in range and those with insufficient capacity within reach. Tied allocations can serve different communities. The model does not assign clinical priority, predict real demand or track stock across shifts. [Worked example](DEMO.md#response-capacity) · [Assumptions](SOURCES.md#response-capacity-assumptions)

Capacity settings stay in the local exercise. Save a version 2 scenario file from Brief to share them. Opening it recomputes the allocation and clears review. Geographic-only files remain version 1 and can still be opened.

## Mapped street routes

Open [Travel → Explore mapped street routes](https://darshankumargp.github.io/monsoon-access-lab/#/travel/streets). Choose Marathahalli or Hoodi and compare driving, cycling, or walking with a closure. In Hoodi, choose a bus or metro approach to compare reachable stops on foot. The dashed line is the edge of the extract. The map and calculations also work in the offline release. [Data and reproduction](SOURCES.md#multimodal-street-coverage-9-december-2026)

## Shared coordination

**Team** adds an optional, free Node.js/SQLite service with individual accounts, reporter/reviewer/coordinator/admin roles, independent report review, shared planning scenarios, revision conflicts, and an attributed decision history. Apply a reviewed observation to the team scenario, then deliberately load it into your planning pages. Your brief returns to draft. The public Pages site and offline HTML stay standalone; shared authentication and storage run on the optional server.

After building, run `npm run coordination:init` once, save the generated admin password privately, then run `npm run coordination`. Open `http://127.0.0.1:4174/#/coordinate`. The prebuilt `monsoon-team-server.tar.gz` release also runs directly with Node, without npm dependencies. See the [team setup, roles, backup and recovery guide](COORDINATION.md) for local and remote operation. Remote sharing requires an operator-managed HTTPS host; this is not provisioned by Pages.

## Information desk and city explorer

**Monitor** adds context and a report-to-decision workflow. Load an optional 24-hour rainfall forecast from Open-Meteo, or open the official SACHET and IMD information pages. Forecasts show retrieval time, hourly values, and freshness. They do not automatically close roads or imply a safe route. The free weather endpoint is for this non-commercial educational demo.

Choose **Try demo reports**, then review the Marathahalli Underpass reopening. Enter a review note to see the impact preview. At the default scenario and 15-minute care target, applying it brings 6,300 modeled residents back within reach of care. Travel, Relief, and Brief immediately use the changed scenario; the brief must be reviewed again. Reports older than six hours cannot be applied without a new observation.

Reports and review notes stay on this device. Export reports for handoff; imports always require a new local review. The exercise itself starts from its preset after reload. Save its inputs from **Brief** to resume the same scenario. Local review is not authenticated verification, and dismissal does not reverse an applied change.

**Explore** adds a separate interactive city map. Select a neighborhood, choose **Load detailed map · online**, and switch to **3D** to see mapped building heights. Use **2D**, **Fit whole pilot area**, fullscreen, and the standard-map fallback as needed. **Compare travel from here** carries the selected community into Travel. The bundled map and all exercise calculations remain available offline. Building geometry provides context; it does not represent flood depths or verified road conditions.

## Browser checks

After `npm run build`, run `npm run test:browser`. On Windows the test configuration uses installed Google Chrome. On other platforms first run `npx playwright install chromium`. CI installs Chromium and runs the same tests before publishing. The suite checks report review and shared-scenario changes, weather/cache/failure handling, map controls, 320-pixel layouts, imported text, and the standalone HTML with external requests blocked.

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

In Geographic reach mode the relief planner enumerates every combination within the one- or two-site limit. It includes each site only in scenarios where the depot can reach it. It ranks plans by worst-case population coverage, average coverage, fewer teams, and then shorter maximum dispatch time. Each community's population is counted once. The map and community table show changes for the inspected scenario. The brief covers the active exercise scenario. A site's hours and service capacity are outside this geographic model.

Review and dispatch actions are local exercise states. Both documents carry the exercise label. The versioned JSON scenario file carries the exercise inputs and selected relief sites. Review and simulated dispatch status are session-local. Scenario files are read in the browser.

- [Build plan](PLAN.md)
- [Expansion research and product sequence](RESEARCH.md)
- [Security and privacy boundaries](SECURITY.md)
- [Data sources and current validation](SOURCES.md)
- [Codex Evidence Pack](EVIDENCE.md)
- [Contest submission links](SUBMISSION.md)
