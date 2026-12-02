# Monsoon Access Lab

Monsoon Access Lab is a tabletop planning tool for disruptions to roads and essential services. Changing a road closure recalculates road, bus and metro trips, congestion estimates, access to primary care, and relief-site options.

## Run the exercise

Download and open the standalone `monsoon-access-lab.html` from a GitHub Release or from a local build's `releases` directory. It runs entirely in the browser with no network calls.

For development, install Node.js 22 or newer and run:

~~~sh
npm test
npm run dev
~~~

Open the local URL printed by the server. Run `npm run build` to produce the static site in `dist` and the offline HTML file in `releases`.

## Demonstration

1. Start in **Monsoon disruption** and compare the Marathahalli to ITPL road, bus and metro options. Select a trip to see its modeled path.
2. Switch to **Traffic** and move the transit uptake slider. Compare heavily loaded links before and after the modeled shift.
3. Open **Access to care**. Compare normal and disrupted travel times. With the initial 15-minute target, 6,300 modeled residents move outside the target.
4. Compare the recommended relief plan and its next-best alternative. Switch to one team to see how the limited deployment affects coverage.
5. Select a plan and who should review the brief. Mark it reviewed, simulate dispatch if a site is reachable, and download the brief. Editing the scenario, plan or review team returns the brief to draft.

## Model and data

The included scenario is a schematic exercise inspired by East Bengaluru. The places orient the exercise. The topology, closure sets, travel times, road capacities, population, transit services, clinics, and candidate relief sites are illustrative.

The road model assigns a fixed set of trip volumes to shortest-time paths and recomputes link travel times over 12 rounds. A link is marked heavily loaded at 85% of its assumed capacity. Bus ride times include road delays and a one-minute stop allowance per segment. Metro rail times are fixed, and closures can still affect station access walks. Each transit option boards one service and adds half its modeled headway.

The relief planner enumerates every combination within the one- or two-site limit. It includes each site only in scenarios where the depot can reach it. It ranks plans by worst-case population coverage, average coverage, fewer teams, and then shorter maximum dispatch time. Each community's population is counted once. A site's hours and service capacity are outside this geographic model.

Review and dispatch actions are local exercise states. The brief is an export for a human coordinator and always carries the exercise label.

- [Build plan](PLAN.md)
- [Data sources and current validation](SOURCES.md)
- [Codex Evidence Pack](EVIDENCE.md)
