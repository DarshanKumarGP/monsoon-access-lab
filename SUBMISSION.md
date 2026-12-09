# Build with Codex submission

**Monsoon Access Lab** helps incident coordinators and community relief teams rehearse how monsoon road closures and care-site outages affect travel, access to clinics, and relief deployment in East Bengaluru.

## Submission links

| Form field | Value |
| --- | --- |
| Project Title | Monsoon Access Lab |
| GitHub Repository Link | [Public repository](https://github.com/DarshanKumarGP/monsoon-access-lab) |
| Codex Evidence Pack Link | [Codex Evidence Pack](https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/EVIDENCE.md) |
| Live Project URL / Runnable Release Link | [Live project](https://darshankumargp.github.io/monsoon-access-lab/) |

The [v0.9.2 standalone HTML](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.9.2/monsoon-access-lab.html) runs by opening it in a browser. Its downloaded SHA-256 matches the tested build: `01a42f0c20fb71952c94e8f10c3f6a53ff3a2413c72d1c8e855e515b59282420`.

For authenticated sharing, download the [v0.9.2 team server](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.9.2/monsoon-team-server.tar.gz). Extract it and follow [the setup guide](COORDINATION.md); Node.js 24.16 or newer is required, with no npm install or paid service needed for the prebuilt archive. Its downloaded SHA-256 is `95e4ec523cd6d069ab4c8aada3dabc2cec5ca08b078b5ae845afaea2afc2e171`. GitHub Pages and the HTML remain standalone. [Release details](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.9.2) · [Deployment record](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48281528202)

The expansion includes Monitor, optional forecast context, the 2D/3D explorer, and an optional shared workspace with roles, independent review, revision conflict handling, decision history and backup/restore. The live build and both downloaded artifacts were verified on 9 December 2026 after **57 Node tests and 14 browser tests**. The downloaded server was initialized and authenticated in a clean directory. [Updated research](RESEARCH.md) · [Current plan](PLAN.md)

## Review in four minutes

Follow the [reviewer walkthrough](DEMO.md) for the default Monsoon disruption. It covers a trip comparison, a one-team relief plan, a reviewed brief, and a recovery action. The walkthrough gives the expected modeled results at every step.

- [Project instructions and setup](README.md)
- [Repository instructions for Codex](AGENTS.md)
- [Automated tests](test)
- [Data provenance and assumptions](SOURCES.md)
- [Challenge information](https://www.geeksforgeeks.org/build-with-codex)
- [Project submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
