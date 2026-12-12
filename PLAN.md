# Monsoon Access Lab build plan

## Expansion after the accepted baseline

The first plan reached v0.7.1 acceptance. On 4 December 2026 the owner authorized research and expansion. [Product research and delivery sequence](RESEARCH.md) now governs the next iterations while retaining the original acceptance criteria below.

| Target | Iteration | Exit criteria | Status |
| --- | --- | --- | --- |
| 4–7 December | v0.8 information to decision | Optional timestamped forecast, locally reviewed reports with impact preview, shared-scenario application, optional 3D explorer, responsive layout, failure handling, tested build and public deployment | Complete, 7 December 2026 |
| 7–10 December | v0.9 shared coordination | Optional self-hosted backend with roles, validated writes, concurrency and audit tests; free standalone path preserved | Complete; v0.9.1 live app and runnable server verified, 8 December 2026 |
| 9 December | v0.9.2 coordination follow-up | Public handoff walkthrough and duplicate prevention for retries of an unchanged report draft | Implemented |
| 11–13 December | Geographic depth | Larger licensed street sample and mode-specific constraints, explicit coverage, reproducible routing checks | Complete, v0.10.0 verified 10 December 2026 |
| 14–16 December | Response capacity | Resource and facility constraints with clear explanations and verified examples | Complete, v0.11.0 verified 10 December 2026 |
| 17–19 December | Acceptance and demonstration | User walkthrough, mobile/keyboard/performance review, security checks, release and updated evidence | Complete, v0.12.1 verified 12 December 2026 |
| 20–28 December | Buffer and submission | Resolve findings and verify all submission links before the planned 29 December deadline | Submission package prepared and links checked. The entrant sends the form. |

Dates are targets, not completion claims. Research-dependent features may be narrowed to preserve a reliable deliverable.

## Understand

When monsoon road closures disrupt a city, incident coordinators need to know which trips still work, which communities lose access to essential services, and where a limited relief team could help. The same closures can shift congestion onto alternate roads and break bus services while leaving reachable metro connections intact.

The first release is a tabletop planning tool for coordinators and community organizations. It brings road closures, traffic assumptions, transit options, access to care, and relief staging into one exercise. The first demonstration uses an East Bengaluru-inspired fixture with explicitly modeled inputs. A parallel workstream validates and bundles licensed, dated public geography for an East Bengaluru case study.

Workshop attendance was 29 November 2026. The one-calendar-month submission date is 29 December 2026. Build kickoff was 2 December, putting the 18-day target on 19 December and the build buffer through 21 December. Plan to finish the submission handoff before the deadline.

## Plan

| Days | Stage | Deliverable and exit check |
| --- | --- | --- |
| 1–3 | Understand, Plan | Define a reproducible walkthrough, document source terms and assumptions, and verify a hand-calculated example for each engine. Verify files and redistribution terms before labeling data sourced. |
| 4–7 | Build | Model closures, road routes and congestion, and closure-aware bus and metro options. Verify closure filtering, headways, connections, and unreachable cases. |
| 8–10 | Build | Add access comparisons, a relief-site shortlist under a resource limit, and a reviewable alert and dispatch brief from the same scenario state. |
| 11–13 | Test, Review | Test rerouting, unavailable transit, double-count prevention, unreachable relief sites, and invalid inputs. Review source wording and mobile and keyboard workflows. |
| 14–16 | Document, Ship | Publish setup instructions, provenance, a quick-start demo, and a public repository with tested commits, a runnable release, and a public Evidence Pack link. |
| 17–18 | Automate | Run deterministic checks and release packaging in GitHub Actions. Verify the published URL and release artifact from a clean session. |
| 19–20 | Buffer | Fix acceptance failures and complete the submission handoff. |

## User workflow and acceptance criteria

1. Pick a scenario, then change closures. The network, trip options, coverage estimates, relief results, and drafts use the same inputs.
2. Select an origin and destination. Compare modeled road, walking, bus and metro trips including access walks and waits. Show unavailable modes. Exclude closed roads from every relevant calculation.
3. Compare typical and scenario access to care sites. Show estimated residents outside a configurable travel-time target. Count each group once even when several facilities cover it.
4. Compare relief candidates under a one- or two-site limit. A candidate must be reachable from the staging depot in the modeled incident. Report average and worst-case continuity across scenarios and show communities covered.
5. Preview an alert and a dispatch brief with closures, impact, candidate sites and review state. Review the draft locally and export it for use in authorized channels. Each export carries the exercise status and assumptions.

## Technical decisions

- Use React and Vite for a component-based browser app. Preserve the independently tested JavaScript model and deploy hashed assets to GitHub Pages. Bundle data and scripts into a separate, double-clickable offline HTML release.
- Keep routing, traffic, access and candidate comparison independent from the UI. Use weighted shortest paths over a small graph. Model road delays from illustrative demand and capacity. Transit trips combine access walks, modeled waits, and onboard travel.
- Treat closures as exercise inputs. Real geography, facility locations, and population estimates have independent source dates. Clinic hours and capacity, transit status, and traffic require separate verification before real operations.
- Transit begins with an illustrative service set. Public timetable data enters the bundle after checking provenance, reuse terms and coverage.
- Implement review and dispatch as local exercise actions with exportable briefs. Connecting live delivery requires a confirmed organization, verified data, and permission to use its channels.
- Keep an evidence log from the first tested slice. Link concrete decisions, observed model settings and effort, tests, and GitHub commits. Run applicable checks before every feature commit.

