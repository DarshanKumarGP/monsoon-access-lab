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

Open [Relief](https://darshankumargp.github.io/monsoon-access-lab/#/relief) and choose **Response capacity**. Increase shared kits from 150 to 175 to see how a supply change affects one modeled shift. [Worked example](DEMO.md#response-capacity)

Try the [mapped street routes](https://darshankumargp.github.io/monsoon-access-lab/#/travel/streets) to compare driving, cycling and walking in Marathahalli and Hoodi. Hoodi also models walking access to sampled bus stops and metro entrances.

## Guided demonstration

[Start the guided exercise](https://darshankumargp.github.io/monsoon-access-lab/#/demo) or [watch the 48-second captioned video](https://darshankumargp.github.io/monsoon-access-lab/walkthrough.mp4). The [video release download](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.12.1/walkthrough.mp4) matched the live video and local recording. Its SHA-256 is \`fed0a371185a68f46c368646a5fa1a3b2acac32aa834b0c92f6fa90d9173b5e8\`. [Acceptance record](ACCEPTANCE.md)

## Review in four minutes

Follow the [reviewer walkthrough](DEMO.md) for the default Monsoon disruption. It covers a trip comparison, a one-team relief plan, a reviewed brief, and a recovery action. The walkthrough gives the expected modeled results at every step.

- [Project instructions and setup](README.md)
- [Repository instructions for Codex](AGENTS.md)
- [Automated tests](test)
- [Data provenance and assumptions](SOURCES.md)
- [Challenge information](https://www.geeksforgeeks.org/build-with-codex)
- [Project submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
