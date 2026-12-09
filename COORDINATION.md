# Shared coordination

The **Team** page connects to an optional Node.js/SQLite server. Each server holds one team's exercise. It serves the same React app and a same-origin API, so there are no API keys, hosted database accounts, or mandatory charges. The public GitHub Pages app and offline HTML remain standalone: they cannot host this database or authenticate a shared team.

## Start locally

Install Node.js **24.16 or newer** (the tested runtime). In the source checkout:

```sh
npm ci
npm run build
npm run coordination:init
npm run coordination
```

Initialization creates `coordination-data/team.sqlite` and prints a random admin password once. Save it privately. Open **http://127.0.0.1:4174/#/coordinate**, sign in as `admin`, and use **Account** to create separate team accounts. The server runs until its terminal is closed or Ctrl+C is pressed. The Vite development/preview server does not provide the team API.

For the prebuilt `monsoon-team-server.tar.gz` release, extract it into a new directory. No npm install is needed. Run:

```sh
node server/manage.mjs init
node server/main.mjs
```

The bundle contains the built app, server, shared model, and licenses. It contains no database or accounts. Do not run initialization again on an existing database. A second browser profile/private window can demonstrate another account on the same computer.

## Responsibilities

| Role | Capabilities |
| --- | --- |
| Reporter | Read the shared workspace and history; submit observations |
| Reviewer | Reporter actions; review someone else's recent report or dismiss a report with a reason |
| Coordinator | Reviewer actions; apply a reviewed report or publish a replacement scenario |
| Admin | Coordinator actions; create and disable accounts |

Every user may change their own password. New passwords must contain 16–128 characters. There is one active session per account, expiring after eight hours. Signing in again, changing/resetting a password, disabling the account, or restoring a backup revokes affected sessions. Share passwords privately; use distinct accounts to preserve attribution. Account role changes and re-enabling disabled accounts are outside this pilot; create an appropriate replacement account instead. The console can reset a forgotten password:

```sh
node server/manage.mjs reset-password admin
node server/manage.mjs add-user fieldreporter reporter
```

## Report to decision

1. A reporter submits the road/care site, condition, source type, observed time in IST, and a note. Submission always creates a pending report; it does not change any scenario. Local Monitor records are not automatically uploaded.
2. Another team member with review permission records what they checked. The server rejects self-review and observations older than six hours. Review records responsibility, not independent confirmation of real-world conditions.
3. A coordinator previews the calculated effect against the team's current scenario and applies the report. Report status, scenario revision and audit event commit together. Dismissing a report does not undo an earlier scenario change. Applied reports are retained as history; make a new observation for a later condition.
4. Teammates choose **Refresh team** to fetch the latest snapshot. **Load team scenario** replaces local closures, care availability, transit uptake and the care target. Travel, Relief and Brief recalculate; the brief returns to draft. Trip selection, relief choice and audience remain local. There is no background overwrite or automatic dispatch.
5. A coordinator can deliberately **Publish local scenario**, with a reason and a before/after coverage comparison. The server checks the scenario revision. A conflicting change produces a refresh message, preserving the newer decision. Compare the refreshed snapshot before submitting again.

Snapshots do not stream automatically. A connection failure may occur after a write committed: refresh before retrying. Retrying an unchanged draft in the open Team page reuses its submission reference. If the first request reached the server, the retry returns the saved report and records a single submission event. Editing the observation or starting again after navigation can create a new submission. The pilot caps the register at 500 reports and 50 accounts. Use a new server/database for a new exercise rather than deleting its history.

## Share with remote teammates

The default bind is loopback only. For remote access, an operator must provide a machine reachable by the team and an **HTTPS reverse proxy**. Use an existing machine if zero hosting expenditure is required. Hosting availability, domain/TLS setup and network access are operator responsibilities; no remote server is provisioned by the GitHub Pages deployment.

Configure `MAL_ORIGIN` to the exact HTTPS origin (no path/trailing slash), `MAL_PORT` for the upstream port, and optionally `MAL_HOST` for the bind address. A proxy on the same machine can use the default `127.0.0.1` bind. Preserve the public `Host` and `Origin` headers, forward `/` and `/api/coordination/` together, and keep the upstream port private. The service does not trust forwarded headers or enable cross-origin API access. In PowerShell:

```powershell
$env:MAL_ORIGIN = 'https://your-team-host.example'
node server/main.mjs
```

Use your actual origin instead of the example. Protect the database directory with OS permissions and do not place it under `dist`. TLS termination, OS updates, backups, and account administration remain the operator's responsibility. This release is a small-team planning pilot, not a certified emergency operations platform.

## Backup and recovery

Backups contain accounts, password hashes, reports, sessions and history. Keep them private, outside Git and web roots, on storage with appropriate access controls. The repository ignores its default data directory and SQLite filenames; do not rename a database into a public asset. There is no encryption at rest built into the application.

```sh
node server/manage.mjs backup coordination-data/team-backup-2026-12-08.sqlite
node server/manage.mjs restore coordination-data/team-backup-2026-12-08.sqlite coordination-data/team-restored.sqlite
```

The online SQLite backup API captures a consistent copy. Restore accepts only a **new** destination, validates database integrity/schema and the scenario, and revokes all copied sessions. Treat backup inputs as trusted administrator files. Restore is not a public upload endpoint. Stop the running server before switching to the new database:

```powershell
$env:MAL_DB = 'coordination-data/team-restored.sqlite'
node server/main.mjs
```

The original database remains untouched. Sign in again and inspect reports, scenario revision and the `database.restored` history event. The history table is append-only through the service and has update/delete guards; it is not tamper-proof against someone with database/file ownership.

## Verification

`npm test` covers server permissions, self-review, expiry, invalid inputs, competing revisions, transaction rollback, password/session lifecycle, origin/CSRF/Host checks, request size/rate limits, persistence, and backup/restore. `npm run test:browser` exercises three independent browser sessions through submission, review, application and brief invalidation, plus conflict refresh, connection failure, account management, password change, local publication, mobile layout and standalone behavior. These run in CI before publishing.
