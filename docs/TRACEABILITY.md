# Traceability and progress

30 December 2026, branch `feature/tabernacle-flagship` and backend `recovery/phase-1-foundation`.
**Real** ran against the real thing. **Emulated** used a stand-in. **None** means nobody has checked.

## Requirement, code, test

| Requirement | Code | Proof | Kind |
|---|---|---|---|
| Walk the Tabernacle at measured size | `src/xr/plan.ts`, `world.ts` | `plan.test.ts`; browser route and walls test | Real |
| Realistic surfaces, light, terrain | `world.ts`, `assets.ts` | Pictures of all seven stops viewed. Convincing, **not photorealistic** | Judged by Claude |
| Spatial sound | `sound.ts` | Loads without errors | **Never listened to in a headset** |
| Guide walks ahead, looks back, speaks with matching mouth | `src/people/`, `guide.ts` | `people.test.ts` (steps, foot slip, paths); pictures from four sides | Real; seen only on a slow computer |
| A workshop that carries on by itself | `src/people/mind.ts`, `src/story/engine.ts` | `story.test.ts`; two still minutes recorded | Real |
| Speak, interrupt, pick up, offer, be refused, leave, return | `src/story/story.ts`, `things.ts` | `story.test.ts`, `e2e/morning.spec.ts`; recorded | Real; no visitor has tried it |
| Episode without 3D | `MorningRead.tsx` | Browser test | Real |
| Touch furnishings to learn | `engine.ts` | None automated | **None** |
| Contextual Scripture and its basis | `TabernaclePage.tsx`, `tabernacle.ts` | `learning.test.ts` | Real |
| Church presentation mode | `TabernaclePage.tsx` | Browser test | Real |
| Accessible alternative without 3D | `TabernaclePage.tsx`, `LessonPage.tsx` | Browser test; automated rules on ten screens | Real, rules only |
| VR | `engine.ts` | Browser test | Emulated |
| AR with anchors, tabletop and true size | `engine.ts` | Session opens and closes; both sizes | Emulated; placement **none** |
| iPhone AR | `engine.ts` | Valid file, 14 MB | Never opened on a phone |
| Exodus 25-40, priesthood, offerings, Day of Atonement, Hebrews 8-10 | `tabernacle.ts`, `studies.ts` | References and quotations tested | Real; doctrine **not reviewed** |
| Four study levels | same | `learning.test.ts` | Real |
| Different tasks for each study level | `activities.ts`, `Activity.tsx` | `learning.test.ts`, browser test | Real; learning effect **none** |
| Quotations carry their own reference | `citations.ts` | `citations.test.ts` | Real |
| Shared-device privacy | `private.ts`, `StudyPrivacy.tsx` | Unit and browser tests | Real |
| Assessment that adapts, spaced review | `review.ts`, `memory.ts` | Unit and browser tests | Real; learning effect **none** |
| Private reflection | Prompts only | - | **Not built**: no saved journal |
| Genesis to Revelation registry | `data/registry.ts` | See the generated dashboard for counts | Real |
| No false claims by AI or about Jesus | `routers/characters.py`, guide file | Backend prompt test; the guide has fixed answers | Real; live AI not evaluated |
| Sign-in, roles, private prayers | `lib/auth.tsx`, backend `auth.py` | `e2e-signin` | Real server and database; Google's service emulated |
| Start, migrate, roll back on PostgreSQL | backend `migrations/` | CI | Real |
| Shared experiences | - | - | **Not built** |

## Progress by area

Counts, not percentages, because nobody could check a percentage.

| Area | Done | Missing |
|---|---|---|
| Historical recovery | Every repository, Drive and Gmail searched; 6 concepts traced | 2025 ChatGPT chats; 10 names still unverified |
| Engineering | Front and back end build, run and pass tests | Backend deployed |
| Biblical education | 2 episodes, 1 lesson and 5 studies at 4 levels | Review by a theologian |
| Historical evidence | 8 objects with sources, shown in the scene; developer review written | Review by an archaeologist; the tabernacle's furnishings |
| Spiritual formation | Memory, meditation prompts, practice steps | Saved reflection, pathways, any trial with people |
| Interface | One design in scene, lesson, phone and projector | Testing with users |
| AR | iPhone file, Android code | Any phone |
| VR | Works in an emulator | Any headset; speed |
| MR | Anchor code | Any device |
| Digital humans | Four people with bodies, walking, voices and routines | Separate finger movement, toes, finer skin |
| Security | 4 problems found and fixed today | Separate churches, export and deletion, outside test |
| Infrastructure | Website preview | Sign-in, database, backups, domain |
| Release readiness | 1 of 7 gates | See ROADMAP_AND_BLOCKERS |