## Interface and data iterations

| Iteration | Deliverable | Verify before commit |
| --- | --- | --- |
| React workspace | Explain local-file access, provide an offline launch option, and add Overview, Travel, Relief, and Brief pages. Keep one shared scenario across pages. Apply FEMA RAPT's clearly labeled layers and Conveyal's explicit scenario comparisons to our own interface. | Build both entry points. Check navigation and reload, closure and transit changes, relief comparison, and brief review and export. |
| Sourced map and response | Add versioned East Bengaluru road geography and mapped facilities, with panning, zooming, meaningful tooltips and overlays. Check whether population files can be sourced and parsed. Expand the exercise to include a care-site outage so road, access, relief and briefs can represent compound disruptions. | Review data license, dates, bounds, and completeness. Test clinic outages, updates to relief, and how the UI distinguishes observed geography from modeled inputs. Verify hosted and offline artifacts. |
| Map usability and travel audit | Fill the map viewport, add an accessible expanded view, and label actual differences in modeled care times. Provide access to Google Maps without introducing a required billing account or API key. | Check wide and narrow viewports, map state and focus on close, unchanged and sub-minute times, and the no-connection offline case. |
| Sourced routing pilot | Use a dated OpenStreetMap street extract for a small, directed road-routing exercise. Compare open versus closed connections using mapped street geometry and transparent assumed speeds. | Check topology, one-way streets, detours, disconnected trips and source boundaries. Keep drive times separate from both live navigation and the wider illustrative relief exercise. |
| Scheduled transit pilot | Verify the source and terms for static BMTC and Namma Metro timetable extracts. Use one shared origin and destination, a selectable service date and time, and a simulated bus boarding suspension to compare scheduled options. | Check service calendars, late and unavailable departures, both walks, and a separately labeled simulation. Keep the extract reproducible and bundle it for offline use. |
| Map and walking | Fit the exercise points in inline and expanded maps, label the markers, and compare one street route at a time. Add walking to the main Travel comparison and let users change the street pilot endpoints. | Check names and controls at narrow and wide widths, route switching, matching endpoints, and walking around closed or disconnected links. |
| Relief coverage by community | Compare where each plan restores access, where a gap remains, and which sites the depot can reach in both tested scenarios. Include the active scenario's community results in the brief. | Verify sums against the same scenario, confirm the map shows the inspected scenario, and check the one-team, two-team, and unreachable-site cases. |
| Exercise handoff | Provide a concise alert and a dispatch brief for local review, and save the inputs for sharing and replaying an exercise offline. | Regenerate both previews from the same saved inputs. Validate files before replacing the active exercise and require a fresh review after loading. |
| What-if comparison | Compare one recovery or additional disruption against the current exercise and explain whether care reach, disconnected road trips or congestion change. | Cross-check coverage totals against the communities that cross the target. Verify applying a change reproduces the preview in the main exercise, with a fresh review. |
| Trip explanations | Compare normal and active travel times, identify closed links on the normal route, and show the selected route's segments or walk, wait and ride components. | Check that leg times add up, unavailable routes remain explicit, and selecting another mode changes the explanation and map together. |
| Release acceptance | Run the exercise from scenario to review in a clean hosted session. Verify that the standalone release runs with network resources blocked, and document an expected-results walkthrough. | Check browser focus, 320-pixel navigation, outcome consistency, local scenario replay, and release integrity. |
| Submission handoff | Publish the verified Codex settings and a single page with the contest links. | Check that the public repository, Evidence Pack, live app, and pinned runnable release are accessible. |

FEMA RAPT uses a map with explicit layers, Conveyal gives scenario comparisons a clear baseline, and GOV.UK's task journeys keep actions discoverable. This interface borrows those interaction principles. Use tabs with direct links and one active scenario, then show the smallest explanation needed for each decision. Leaflet supports panning and zooming with bundled vector features on browsers without WebGL.

- [FEMA RAPT](https://coast.noaa.gov/digitalcoast/tools/fema-hazards.html)
- [Conveyal scenario analysis](https://docs.conveyal.com/analysis)
- [GOV.UK navigation research](https://design-system.service.gov.uk/patterns/step-by-step-navigation/)
- [Leaflet documentation](https://leafletjs.com/reference.html)

## Risks and recovery

| Risk | Recovery |
| --- | --- |
| A feed is unavailable, too large, or unsuitable for reuse | Check inputs separately, derive a small licensed sample, and label any modeled substitutes. Keep the exercise runnable while sources are checked. |
| Routing scope delays delivery | Ship one corridor and fixed scenarios first. Verify the full workflow before adding more routes or districts. |
| Layers disagree or imply false precision | Display dates, scope, and assumptions around results. Check scenarios against hand-calculated examples. |
| GitHub or paid services become a dependency | Provide a standalone release from the same source. Verify public repository and Pages links after owner access is established. |
