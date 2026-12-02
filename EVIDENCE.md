# Codex Evidence Pack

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

## Model and reasoning evidence

The initial research and implementation were performed in the Codex desktop session. Record the model and reasoning-effort label visible in the owner's session alongside any independently verified follow-up settings. This entry does not infer a model, invent an effort setting, or claim an unobserved model switch.

For each follow-up, record the stage, chosen model and effort, why the setting fit the task, affected commit or artifact, and the observed verification result.
