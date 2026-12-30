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
| S7 | Code search across all of Stanley's GitHub repositories | Apr 2025 - 2026 |
| S6 | ChatGPT recovery summary and two directives, supplied by Stanley | Dec 2026 |

Claude conversations were searched and hold nothing about ChurchOS before this date.

## Requirements

| Requirement | Evidence | Class | July 2025 state | State on this branch | Next action |
|---|---|---|---|---|---|
| Walk the Bible, Genesis to Revelation, in AR/VR | S1 | Historically verified | Not built | One scene, plus a planned list from Genesis to Revelation at `/bible` | Add scenes one at a time |
| Lifelike characters by voice (GPT and Whisper) | S1 | Historically verified | Text form calling an address that did not exist | Realistic guide with recorded voice and matching mouth movement, written answers | Theological review; live AI stays off |
| WebXR and Unity | S1 | Historically verified | Label only, no 3D library installed | WebXR working in an emulator | Test on real devices |
| Supabase backend | S1 | Historically verified, then superseded | FastAPI and Firebase were built instead (S3) | FastAPI kept | Owner decision, not urgent |
| EXOUSIA access control | S1, S2, S3 | Historically verified | Fixed badge, no enforcement in the browser | Enforced on the server and tested | Tenant separation |
| Translation module | S1 | Historically verified | Language list only (en, de, fr, twi, hausa, yoruba, he, ar) | Not built | Later phase |
| Scroll Identity (Tribe, Gate, Scroll Name, Flame Type) | S1; S7: "Sacred Scroll Identity" profile in `scroll-justice-prophecy-ai`; course SCU001 in `zion-scroll-forge` | Historically verified | Not built | Not built | Redesign proposed |
| ScrollCourt | S1; S7: `scroll-justice-prophecy-ai` and its 2026 successor (91 files), ScrollUniversity for accountability | Historically verified | Built elsewhere, not in ChurchOS | Not built | Redesign proposed |
| WitnessVault (testimonies) | S1 only | Historically verified, no detail found | Not built | Not built | Redesign proposed |
| FlamePulse (spiritual growth tracking) | S1 only | Historically verified, no detail found | Not built | Not built | Redesign proposed |
| ScrollCoin | S2: earned by prayer time and "prophetic impact". S7: `scrollwrappedcodex` (6 Jul 2025) by contributions; wallet in ScrollUniversity, later ScrollGold | Historically verified | Broken config file | Not in the app; kept in history | Redesign proposed |
| Sacred Giving | S2 | Historically verified | Invented totals | Removed from the branch, kept in history | Needs finance and legal design |
| Holy Land: Emmaus, Gethsemane, Mount Sinai | S2 | Historically verified | Emoji and "3D Scene Loading..." | Mount Sinai built | Emmaus, Gethsemane |
| Dashboard, Prayer Portal, Composer, Scroll Seal | S2, S3 | Historically verified | Screens without a working server | Rebuilt against tested endpoints | Connect staging |
| Go Live With Heaven, Mobile Control | S2, S3 | Historically verified | Returned made-up ids; no streaming | Listed as planned | Choose a streaming service |
| ScrollLicense | S2, S3 | Historically verified | Page not linked; activation unsafe | Safe server flow, no page | Privacy notice, then page |
| ScrollXR | S7: `scrollintel-ai-system` (Jul 2025, viewing data in XR); `zion-scroll-forge` specs (from 13 Oct 2025, walking through biblical scenes) | Historically verified | Not in ChurchOS | Working scene engine | Real devices |
| ScrollBible | S2 (a small verse component); S7: "Faculty of ScrollBible & Theology" | Historically verified, meanings differ | Small component | Verse display and studies | Continue |
| ScrollWitness | S7: `scroll_witness_logs`, an audit log of oaths and recordings (from Apr 2025); reviewing elders and a seal | Historically verified, **but not as the immersive Bible** described in S6 | Not in ChurchOS | - | Owner to choose the meaning |
| ScrollWorship | S7: "ScrollWorship & Word sessions" in ScrollUniversity | Partially verified; no "Studio" found | - | Not built | Export the chats |
| ScrollVision | S7: evidence-grounded pictures in `scroll-wisdom-weave` (May 2026) | A later idea with the same name | - | Not built | Export the chats |
| Genesis LIVE, ScrollWalk, ScrollAR, ScrollPossess, ScrollEncounter, ScrollTabernacle, ScrollAutoCharacterForge, LambMemoryCore, SpiritHoverEngine, Super GUI | S6 only. Searched every repository, Drive and Gmail | Relayed, not verified | No trace in the sources read | Ideas informed the scene | **Export the 2025 ChatGPT chats.** Absence here does not prove they were never designed |
| Church administration suite | S6 | Newly proposed | - | - | Validate with a real church |
| Education, memorisation, formation pathways | S6 (30 Dec 2026) | Newly proposed | - | Lesson, four studies at four levels, review that adapts to missed questions | Scholar review, more lessons |

