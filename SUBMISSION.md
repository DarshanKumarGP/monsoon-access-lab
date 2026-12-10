# Build with Codex submission

**Monsoon Access Lab** helps incident coordinators and community relief teams rehearse how monsoon road closures and care-site outages affect travel, access to clinics, and relief deployment in East Bengaluru.

## Submission links

| Form field | Value |
| --- | --- |
| Project Title | Monsoon Access Lab |
| GitHub Repository Link | [Public repository](https://github.com/DarshanKumarGP/monsoon-access-lab) |
| Codex Evidence Pack Link | [Codex Evidence Pack](https://github.com/DarshanKumarGP/monsoon-access-lab/blob/main/EVIDENCE.md) |
| Live Project URL / Runnable Release Link | [Live project](https://darshankumargp.github.io/monsoon-access-lab/) |

The [v0.11.0 standalone HTML](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.11.0/monsoon-access-lab.html) runs by opening it in a browser. Its downloaded SHA-256 matches the tested build: `288ecb5b30bfd399e73a0d29ecea2bd38bfcf8a45bf678799cf9439891e6170b`.

For authenticated sharing, download the [v0.11.0 team server](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/download/v0.11.0/monsoon-team-server.tar.gz). Extract it and follow [the setup guide](COORDINATION.md); Node.js 24.16 or newer is required, with no npm install or paid service needed for the prebuilt archive. Its downloaded SHA-256 is `181c208d38650aa6b382a899e90ea23db6ee00c59af0079a5be54e934a14a8ad`. GitHub Pages and the HTML remain standalone. [Release details](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/tag/v0.11.0) · [Deployment record](https://github.com/DarshanKumarGP/monsoon-access-lab/actions/runs/48494345457)

The expansion includes Monitor, optional forecast context, the 2D/3D explorer, and an optional shared workspace with roles, independent review, revision conflict handling, decision history and backup/restore. The live build and both downloaded artifacts were verified on 10 December 2026 after **70 Node tests, 18 browser tests and two data-preparation tests**. The downloaded server was initialized and authenticated in a clean directory. [Updated research](RESEARCH.md) · [Current plan](PLAN.md)

Open [Relief](https://darshankumargp.github.io/monsoon-access-lab/#/relief) and choose **Response capacity**. Increase shared kits from 150 to 175 to see how a supply change affects one modeled shift. [Worked example](DEMO.md#response-capacity)

Try the [mapped street routes](https://darshankumargp.github.io/monsoon-access-lab/#/travel/streets) to compare driving, cycling and walking in Marathahalli and Hoodi. Hoodi also models walking access to sampled bus stops and metro entrances.

## Review in four minutes

Follow the [reviewer walkthrough](DEMO.md) for the default Monsoon disruption. It covers a trip comparison, a one-team relief plan, a reviewed brief, and a recovery action. The walkthrough gives the expected modeled results at every step.

- [Project instructions and setup](README.md)
- [Repository instructions for Codex](AGENTS.md)
- [Automated tests](test)
- [Data provenance and assumptions](SOURCES.md)
- [Challenge information](https://www.geeksforgeeks.org/build-with-codex)
- [Project submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform)
