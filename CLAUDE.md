# ChurchOS: read this first

An immersive Bible world for Christian learning, Genesis to Revelation. Owner: Stanley Osei-Wusu. This file and the pages it names are the project's memory. Do not rely on a conversation.

**Start of a cycle:** read `docs/SESSION_HANDOVER.md`, then `docs/BACKLOG.md`. Check the last CI result on this branch. Do the first unblocked item. Do not restart or rebuild finished work.
**End of a cycle:** run the tests, look at the picture, `npm run status`, update the handover, push.

- Branch: `feature/tabernacle-flagship` (draft PR 4; PR 5 only makes the preview). `main` is old. Never build from it. Backend: `recovery/phase-1-foundation` in `churchos-backend`.
- Commands: `npm run type-check`, `CI=true npm test`, `npm run scripture -- --check`, `npm run build`, `npm run test:e2e` (about 20 minutes on two cores).

**Only Stanley may allow:** spending or metered services, merging to `main`, production, publishing, new accounts, real church data, irreversible changes, calling anything theologically approved. Collect his decisions in `docs/FOUNDER_DECISIONS.md` and carry on with something else.

**Never**
- An AI that speaks as Jesus, God or the Holy Spirit, or that gives prophecy or personal guidance. Jesus appears only with Scripture's own words.
- Scores, ranks or verdicts on a visitor's faith. No pressure to give.
- An invented quotation, find, date, test result or completion figure. A test in an emulator is not a test on a device.
- An invented person linked to something Scripture describes. An intention the visitor did not state.
- Rewriting what Scripture records. "What if" paths are labelled as such.
- Copied game, museum or publisher material. Newsletters are leads, not evidence.

**How it is built**

| Need | Look at |
|---|---|
| Decisions and consequences | `src/consequence/engine.ts`, `src/data/commands.ts`, `docs/CONSEQUENCES.md` |
| Curiosity and story events | `src/story/events.ts`, `docs/ANTICIPATION.md` |
| Scene, people, objects | `src/story/engine.ts`, `src/people/`, `docs/CHARACTER_ENGINE_SPEC.md` |
| Evidence for objects | `src/evidence/evidence.ts`, `docs/HISTORICAL_REVIEW.md` |
| Everything else | `docs/README.md` |

Write plainly. Update a page rather than adding one.
