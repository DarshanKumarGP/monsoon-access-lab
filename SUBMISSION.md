# Build with Codex submission

**Monsoon Access Lab** helps incident coordinators and community relief teams rehearse how monsoon road closures and care-site outages affect travel, access to clinics, and relief deployment in East Bengaluru.

## Submission links

| Form field | Value |
| --- | --- |
| Project Title | Monsoon Access Lab |
| GitHub Repository Link | [Public repository](https://github.com/DarshanKumarGP/monsoon-access-lab) |
| Codex Evidence Pack Link | [Codex Evidence Pack](https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/EVIDENCE.md) |
| Live Project URL / Runnable Release Link | [Live project](https://darshankumargp.github.io/monsoon-access-lab/) |

The [v0.10.0 standalone HTML](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.10.0/monsoon-access-lab.html) runs by opening it in a browser. Its downloaded SHA-256 matches the tested build: `cd24cc380621077b1bdfd6bf9033f2a15d05e67dd12c3a5c2a7392cc55ac6963`.

For authenticated sharing, download the [v0.10.0 team server](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.10.0/monsoon-team-server.tar.gz). Extract it and follow [the setup guide](COORDINATION.md); Node.js 24.16 or newer is required, with no npm install or paid service needed for the prebuilt archive. Its downloaded SHA-256 is `620943bc94c68303fccc9f09305098213e0be24ed39f291b65f4bc8763957c48`. GitHub Pages and the HTML remain standalone. [Release details](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.10.0) · [Deployment record](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48284514143)

The expansion includes Monitor, optional forecast context, the 2D/3D explorer, and an optional shared workspace with roles, independent review, revision conflict handling, decision history and backup/restore. The live build and both downloaded artifacts were verified on 10 December 2026 after **61 Node tests, 16 browser tests and two data-preparation tests**. The downloaded server was initialized and authenticated in a clean directory. [Updated research](RESEARCH.md) · [Current plan](PLAN.md)

Try the [mapped street routes](https://darshankumargp.github.io/monsoon-access-lab/#/travel/streets) to compare driving, cycling and walking in Marathahalli and Hoodi. Hoodi also models walking access to sampled bus stops and metro entrances.

## Review in four minutes

Follow the [reviewer walkthrough](DEMO.md) for the default Monsoon disruption. It covers a trip comparison, a one-team relief plan, a reviewed brief, and a recovery action. The walkthrough gives the expected modeled results at every step.

- [Project instructions and setup](README.md)
- [Repository instructions for Codex](AGENTS.md)
- [Automated tests](test)
- [Data provenance and assumptions](SOURCES.md)
- [Challenge information](https://www.geeksforgeeks.org/build-with-codex)
- [Project submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
