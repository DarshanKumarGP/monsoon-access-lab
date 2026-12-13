# Acceptance and demonstration

The verified acceptance release is [v0.12.1](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.12.1). The [guided exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo) takes a first-time visitor through four decisions. The [48-second video](https://darshankumargp.github.io/monsoon-access-lab/walkthrough.mp4) and [transcript](DEMO.md#video-transcript) cover the same example. Each runs without an account or paid API.

## What the walkthrough revealed

The project owner tried to find the number of requests two teams can serve with 175 kits. They reached the geographic plan and its brief. The 52,700 shown there counts residents within travel range. It cannot answer a question about supplies. The revised geographic brief explains this distinction and opens the capacity controls directly. With the default disruption, two teams and 175 kits, the capacity brief reports **445 of 527 requests served**.

This was feedback from one project walkthrough. Professional responder status, successful human retest and operational suitability have not been independently verified.

## Acceptance coverage

| Area | Check |
| --- | --- |
| Overview, travel and recovery | Reproduce 35,900 residents within reach, compare the 20.3 to 31.9 minute road trip with metro, test a bus boarding suspension and restore access for 6,300 modeled residents. |
| Relief and brief | Check reach versus supply, grant review, export an actual brief, restore a scenario and require fresh review after changes. Allocation tests include hand-calculated and disconnected cases. |
| Guided exercise | Navigate all chapters, change stock, reopen the road and restart. Return to the active brief and verify its independent inputs and review state. |
| Keyboard and narrow screens | Move through tour chapters using the keyboard, restore focus after dismissing the map with Escape, retain the map layer, and check headings after navigation to deferred pages. At 320 pixels check all tour chapters with reduced motion and external requests blocked. |
| Geographic data and optional services | Verify both street extracts, modeled travel permissions, transit access and disconnected cases. Exercise forecast success and failure with controlled data. Check the optional explorer and its offline fallback. |
| Coordination and privacy | Exercise independent review, permissions, stale updates, revocation, storage, backup and restore, server packaging, and local-only handoff. Existing tests also cover content security policy, untrusted text and imported state. |
| Distribution | Build twice and compare the standalone HTML. Check the public build, captioned video, offline download and clean extracted team server. Published verification is recorded in the [Evidence Pack](EVIDENCE.md). |

## Performance and security

The build rejects initial JavaScript and CSS above 320 KiB gzipped, a single JavaScript chunk above 560 KiB gzipped, or an offline HTML above 4 MiB. These budgets keep the main experience separate from the optional 3D explorer and video. The browser tests check that opening Overview does not request the video, street pilot, tour, timetable, Team or Explorer modules.

| Release candidate measurement | Result |
| --- | ---: |
| Initial JavaScript and CSS, gzip | 295,212 bytes |
| Largest JavaScript chunk, gzip | 543,900 bytes |
| Standalone HTML including offline data | 3,799,300 bytes |
| Captioned video, loaded only on request | 1,396,777 bytes |

In five fresh headless Chrome contexts at a 390 × 844 viewport on localhost, the first Overview map marker and populated care total appeared after 899, 1,299, 843, 874 and 962 milliseconds. The median was **899 ms**. This is a local lab measurement. It does not predict mobile-network latency or field performance.

On 12 December 2026, `npm audit` returned zero known vulnerabilities in the dependency tree. The application tests exercise specific security controls. No independent penetration test, screen-reader certification or real disaster-response drill was performed. See [security boundaries](SECURITY.md).

## Forecast and layout regression checks

The weather acceptance tests cover a fully dry day, wet hours, light precipitation, low and peak probability, cache reuse, failed refresh and recovery from the old forecast cache. They compare visible marks with hourly values and check that a failed first request leaves the chart empty. The responsive suite opens all eleven routes at widths of 320, 390, 768, 1,024 and 1,440 pixels and checks the Travel controls for spacing. [Forecast checks](e2e/expansion.spec.js) · [Layout checks](e2e/layout.spec.js)

On 13 December 2026, the v0.12.3 release candidate passed 71 Node tests, 29 browser tests and two data-preparation tests locally. Screenshots of the offline build at widths of 320, 768 and 1,440 pixels confirmed that both all-zero series painted a visible baseline. A separate check with a seven-hour-old cache and an unavailable provider retained 24 upcoming rows and displayed the stale-data warning. The locked dependency install reported zero known vulnerabilities. The tracked Markdown files passed local target and section-link checks.

## Reproduce the checks

Use the Node version in [README](README.md) and install the locked dependencies with `npm ci`. Run `python -B scripts/test_multimodal.py`, `npm test`, `npm run build` and `npm run test:browser`. Chrome is used on Windows. On Linux install the Playwright Chromium browser and its prerequisites as in the [CI workflow](.github/workflows/checks.yml). The size checks run inside the build. The registry audit requires a network connection. To compare offline builds, hash `releases/monsoon-access-lab.html` after each of two builds of the same revision.

The video is checked in so ordinary builds need no video encoder. To refresh it, build the project and run `node scripts/capture-demo.mjs` with FFmpeg on PATH or set `FFMPEG` to its executable. The recorder uses scenes from the local production build, adds captions and writes the MP4 to `public/`. Build again to include it in the website and team archive. The standalone HTML contains the interactive tour and works without the MP4.
