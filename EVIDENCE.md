# Codex Evidence Pack

## Reviewer guide

| Judging criterion | Points in workshop brief | Evidence to inspect |
| --- | ---: | --- |
| Lifecycle coverage and depth | 30 | The [eight-stage record](#selection-and-first-implementation) traces the initial problem through delivery. [Acceptance](ACCEPTANCE.md) records the later user walkthrough, fixes and release checks. |
| Codex capability use and fit | 25 | Codex worked with repository instructions, edited the shared planning model, ran browser checks, captured the demonstration and inspected Actions logs to resolve a Linux keyboard failure. [Instructions](AGENTS.md) · [Acceptance iteration](#acceptance-and-demonstration-december-2026) |
| Model and reasoning-effort discipline | 20 | The [model and effort record](#model-and-reasoning-evidence) ties verified settings for 13 early turns to specific tasks and checks. Later entries document the work observed in those iterations. |
| Working result and engineering craft | 15 | Run the [guided exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo), inspect the [tests](test) or replay the [offline release](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/latest). |
| Problem worth solving and originality | 10 | One flooded corridor can disrupt both travel and access to care. The same road closures drive the trip comparison, site selection and shift-capacity estimate. [Problem and research](RESEARCH.md) · [Worked example](DEMO.md#response-capacity) |

## Forecast charts and responsive Travel controls, 13 December 2026

The submitted screenshots showed labels and grid lines where the rain data should appear. The chart received 24 valid zeros but gave each corresponding bar zero height. Monitor now draws a point at zero for dry hours, a bar for positive precipitation and a connected probability series. The hourly table, chart tooltips and summary use the same forecast window. A separate regression covers 0.04 mm and a sequence with both 1% and 100% rain chance. Travel now groups its two related links in a labelled navigation region with aligned controls and space between targets. [Weather regressions](e2e/expansion.spec.js) · [Cross-page layout checks](e2e/layout.spec.js)

The [v0.12.3 release checks](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/49103607127) and [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/49103607446) passed. On the public Monitor, all 24 table rows matched the returned Open-Meteo temperature, precipitation and probability values. Each rain chart displayed 24 marks whose tooltips matched the same rows. The forecast for 17:00 IST on 13 December showed 25.7 °C, 0 mm and 0%. Travel controls were checked again on the public site at 390 and 1,440 pixels. All three downloaded assets matched their published SHA-256 digests. The standalone HTML and video also matched the local files byte for byte. The 33 team archive files matched the tested package after normalizing Windows and Linux line endings in Markdown and JavaScript source.

## Weather Monitor follow-up, 13 December 2026

The provider returned zero precipitation and zero rain probability across the inspected 24 hours in East Bengaluru. The previous chart drew a visible bar even for zero and blocked manual refresh for 15 minutes. The updated Monitor retrieves current model conditions and hourly temperature alongside rainfall. It distinguishes fetch time from forecast valid time, draws zero-height precipitation bars, and offers a temperature curve on dry days. Browser checks exercise a dry response, a wet refresh, cached data, service failure, and automatic refresh after upgrading an existing user's cache. [Weather model](src/weather.mjs) · [Browser checks](e2e/expansion.spec.js)

[Release v0.12.2](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.12.2) passed 71 Node tests, 23 browser tests and two data checks locally and in [GitHub CI](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/49072571967). On the [public deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/49072571920), a browser loaded the provider and refreshed again. All 24 hourly rows and rainfall bar heights matched the returned data. For the model time of 11:00 IST on 13 December, current temperature was 25.6 °C, humidity 48% and wind 7.4 km/h. The next 24 forecast temperatures ranged from 18.1 to 29.1 °C with zero precipitation. [Verified release downloads](SUBMISSION.md#submission-links)

## Acceptance and demonstration, December 2026

**Understand and review.** During a task to check two teams with 175 kits, the project owner reached the geographic plan and its draft brief. That view showed 52,700 residents within reach and did not answer the supply question. The owner did not identify a professional responder role or confirm the final request count. This was a first-time user walkthrough, with no independent field validation.

**Build.** Added a guided exercise that calls the existing care, travel, supply and recovery models. Changes stay inside the tour. A geographic plan and its exported brief now identify the missing capacity check. The Brief page can open Relief directly in capacity mode. Transit maps label the selected ride and connecting walks. Fixed heading focus on lazy-loaded routes and released the sticky navigation at narrower widths or short viewport heights.

**Demonstrate.** [Interactive exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo), [48-second captioned video](https://darshankumargp.github.io/monsoon-access-lab/walkthrough.mp4) and [text transcript](DEMO.md#video-transcript). Codex used Playwright to capture eight states of the production app and FFmpeg to encode them. The recorder and [browser acceptance tests](e2e/acceptance.spec.js) are in the repository. Video tools are build-time only.

**Cross-platform review.** The first tagged candidate passed locally, but the Linux browser check failed when opening the map by keyboard immediately after leaving the tour. Both pages contained the same expand button. Moved the heading focus to the route layout effect and updated the test to wait for the destination heading and Tab through the actual controls. The failed candidate was not deployed.

**Automate.** [Build budgets](scripts/check-budgets.mjs) run on every production build. Browser checks cover keyboard focus after navigation, map dismissal, 320-pixel offline use, preserving a reviewed brief through a tour, recovery, actual downloads and loading the video only on request. See the [acceptance record](ACCEPTANCE.md) for scope and remaining limitations.

**Ship and verify, 12 December 2026.** [Commit 7229520](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/722952014204a2ad4fb65d570f7a3e7cd92e9050) passed 70 Node tests, 22 browser tests and two data checks locally and in [Linux CI](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48960572622). The [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48960572610) and [tagged release](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48960572741) succeeded. The public script matched the tested build and the tour showed 445 of 527 requests with 175 kits. Verified 48-second video playback and seeking on Pages, compared the video download with the local file, and signed in to a fresh extracted server. The offline HTML matched the SHA-256 from both local builds. [Release and checksums](SUBMISSION.md#submission-links)

## Response capacity, 10 December 2026

- **Understand and plan.** A community can be within the travel target while all reachable slots are taken. The [planned iteration](PLAN.md) connects travel time to demand, clinic outages, team availability and a pooled supply of outreach kits. [Assumptions](SOURCES.md#response-capacity-assumptions)
- **Build.** Codex used the existing road graph, React planning pages and offline packaging. A [maximum-flow allocator](src/capacity.mjs) evaluates each candidate in both scenarios and checks the value of 25 more kits. Brief and saved scenarios use the same model. Reopening a file recalculates results and requires fresh review.
- **Test and review.** [Hand-calculated cases](test/capacity.test.mjs) cover competition for clinic slots, shared supplies and inaccessible communities. An independent local enumeration of 960 small instances matched the maximum served count in every case. It varied all subsets of one clinic and two mobile sites for two communities with two requests each, clinic slots from zero to two, and shared kits from zero to four. The mobile sites held one and two slots respectively.
- **Browser review.** The first [browser check](e2e/capacity.spec.js) assumed one team on startup. The existing exercise starts with two. Updated the test and [walkthrough](DEMO.md#response-capacity) to exercise both counts explicitly. Checked review invalidation, dispatch gating, capacity file round trips and 320-pixel standalone use with external requests blocked.

**Release verification.** All 70 Node tests, 18 browser tests and two Python data checks passed locally. [Commit 02edb15](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/02edb15a2d904ec2051dfca15e16b7a641ec880d) passed the [main checks](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48494345441), [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48494345457) and [release workflow](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48494345686). The public page loaded the tested script. The capacity view fit a 320-pixel viewport and reported 420 served with 150 kits, then 445 in the brief with 175 kits. Both [v0.11.0 downloads](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.11.0) were checked. The HTML matched the tested file byte for byte. Packaged sources matched, and the extracted server passed sign-in and workspace checks. [Checksums](SUBMISSION.md)

## Geographic depth, 9 December 2026

- Retrieved two OpenStreetMap API extracts, kept minimized snapshots and documented their bounds, date, license and transformation. Added reproducible checks for graph generation and mode permission precedence. [Source record](SOURCES.md#multimodal-street-coverage-9-december-2026)
- Added independent walking, cycling and driving graphs, evaluated multiple transit access destinations by walking time, and exposed dated facility observations. Each selectable closure removes every eligible segment of that way. Baseline and disruption use the same endpoint snapping policy. [Routing model](src/area-routing.mjs)
- Verified all 61 Node tests and both Python preparation tests. Browser coverage includes the 390-pixel offline view, the direct street page, mode and area switching, map expansion, facility history within a tab and the no-route case. [Geographic tests](test/geographic-depth.test.mjs) · [Browser tests](e2e/geography.spec.js)
- Codex used the existing routing model, the OpenStreetMap documentation, a local build, and GitHub's test and deployment workflows. Added CI checks to regenerate both extracts from the pinned data before publishing.

On 10 December, verified [commit 912b765](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/912b76580f27df1024680335add9de9a418b2f59) after all 16 browser tests passed. The [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48284514143) succeeded. The public build matched the tested script and loaded without page errors. Hoodi metro access showed 4.1 minutes from the clinic and became unreachable inside the extract after closing the nearby Whitefield Road segment. Downloaded both [v0.10.0 artifacts](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.10.0), confirmed a byte-identical offline HTML build, compared the packaged server sources, and initialized and authenticated a new workspace. [Checksums](SUBMISSION.md)

## Coordination follow-up, 9 December 2026

Added a public and offline walkthrough of the underpass report handoff using the existing report and care-access models. The optional shared server records a per-account submission reference in the same SQLite transaction as the report and audit event. A browser test delivered a report to the server, dropped its reply and retried the open draft. The team register and audit log each retained one submission for that draft. Additional checks covered server restart, cross-account use and changed content. All 57 Node tests and 14 browser tests passed locally before publication, including the offline walkthrough and packaged server sign-in. [Server tests](test/coordination.test.mjs) · [Browser acceptance](e2e/coordination.spec.js)

Verified the walkthrough on the public site, matched the downloaded HTML to the local build and signed in to the extracted server. [Deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48281528202) · [v0.9.2 downloads](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.9.2)

## v0.9 shared coordination, 8 December 2026

- **Understand and Plan:** Followed the authorized optional self-hosted service iteration. Checked Node 24.16 SQLite, OWASP sessions, CSRF and password-storage guidance. Chose a same-origin server and preserved the public static/offline path without a paid service. [Research](RESEARCH.md#shared-coordination-decision-8-december-2026) · [Operating guide](COORDINATION.md)
- **Build:** Added reporter/reviewer/coordinator/admin accounts, independent review, expiry enforcement, shared scenario publication/application, revision checks, attributed history, password/session lifecycle, account disable, bounded requests, and console backup/restore. Browser access goes through a repository module. Local Monitor records remain separate. [Server](server) · [Team page](src/Coordination.jsx) · [Repository client](src/coordination-client.mjs)
- **Test:** All **56 Node tests** and **14 browser tests** passed locally on 8 December. New checks cover three independent signed-in sessions, stale revisions, source text rendered inertly, server authorization, self-review rejection, stale reports, sessions/CSRF/origin/Host, size/rate limits, persistence and recovery. An injected audit failure proves scenario/report writes roll back together. Audit pagination retains older events. [Server tests](test/coordination.test.mjs) · [Browser tests](e2e/coordination.spec.js)
- **Review:** Browser acceptance caught a password-change navigation state left on Account; sign-in now starts in Reports and clears password fields. Inspected desktop and 320-pixel team layouts. A dropped request retains the user's draft and asks for refresh before retry. Existing routing, local reports, weather, maps and offline checks still pass. Runtime dependency audit found zero known vulnerabilities on this date.
- **Document and Automate:** Added role/setup/recovery documentation and security boundaries. Build produces a standalone HTML and a team-server archive from an explicit source allowlist. A browser test extracts the archive into a clean directory and signs in without npm install. CI and Pages retain their test gates, and release automation attaches both runnable artifacts.
- **Ship:** The shared-coordination feature was pushed as [4eb410c](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/4eb410c7e28716db8ce5b6d6c97083d7b08e4036). Its clean [CI run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48013164336) and [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48013164222) passed. Live acceptance exposed an older Monitor clock-snapshot issue: a newly generated report could briefly look future-dated until the 30-second refresh. The [v0.9.1 correction](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/4f551a9e0c2c171b62f47b5f6e93c3c406954c59) compares against current render time; browser acceptance now requires its review field within five seconds. All 56 Node and 14 browser tests passed again locally and in the [final CI run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48014155815). The [final Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48014156098) succeeded.
- **Published acceptance:** On 8 December the live app returned HTTP 200 with the tested asset, and Monitor's immediate reopening review, Explore's bundled map, Team's standalone explanation and 320-pixel layout passed without page errors. Downloaded both [v0.9.1 release artifacts](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.9.1). The 3,437,627-byte HTML exactly matched the tested SHA-256 `0d98cebbc46b44f7333ab44fd73322e0424c0531c8cc620a7175784887b1ebdf`. The 1,136,692-byte server archive has SHA-256 `6eaf19d8f1d2d652a4d7120b426233dbdf6701dc35e48dd6aba5d32d894961a2`; extracted source matched the tested source after line-ending normalization. Initialized and signed into the downloaded server, confirming a fresh authenticated workspace without npm installation. The public Pages site remains standalone; remote team hosting is an operator setup step.

No new model identifier or reasoning-effort setting is inferred for this iteration; earlier verified settings remain scoped to their recorded turns.

## v0.8 expansion, 4–7 December 2026

- **Understand and Plan:** Compared documented capabilities of Flood Hub, SACHET, Ushahidi, Conveyal, Google Maps, OpenFreeMap, and Open-Meteo. Recorded cost, data, trust, accessibility, and operational limits. The updated sequence prioritizes information-to-decision, then shared coordination, broader routing, and response capacity. [Research](RESEARCH.md) · [Plan](PLAN.md)
- **Build:** Added a dedicated Monitor page, optional forecast retrieval with validation and caching, a persistent local report register, explicit review, an impact preview, and application to the existing shared scenario. Added a lazy-loaded MapLibre city explorer with 2D/3D controls, optional mapped buildings, neighborhood selection, fullscreen, and standard-map fallback. [Monitor](src/Monitor.jsx) · [Report model](src/reports.mjs) · [Explorer](src/CityExplorer.jsx)
- **Test and Review:** All 49 deterministic tests and nine production-browser tests passed on 7 December. Browser checks cover the report-to-brief flow, entry/export, expired reports, unavailable storage, forecast loading/cache/failure, camera transitions, 320-pixel layouts, unsafe imported text, unavailable WebGL, and the standalone file with external requests blocked. Review found and fixed water-ring conversion, a transient stale-forecast label, and interrupted neighborhood camera transitions. [Unit tests](test) · [Browser acceptance tests](e2e/expansion.spec.js)
- **Real-service checks:** On 7 December, fetched a current Open-Meteo forecast and loaded OpenFreeMap style and vector tiles successfully. Inspected desktop and 390-pixel screenshots of actual building extrusions. No page errors or content-policy violations were observed during that check. Live availability is not a service guarantee.
- **Document and Automate:** Updated the walkthrough, provenance, privacy boundaries, and agent instructions. Added browser tests to both CI and the Pages publishing gate. Packaging now includes a generated content security policy, a self-contained map worker, and transitive runtime license notices. [Security](SECURITY.md) · [Walkthrough](DEMO.md) · [Workflows](.github/workflows)
- **Ship:** Pushed the tested expansion as [32cae38](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/32cae38a55772b9881b64b4a1cba9513ac53c5f8). Both the [clean CI run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/47805348230) and [Pages deployment](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/47805348330) passed on 7 December. Runtime dependency audit reported zero known vulnerabilities on that date.
- **Published acceptance:** The live page returned HTTP 200 with the same application asset as the tested local build. Monitor's demo reopening preview and Explore's bundled worker rendered without page errors. The [v0.8.0 release workflow](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/47805744598) passed. Downloaded its 3,410,527-byte standalone HTML and matched SHA-256 `96a8a192ffc259c300d22f25921445bab4b54b7bf0187d386c42ca0e491ef910` against the locally tested file. [Release](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.8.0)

The earlier model-setting evidence below remains scoped to the recorded December 2–3 turns. No additional model identifier or reasoning-effort setting is inferred for this expansion.

Monsoon Access Lab uses Codex across all eight stages of a tabletop planning tool for East Bengaluru. The evidence below links design decisions, source validation, code, tests, and public release records. [Live app](https://darshankumargp.github.io/monsoon-access-lab/) · [Reviewer walkthrough](DEMO.md) · [Submission links](SUBMISSION.md)

## Selection and first implementation

| Stage | Codex capability and evidence |
| --- | --- |
| Understand | Researched public flood and mobility sources, compared existing tools, and translated the owner's requested expansion into traffic, transit, and relief workflows. [Build plan](PLAN.md) · [Source checks](SOURCES.md) |
| Plan | Defined a single closed-road state, a browser-only architecture, acceptance criteria, and a recovery path for unavailable source data. [Acceptance criteria](PLAN.md#user-workflow-and-acceptance-criteria) |
| Build | Implemented a deterministic routing and relief model and local brief review and dispatch. Reused that model in the React workspace. [Model](site/model.mjs) · [UI](src/App.jsx) |
| Test | Added hand-calculated graph, closure, transit, traffic, and coverage tests. The first run exposed a demo configuration whose 25-minute target masked access loss. Checked other thresholds, changed the default to 15 minutes, and fixed the demo regression to exact expected counts. [Tests](test/model.test.mjs) |
| Review | Reviewed exercise labeling and verified closure edits, transit uptake, review invalidation, simulated dispatch, and brief download in the deployed browser app. A tied relief-plan result led to adding the maximum deployment time as a visible tie-breaker. [Assumptions](SOURCES.md) |
| Document | Wrote the demo script, model assumptions and setup instructions. [README](README.md) |
| Ship | Built the static site and standalone HTML. Published the first public version and verified its exercise workflow in a browser. [Live site](https://darshankumargp.github.io/monsoon-access-lab/) · [First tested commit](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/d689eb5018ff71c87bbb0b4cf44b74ba14692110) |
| Automate | Verified the first GitHub-hosted test and build and Pages deployment. [Check run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46870192524) · [Pages run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46870253470) |

## Release and deployment

The tagged test and release workflow published the standalone file for [v0.1.0](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.1.0). Its SHA-256 digest matched the local artifact. A subsequent Pages run could not see its newly uploaded artifact, even though GitHub listed it afterward. The workflow now hands the artifact from a completed packaging job to a separate deployment job. [Tagged workflow](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46870956227) · [Artifact lookup failure](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46870956304)

The split deployment succeeded. A browser refresh then combined the newer HTML with earlier cached scripts. The build now gives linked assets and module imports a shared content fingerprint so they refresh together. [Split deployment run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46871314475)

## Interface and geographic data iteration

- The user's screenshot showed a local HTML launch with an uninitialized module script. The React upgrade leaves a launch page at that path and builds a self-contained offline artifact.
- Compared FEMA RAPT's layer presentation, Conveyal's scenario baseline, and GOV.UK's task journey patterns. Applied them to four routes carrying one shared scenario. [Interface plan](PLAN.md#interface-and-data-iterations)
- Tested the React navigation, closure and transit changes, one-team relief planning, dispatch simulation, and review invalidation in the browser before committing the first iteration. [React workspace commit](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/4209303) · [GitHub Actions](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/46877600841)
- Acquired a bounded OpenFreeMap snapshot and a WorldPop raster, produced separate licensed layers, and added a care-site outage test across coverage, deployment, and the brief. [Data provenance](SOURCES.md) · [Preparation script](scripts/prepare_layers.py)

## Map and care comparison iteration

- Audited the reported matching values against the routing model. The default Bellandur estimate rises from 19.093 to 19.268 minutes while the old whole-minute display showed 20 for both. Tested improved precision, unchanged routes, and lost access. [Regression checks](test/exercise.test.mjs)
- Reframed the map to cover the container and tested layer and camera continuity, immediate close after zoom, Escape, and focus return in the browser. Verified the optional Google embed showed Google map data. [Viewport checks](test/map-viewport.test.mjs)

## Mapped street routing iteration

- Used a dated OpenStreetMap XML extract for actual street connectivity and direction of travel. Reused the tested shortest-path implementation with edge lengths and documented assumed speeds. [Source and assumptions](SOURCES.md#marathahalli-street-routing-pilot)
- Verified a simulated Varthur Road closure removes the selected way from the detour and changes the sample from 4.9 to 9.8 modeled minutes. Tested no-closure equivalence, a disconnected route, and directional handling against a small graph. [Routing checks](test/street-routing.test.mjs)
- The first Travel browser run revealed that the shared map legend assumed all maps used the care model. Corrected the legend and retested all three route outcomes, the close button and Escape, and the popup at a 390-pixel viewport.

## Scheduled transit iteration

- Verified two versioned GTFS sources and their ODbL notices before creating a small offline extract. Limited the comparison to a single station-to-station corridor with checked stop pairs, selected direct bus services, and the Purple Line. [Source checks and reproduction](SOURCES.md#scheduled-transit-pilot)
- Kept the boarding suspension local to this pilot because the timetable alone gives no verified way to infer bus detours from the exercise's modeled road links. The arrival calculation accounts for service days, exceptions, boarding feasibility and station access. [Model](src/timetable.mjs) · [Tests](test/timetable.test.mjs)
- The first browser pass showed that edits to date and time controls could leave the result stale. Switched to handling the native input event and verified keyboard suspension, changed service dates, a late departure with no results, invalid input, narrow-screen layout and the link back to Travel before committing.

## Map and walking iteration

- Traced the clipped markers to the old cover-based minimum zoom. Shared map views now fit their points with padding, allow zooming out, and position community labels around each other. [Map labels](src/map-labels.mjs)
- Reused shortest-path routing with pedestrian weights and the active closures. Retained the existing road estimate for motor vehicle trips. Tested the Marathahalli to Kadubeesanahalli walk and its detour with the direct link closed. [Walking tests](test/exercise.test.mjs)
- Compared normal and disrupted street routes separately, with editable endpoints inside the sourced pilot. Checked map names, expansion, zoom, active route, and endpoint changes in the browser. [Street routing tests](test/street-routing.test.mjs)

## Relief coverage iteration

- Closed the plan's community reporting gap by carrying each community's before and after estimates through the existing relief solver. The map, comparison table and brief now derive outcomes from those same estimates. [Relief model](site/model.mjs) · [Browser workspace](src/pages.jsx)
- Rechecked the hand-calculated disconnected-site fixture and matched the population of newly covered communities to the scenario total and brief. Also checked both team limits and switching the inspected scenario in the browser. [Model checks](test/model.test.mjs) · [Brief checks](test/exercise.test.mjs)

## Exercise handoff iteration

- Added an exercise alert beside the dispatch brief. Both derive their closures, trip and care impact from the shared scenario. The dispatch brief also carries the selected outreach plan. [Alert and brief generation](src/exercise.mjs)
- Built a versioned offline scenario file that stores the inputs and identifies the chosen relief plan by its sites. The reader validates inputs before the app changes state. Verified identical generated documents after a round trip and rejection of incompatible files. [Scenario file](src/scenario-file.mjs) · [Tests](test/scenario-file.test.mjs)
- Checked keyboard preview switching, the review gate, loading an edited scenario, rejection with the previous scenario intact, local dispatch simulation, export controls and the 390-pixel layout in the browser.

## What-if comparison iteration

- Used [Conveyal's baseline comparison method](https://docs.conveyal.com/analysis/regional) as a reference and reused the existing traffic and care-access solver. Ranked one-change alternatives by care reach or disconnected modeled road trips, with threshold-crossing communities explaining the net change. [Comparison model](src/impact.mjs)
- Cross-checked the default Monsoon reopening, a care-site outage, ranking ties, and the no-recovery-options case. Verified the selected change reproduced the overview count, cleared a review, and fit a 390-pixel browser viewport. [Tests](test/impact.test.mjs)

## Trip explanation iteration

- Compared each mode against normal conditions using the same routing engine. Identified closed links on the normal itinerary and exposed the selected mode's leg times and the exercise's transit preference rule. [Trip explanation functions](src/trip-explanation.mjs)
- Verified road and walking detours, no-route outcomes, and a metro itinerary of 24 minutes walking, 3 waiting, and 5 riding. Checked the Travel comparison, mode switch and same-location handling on desktop and at a 390-pixel viewport. [Tests](test/trip-explanation.test.mjs)

## Release acceptance

- Ran a clean GitHub Pages walkthrough from Overview through Travel, Relief, and Brief. Checked keyboard map expansion and focus return, the one-team relief outcome, review gating, simulated dispatch, and whether applying the recovery action updated Overview and reset the brief. [Reviewer walkthrough](DEMO.md)
- Downloaded the tagged standalone HTML and verified the published SHA-256. Served the same bytes on loopback with external scripts, styles, fonts, frames, and connections blocked. Checked the map, trip breakdown, timetable, what-if comparison, relief, and a save-and-load round trip using the downloaded JSON.
- The 320-pixel browser check exposed overflow in the navigation and scenario file field. Corrected both and rechecked the four main pages at 320 and 390 pixels. Verified both text downloads and added a regression test for the IST date change in dispatch timestamps. [Timestamp test](test/exercise.test.mjs)

## Model and reasoning evidence

The saved Codex desktop settings record **`gpt-6.2-sol`** at **high reasoning effort** across the 13 recorded project turns from kickoff through v0.7.1 acceptance on 2–3 December 2026 IST. The record was checked using only the model and effort fields from the project session. The table ties that configuration to the public engineering evidence.

| Stage | Verified model and effort | Task and verification |
| --- | --- | --- |
| Understand | `gpt-6.2-sol` · high | Compared the problem with existing transport and resilience tools. Checked usable public sources and their limitations. [Plan](PLAN.md#understand) · [Sources](SOURCES.md) |
| Plan | `gpt-6.2-sol` · high | Defined one closure state, the offline architecture, and acceptance checks across trips, care, relief, and export. [Plan](PLAN.md#user-workflow-and-acceptance-criteria) |
| Build | `gpt-6.2-sol` · high | Implemented the first end-to-end exercise and later reused the same model for the what-if comparisons. [First build](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/d689eb5018ff71c87bbb0b4cf44b74ba14692110) · [What-if commit](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/059558a) |
| Test | `gpt-6.2-sol` · high | Verified closure-aware reroutes, coverage counts, calendar edges, and exact outputs after replay. The accepted release passed 37 tests. [Tests](test) · [Tagged checks](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/47052348730) |
| Review | `gpt-6.2-sol` · high | Found and fixed 320-pixel overflow. Rechecked keyboard interaction, the 320- and 390-pixel layouts, and offline scenario replay. [Acceptance commit](https://github.com/DarshanKumarGP/monsoon-access-lab/commit/74877f0) |
| Document | `gpt-6.2-sol` · high | Recorded source dates and assumptions and wrote a walkthrough with expected outcomes. [Sources](SOURCES.md) · [Walkthrough](DEMO.md) |
| Ship | `gpt-6.2-sol` · high | Verified the hosted exercise and the standalone file's SHA-256 against the tested artifact. [v0.7.1 release](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.7.1) · [Pages run](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/47052348144) |
| Automate | `gpt-6.2-sol` · high | Used GitHub Actions for reproducible tests, packaging, and deployment. [Checks workflow](.github/workflows/checks.yml) · [Pages workflow](.github/workflows/pages.yml) |

Changes to routing, coverage, and review required tracing the same scenario inputs across several pages and outputs. The project paired the recorded high-effort setting with deterministic model tests, browser walkthroughs, and artifact hashes to verify results.
