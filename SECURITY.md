# Security and privacy boundaries

The public app is a static planning tool. Its reports and review notes are stored in this browser's local storage. They are editable by anyone with access to that browser. Local review is not an authenticated signature or independent verification. No multi-user server, authorization boundary, or operational dispatch integration is claimed in v0.8.

- Report imports are limited to 512 KB and 100 records. Asset IDs, conditions, source types, text lengths, timestamps and local state are validated. Imported reviews and application status are discarded. Review expires for application six hours after observation; it never automatically reopens a road.
- The shared model receives only validated asset changes. Applying a report resets review and simulated dispatch on the brief. Dismissal affects the register only. Scenario replay remains a separate validated format.
- User text is rendered as React text or DOM textContent. It is not inserted as HTML. Executable markup in an imported note is covered by a browser test.
- Built pages include a Content Security Policy. Remote connections are restricted to Open-Meteo and OpenFreeMap; the existing Google reference iframe is allowed separately. Offline inline scripts are hashed during packaging. Dynamic map positioning requires inline styles. A meta policy cannot provide frame-ancestors protection; deployment headers are a future hardening item.
- No geolocation permission, account, personal contact, analytics, API key, or billing account is needed. Optional weather and map requests disclose ordinary network information to their providers only when selected. External links use their providers' own policies. Do not enter private personal information into report notes.
- Browser storage can be unavailable, cleared, or modified. Export exercise inputs and report files when continuity is needed. Report imports reset trust and do not apply themselves. The app starts the exercise from its preset on reload even when report history is saved.

The expansion roadmap requires server-side authorization, validation, rate limiting, concurrency checks, private secret handling, and backups before shared operational storage is introduced. See [research and plan](RESEARCH.md).

To report a vulnerability, use GitHub's private vulnerability reporting if available, or contact the repository owner privately through their GitHub profile. Do not post credentials or sensitive user data in a public issue.
