# Security and privacy

## Found on 30 December 2026 while reviewing this recovery work, and fixed

| Severity | Problem | Fix | Proof |
|---|---|---|---|
| High | After one person signed out, their private prayers could show to the next person on the same browser | Everything loaded is cleared when the person changes | Sign-in test failed before the fix and passes after |
| High | One environment variable would have made the server accept unsigned logins, even in production | The server refuses to start with it in staging or production | Test |
| Medium | The public request form had no limit | 5 an hour per visitor; other limits on activation, chat and the API | Test |
| Medium | Someone who signed in before confirming their email could never use an invitation | The email is picked up once confirmed | Test |

| Medium | Study and memory progress stayed in the browser for whoever came next | Everyone starts as a guest, and a guest's progress goes with the tab. Keeping it needs a name, and opens only when that name is chosen | Test |
| Low | Progress saved by the earlier version has no name on it | Never shown. It can only be deleted | Test |

A name kept on a device is not a password. Anyone using that browser can open it, so the page says to close it on a shared device.

## Still open

| Risk | Needed |
|---|---|
| **One church per server.** There is no separation between churches | Organisation on every table and every query, before a second church joins |
| No self-service export or deletion of an account | Build before real users (GDPR access and erasure) |
| Request limits live in one process, and need `FORWARDED_ALLOW_IPS` set behind a host's proxy | Set it on staging; use a shared store before scaling |
| Prayers are stored as readable text | Decide on encryption and who may operate the database. Religious belief and health are special-category data under GDPR Article 9 |
| No privacy notice, retention period or processor agreements | Owner, with legal advice |
| No outside security test | Before production |

## Data today

There is no server on staging, so no personal data is collected. Memory cards and review answers stay in the visitor's
browser. What someone writes to reflect or pray is never saved or sent. No analytics. No confidential pastoral information goes to an AI provider: character chat is off.
