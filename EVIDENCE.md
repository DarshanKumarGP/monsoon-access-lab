# Codex Evidence Pack

## Selection and first implementation

| Stage | Codex capability and evidence |
| --- | --- |
| Understand | Researched public flood and mobility sources, compared existing tools, and translated the owner's requested expansion into traffic, transit, and relief workflows. [Build plan](PLAN.md) · [Source checks](SOURCES.md) |
| Plan | Defined a single closed-road state, a browser-only architecture, acceptance criteria, and a recovery path for unavailable source data. [Acceptance criteria](PLAN.md#user-workflow-and-acceptance-criteria) |
| Build | Implemented a deterministic routing and relief model, schematic network UI, and local brief review and dispatch. [Model](site/model.mjs) · [UI](site/app.mjs) |
| Test | Added hand-calculated graph, closure, transit, traffic, and coverage tests. The first run exposed a demo configuration whose 25-minute target masked access loss. Checked other thresholds, changed the default to 15 minutes, and fixed the demo regression to exact expected counts. [Tests](test/model.test.mjs) |
| Review | Reviewed provenance and exercise wording so synthetic assumptions remain visible, and checked that edits invalidate local review state in the application flow. [Assumptions](SOURCES.md) |
| Document | Wrote the demo script, model assumptions and setup instructions. [README](README.md) |
| Ship | Built the static site and a dependency-free standalone HTML artifact. Public release and Pages verification are tracked separately. [Build script](scripts/build.mjs) |
| Automate | Added workflow definitions for test, package and deployment. GitHub-hosted execution must be verified on the public repo. [Checks](.github/workflows/checks.yml) · [Pages](.github/workflows/pages.yml) |

## Model and reasoning evidence

The initial research and implementation were performed in the Codex desktop session. Record the model and reasoning-effort label visible in the owner's session alongside any independently verified follow-up settings. This entry does not infer a model, invent an effort setting, or claim an unobserved model switch.

For each follow-up, record the stage, chosen model and effort, why the setting fit the task, affected commit or artifact, and the observed verification result.