## Corrections and decisions, 30 December 2026

- An earlier version said there was no trace of ScrollWitness, ScrollXR and others. That was wrong: only the ChurchOS
  repositories had been searched.
- The owner decided that no recovered concept is discarded, and that scenes may show Jesus within Scripture's own account.
  See CONCEPT_REDESIGN and THEOLOGICAL_INTEGRITY.
- **Original Firebase project: no evidence it ever existed.** The July 2025 website never loaded Firebase, its settings were
  placeholders, and no project email was found. The owner can confirm by signing in to the Firebase console.

## Whose idea was it?

Dates and wording alone do not show who proposed something. Each item is placed by the evidence actually read.

| Origin | What it covers | Evidence |
|---|---|---|
| **Founder's own words, 2025** | Walk the Bible from Genesis to Revelation in AR and VR; characters who speak; EXOUSIA, ScrollCourt, WitnessVault, FlamePulse, Scroll Identity; translation; WebXR and Unity | S1, the part of the prompt Stanley wrote |
| **In 2025 code, author not known** | ScrollCoin earned by prayer time and "prophetic impact"; "Prophet Sarah"; invented giving totals and viewers; the "You are Jesus" prompt; role names | S2, S3. Code was committed from Stanley's account. Whether he or a coding assistant proposed each item is not recorded |
| **Assistant's reply, not a requirement** | The evaluation, scores and suggestions that answer the prompt | S1, the reply |
| **Reported second-hand** | Genesis LIVE, ScrollWalk, ScrollAR, ScrollPossess, ScrollEncounter, ScrollTabernacle, ScrollAutoCharacterForge, LambMemoryCore, SpiritHoverEngine, Super GUI | S6 says Stanley and ChatGPT discussed them. It does not say who proposed which |
| **Founder decisions, 30 Dec 2026** | Jesus may be shown within Scripture's account; no concept discarded; free staging only; the Tabernacle sets the standard; people who walk, work and remember; Episode One | Written by Stanley, or adopted by him in his own message |
| **Assistant proposals adopted by the founder, 30 Dec 2026** | The detailed directives and the Episode One outline prepared with ChatGPT | Stanley sent them as his instruction |
| **Claude's proposals, awaiting a decision** | Everything in CONCEPT_REDESIGN; the helper's and craftswoman's exact words, apart from the lines Stanley supplied; the smith and the older woman; study levels' activities | This repository |

**ScrollEvidence** (what each object rests on) is a proposal of 30 December 2026, adopted by Stanley in his directives of that day. It is not a 2025 concept.

**Still missing.** The independent review arrived on 30 December and is answered in HISTORICAL_REVIEW. The recovered chat evidence did not arrive as a file. When it does, the
second-hand row above should be split line by line.

## Reusable find

`Bible-ARVR-App` has an unmerged branch, `claude/analyze-test-coverage-Ltjjd`, with 70 characters, 43 events and
40 locations from Genesis to the early church as plain data. It has no 3D content. It was generated quickly and is
not reviewed, so check it before using it to plan the biblical universe.
