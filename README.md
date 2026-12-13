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

**Monitor** adds context and a report-to-decision workflow. Choose **Load current forecast** for modeled temperature, humidity and wind in East Bengaluru. Switch the hourly chart between temperature, precipitation and rain chance, or open the matching 24-row table. A dry outlook opens on temperature. Rain chance uses a line with a point for every hour. Precipitation uses bars for wet hours and baseline dots for dry hours. Expand **View hourly values** for exact amounts and times in IST. **Refresh forecast** checks the provider immediately. Once enabled, Monitor also checks every 15 minutes while visible. The official SACHET and IMD links provide warning information. The free weather endpoint is for this non-commercial educational demo.

Choose **Try demo reports**, then review the Marathahalli Underpass reopening. Enter a review note and choose **Mark locally reviewed** to see the impact preview. At the default scenario and 15-minute care target, applying it brings 6,300 modeled residents back within reach of care. Travel, Relief, and Brief immediately use the changed scenario; the brief must be reviewed again. Reports older than six hours cannot be applied without a new observation.

Reports and review notes stay on this device. Export reports for handoff; imports always require a new local review. The exercise itself starts from its preset after reload. Save its inputs from **Brief** to resume the same scenario. Local review is not authenticated verification, and dismissal does not reverse an applied change.

**Explore** adds a separate interactive city map. Select a neighborhood, choose **Load detailed map · online**, and switch to **3D** to see mapped building heights. Use **2D**, **Fit whole pilot area**, fullscreen, and the standard-map fallback as needed. **Compare travel from here** carries the selected community into Travel. The bundled map and all exercise calculations remain available offline. Building geometry provides context; it does not represent flood depths or verified road conditions.

## Browser checks

After `npm run build`, run `npm run test:browser`. On Windows the test configuration uses installed Google Chrome. On other platforms first run `npx playwright install chromium`. CI installs Chromium and runs the same tests before publishing. The suite checks report review and shared-scenario changes, weather/cache/failure handling, map controls, Travel action spacing and page widths from 320 to 1,440 pixels, imported text, and the standalone HTML with external requests blocked.

## Reviewer walkthrough

Follow the [four-minute walkthrough](DEMO.md#core-four-minute-walkthrough) to compare a road trip, select a relief site, review a brief and test a road reopening. The [capacity example](DEMO.md#response-capacity) checks how many requests two teams can serve with 175 kits. A dispatch simulation requires a reviewed brief and an assigned outreach team.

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
