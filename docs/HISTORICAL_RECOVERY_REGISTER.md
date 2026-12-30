# Historical Vision Recovery Register

Recovered 30 December 2026. **Primary** means a dated source from the time was read directly.
**Relayed** means it appears only in the ChatGPT recovery summary Stanley supplied in December 2026; the
March-August 2025 conversations behind it were not available to check.

## Sources read

| ID | Source | Date |
|---|---|---|
| S1 | Google Drive, AI Studio prompt "CHURCHOS: A Prophetic Tech Evaluation" (Stanley's own prompt; the AI reply is not a requirement) | 5 Jul 2025 |
| S2 | `churchos-frontend`, all 19 commits | 11-12 Jul 2025 |
| S3 | `churchos-backend`, all 5 commits and Railway deployment records | 11-28 Jul 2025 |
| S4 | Gmail: Namecheap, Railway and Google account notices | Jul 2025 - Jul 2026 |
| S5 | `Bible-ARVR-App`, including unmerged branches | Apr-Jun 2026 |
| S6 | ChatGPT recovery summary and two directives, supplied by Stanley | Dec 2026 |

Claude conversations were searched and hold nothing about ChurchOS before this date.

## Requirements

| Requirement | Evidence | Class | July 2025 state | State on this branch | Next action |
|---|---|---|---|---|---|
| Walk the Bible, Genesis to Revelation, in AR/VR | S1 | Historically verified | Not built | One scene (Exodus) and a reusable schema | Add scenes one at a time |
| Lifelike characters by voice (GPT and Whisper) | S1 | Historically verified | Text form calling an address that did not exist | Stand-in figure with written answers | Digital-human decision, then theological review |
| WebXR and Unity | S1 | Historically verified | Label only, no 3D library installed | WebXR working in an emulator | Test on real devices |
| Supabase backend | S1 | Historically verified, then superseded | FastAPI and Firebase were built instead (S3) | FastAPI kept | Owner decision, not urgent |
| EXOUSIA access control | S1, S2, S3 | Historically verified | Fixed badge, no enforcement in the browser | Enforced on the server and tested | Tenant separation |
| Translation module | S1 | Historically verified | Language list only (en, de, fr, twi, hausa, yoruba, he, ar) | Not built | Later phase |
| Scroll Identity (Tribe, Gate, Scroll Name, Flame Type) | S1 | Historically verified | Not built | Not built | **Owner decision**: must not assign spiritual rank |
| ScrollCourt | S1 | Historically verified | Not built here; `scroll-justice-prophecy-ai` is separate | Not built | **Owner decision**: conflicts with the 2026 integrity rules unless human-led |
| WitnessVault (testimonies) | S1 | Historically verified | Not built | Not built | Consent design first |
| FlamePulse (spiritual growth tracking) | S1 | Historically verified | Not built | Not built | **Conflicts** with "do not measure spiritual maturity" |
| ScrollCoin earned by prayer time and "prophetic impact" | S2 | Historically verified | Broken config file | Removed from the branch, kept in history | **Conflicts** with "never assign spiritual rankings" |
| Sacred Giving | S2 | Historically verified | Invented totals | Removed from the branch, kept in history | Needs finance and legal design |
| Holy Land: Emmaus, Gethsemane, Mount Sinai | S2 | Historically verified | Emoji and "3D Scene Loading..." | Mount Sinai built | Emmaus, Gethsemane |
| Dashboard, Prayer Portal, Composer, Scroll Seal | S2, S3 | Historically verified | Screens without a working server | Rebuilt against tested endpoints | Connect staging |
| Go Live With Heaven, Mobile Control | S2, S3 | Historically verified | Returned made-up ids; no streaming | Listed as planned | Choose a streaming service |
| ScrollLicense | S2, S3 | Historically verified | Page not linked; activation unsafe | Safe server flow, no page | Privacy notice, then page |
| ScrollXR, ScrollBible as separate platforms | S6 (a small `ScrollBible` verse component in S2) | Partially verified | Not built | ScrollXR layer started | Continue |
| ScrollWitness: Genesis LIVE, ScrollWalk, ScrollAR, ScrollVision, ScrollPossess, ScrollEncounter, ScrollTabernacle, ScrollAutoCharacterForge, ScrollWorship Studio, LambMemoryCore, SpiritHoverEngine, Super GUI | S6 only | Partially verified (relayed) | No trace found | Ideas informed the scene | **Export the 2025 ChatGPT chats** to verify |
| Church administration suite | S6 | Newly proposed | - | - | Validate with a real church |
| Education, memorisation, formation pathways | S6 (30 Dec 2026) | Newly proposed | - | First lesson, quiz and spaced review | Scholar review, more lessons |

## Reusable find

`Bible-ARVR-App` has an unmerged branch, `claude/analyze-test-coverage-Ltjjd`, with 70 characters, 43 events and
40 locations from Genesis to the early church as plain data. It has no 3D content. It was generated quickly and is
not reviewed, so check it before using it to plan the biblical universe.
