# Product expansion research

Research checked 4 December 2026. The v0.7.1 exercise is the tested baseline. This expansion keeps the public demo and offline release usable without accounts, billing, or paid APIs.

## Product direction

Help a neighborhood coordinator answer three questions: what information needs checking, what would a disruption change, and which response preserves access to essential services? Connect evidence to the existing route, care-access, relief, and reviewed-brief calculations. Validate usefulness with a coordinator or community volunteer before claiming operational readiness.

## Comparable products and decisions

| Source | Observed capability or constraint | Decision for this project |
| --- | --- | --- |
| [Google Flood Hub research](https://www.research.google/blog/protecting-cities-with-ai-driven-flash-flood-forecasting/) | Google announced urban flash-flood forecasts in March 2026. Flood forecasting is already a substantial specialist field. | Focus on local access and response planning. Do not claim original flood prediction, or infer a road closure from forecast rainfall. |
| [NDMA SACHET](https://sachet.ndma.gov.in/) | India's official portal distributes geographically targeted disaster alerts using CAP. | Put official warnings within reach. Start with a direct link; integrate a feed only after checking its terms, schema, availability, and expiry handling. |
| [Ushahidi](https://www.ushahidi.com/) | Collects, manages, maps, and analyzes community-generated information, including disaster-response use cases. | Add structured reports with explicit local review, timestamps, an impact preview, and a separate apply action. A review click is not independent verification. |
| [Conveyal](https://docs.conveyal.com/analysis) | Accessibility analysis uses an explicit project and scenario. | Preserve one scenario and before/after results across the product. Keep the baseline visible when reviewing a proposed change. |
| [Google Maps JavaScript billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing) | Billing and an API key are required for interactive API integration. | Retain Google reference links. Do not introduce a billing requirement into the contest release. |
| [MapLibre building example](https://maplibre.org/maplibre-gl-js/docs/examples/display-buildings-in-3d/) and [OpenFreeMap](https://openfreemap.org/) | Open map rendering supports tilted views and extruded building footprints. OpenFreeMap offers a public instance without keys or payment. | Add an optional city explorer with 2D/3D controls and exercise overlays. Retain the bundled map for offline use or WebGL failure. Missing building geometry is not a low-risk area. |
| [Open-Meteo terms](https://open-meteo.com/en/terms) and [API docs](https://open-meteo.com/en/docs) | The free endpoint is for non-commercial use, with published limits and CC BY 4.0 attribution. Hourly precipitation and probability are forecast variables. | Optional, user-requested forecast context for this educational demo. Validate units and dates, cache for 15 minutes, show freshness, and handle failure explicitly. Commercial deployment requires a new source decision. |
| [W3C motion guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) | Motion can impede users with vestibular conditions. | Respect reduced-motion preferences, avoid automatic camera tours, and provide a flat map. |
| [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | Validate syntax and meaning at trust boundaries. | Limit imported file size, allowlist asset IDs and statuses, validate timestamps and numeric ranges, and render report text as text. |

These comparisons are based on public documentation, not hands-on benchmarking or user interviews. The opportunity above is a product hypothesis, not proof of market demand or guaranteed contest placement.

## Delivery sequence

### Shared coordination decision, 8 December 2026

Use Node's built-in SQLite instead of a mandatory hosted database. The [Node 24.16 SQLite API](https://nodejs.org/download/release/v24.16.0/docs/api/sqlite.html) provides transactions and consistent backups without a native npm dependency. Synchronous database operations are bounded for a small team (500 reports, 50 accounts); this design is not intended for citywide ingestion. Keep the frontend and API on one origin; public Pages continues to offer the standalone experience.

Following [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), use HttpOnly same-site cookies with expiry and revocation, rather than storing authentication tokens in browser storage. [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) informs exact-origin validation plus a session token on writes. The chosen scrypt parameters are one of the equivalent settings in [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). These are design references, not a security certification.

The acceptance path is three distinct accounts: report, independent review, coordinator preview/application, then explicit scenario loading and brief invalidation. Include competing writes, failed connections, revoked accounts, persistence, recovery, and a runnable server artifact. A second person reviews the source; no report becomes verified merely because it was entered by a logged-in user.

1. **Information to decision, v0.8:** Monitor page, forecast context, local report register, impact preview, reviewed application, city explorer, and responsive navigation. Check invalid input, stale information, cache failures, report lifecycle, unchanged core outputs, online/offline fallback, and mobile layouts.
2. **Shared coordination:** Optional self-hosted Node/SQLite service behind a repository interface. Add authenticated roles, server-side validation, optimistic concurrency, rate limits, audit records, backup/restore, and tests before sharing records between users. Keep the static demo and standalone release. A local browser register is not a multi-user backend or secure audit trail.
3. **Geographic depth:** Expand the sourced street graph and mode restrictions, align transit access with street paths, show data coverage boundaries, and add a dated facility status workflow. Proceed only with reproducible, licensed inputs and topology tests.
4. **Response capacity:** Compare resource types, team availability, care-site capacity, and supply constraints. Explain infeasible plans and validate against hand-calculated cases. Do not promise actual dispatch or clinical availability.
5. **Usability and acceptance:** Task walkthrough with at least one intended user, keyboard/mobile checks, performance budget, dependency audit, reproducible offline release, video demo, and updated contest evidence.

## Architecture and trust

Retain React/Vite and the independently tested routing model. Keep weather, reports, and map feature preparation in separate modules. Optional remote services must fail without breaking the planning workflow. Monitor reports remain on the device unless exported; Team observations are deliberately submitted to the authenticated server. Apply a report only after review and a fresh impact preview; preserve other closures and invalidate reviewed briefs after changes. No GPS, personal contacts, tracking, API secrets, or automated messaging is needed for these iterations.

Use a separate explorer for richer geography, leaving task maps focused on decisions. 3D building heights describe mapped structures, not simulated flood depths. Clearly distinguish forecast context, static geography, user-entered reports, and synthetic exercise results.

## Schedule and success measures

The workshop was 29 November 2026, with a planned 29 December submission deadline. Research started on 4 December, build day 3 from the 2 December kickoff. The original milestones describe effort, not elapsed days. Target expanded-feature completion by 16 December, acceptance and demo by 19 December, and retain the remaining time for fixes and submission.

Success means a new user can find a task, review a report, see its care-access effect, apply it, and export a fresh brief in one short walkthrough. Judge engineering claims by tests and evidence. Defer features that need paid infrastructure, unverified feeds, large model downloads, or unsupported safety claims. A generative chatbot is not needed to explain calculations already available deterministically.
