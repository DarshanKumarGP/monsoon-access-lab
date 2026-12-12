# Build with Codex submission

**Monsoon Access Lab** helps incident coordinators and community relief teams rehearse how monsoon road closures and care-site outages affect travel, access to clinics, and relief deployment in East Bengaluru.

## Submission links

| Form field | Value |
| --- | --- |
| Project Title | Monsoon Access Lab |
| GitHub Repository Link | [Public repository](https://github.com/DarshanKumarGP/monsoon-access-lab) |
| Codex Evidence Pack Link | [Codex Evidence Pack](https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/EVIDENCE.md) |
| Live Project URL / Runnable Release Link | [Live project](https://darshankumargp.github.io/monsoon-access-lab/) |

The [v0.12.1 standalone HTML](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.12.1/monsoon-access-lab.html) runs by opening it in a browser. Its downloaded SHA-256 matches the tested build: `fddd34020ef0e182237bd824e0f72353cb9b1f3e0621da0895c952276e379f46`.

For authenticated sharing, download the [v0.12.1 team server](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.12.1/monsoon-team-server.tar.gz). Extract it and follow [the setup guide](COORDINATION.md); Node.js 24.16 or newer is required, with no npm install or paid service needed for the prebuilt archive. Its downloaded SHA-256 is `b07486f4064f6499648c2f556bd8af21a3b13b0a755549d3ca3ac9371c761f19`. GitHub Pages and the HTML remain standalone. [Release details](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.12.1) · [Deployment record](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48960572610)

The expansion includes Monitor, optional forecast context, the 2D/3D explorer, and an optional shared workspace with roles, independent review, revision conflict handling, decision history and backup/restore. The live build and all three downloaded artifacts were verified on 12 December 2026 after **70 Node tests, 22 browser tests and two data-preparation tests**. The downloaded server was initialized and authenticated in a clean directory. [Updated research](RESEARCH.md) · [Current plan](PLAN.md)

## Review the entry

[Start the guided exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo), [watch the 48-second video](https://darshankumargp.github.io/monsoon-access-lab/walkthrough.mp4) or [read the transcript](DEMO.md#video-transcript). In the default exercise, two teams with 175 kits serve 445 of 527 modeled requests. The [release video](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.12.1/walkthrough.mp4) has SHA-256 `fed0a371185a68f46c368646a5fa1a3b2acac32aa834b0c92f6fa90d9173b5e8`.

The public repository was created on 2 December 2026, after the reported 29 November workshop. Its source, commit history, AGENTS.md, tests and operating instructions are public. The [judging guide](EVIDENCE.md#reviewer-guide) maps the five workshop criteria to artifacts. The [acceptance record](ACCEPTANCE.md) covers user feedback, release tests and the limits of the exercise.

- [Project instructions and setup](README.md)
- [Repository instructions for Codex](AGENTS.md)
- [Automated tests](test)
- [Data provenance and assumptions](SOURCES.md)
- [Challenge information](https://www.geeksforgeeks.org/build-with-codex)
- [Project submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
