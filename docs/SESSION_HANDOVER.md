# Handover

**1 January 2027 · Start with Genesis 1**

Stanley set the production order from Genesis 1:1 through Revelation 22:21. Continue the draft on `codex/iphone-sound-control`, PR 6. The featured scene list is a small subset of the full chapter register. Genesis 1 is the active chapter and Genesis 2 is next. Earlier references to Solomon’s temple as next are superseded.

Open `/bible/genesis/1/1?mode=watch`. Press Play for synthetic narration, Silent for timed captions, or Explore for camera control. Test the final link to Genesis 2. At 1:3 try the passage guide question about light before the sun. At 1:27 try the family discussion. See [Chapter coverage](CHAPTER_COVERAGE.md). The landscape and people are stylised. Device checks, editorial review and the full cinematic adaptation remain open.

**1 January 2027 · Every activity across Genesis to Revelation**

The owner extended every UX requirement to every chapter and verse. Continue on `codex/iphone-sound-control` (PR 6) for the staging changes in this section. See [Chapter coverage](CHAPTER_COVERAGE.md) for all nine activities, their limits and verse-level acceptance criteria. The shared 3D reader has an original terrace, manual exploration, timed playback, device voice and optional headset reading. The four-level passage activities, private responses and contextual lookup use the same selected text throughout. This does not complete the authored film, historical reconstruction, character dialogue, choices or historical and teaching review for each passage. Test with `e2e/ux.spec.ts`. Check the current commit’s CI and preview. Physical device verification is still open.

**1 January 2027 · Bible reader, chapter presentation and Exodus 16**

The requested scope now includes every chapter and verse. Continue on the current phone preview branch. Read [Chapter coverage](CHAPTER_COVERAGE.md) first. The reader covers all 66 books of the pinned WEB edition with explicit notes where numbering or manuscripts differ. Use `/chapters/coverage.json` to distinguish text availability from future production. Start at `/learn/manna` for the first four-level family study. Pause the film, visit the camp, then return to the same point. Only the Exodus 16 short film is available. The scene and film still need physical-device review. No theology, history or release approval has been inferred.

**31 December 2026 · Ask a character**

The phone preview now has opt-in English dictation, editable transcripts, spoken verse lookup, device narration and 3D portraits in the paused manna dialogue. Try Joseph on forgiveness, compare Saul, and meet Peter on both sides of the denial. See [Questions in the camp](CHARACTER_QUESTIONS.md). Matching is scripted. Review on a physical phone, expert review and open-ended questions beyond the authored material remain outstanding. Check the CI result against the current commit.

**31 December 2026 · Gathering manna by hand**

Use the existing phone preview branch. In the interactive morning watch Elon or a neighbour from the side for a minute. In Watch as a movie seek to 00:41 for the close shot. See DEVICE_COMPATIBILITY for the retest. Check the current commit's CI separately.

In `src/manna/gather.ts` the vessel follows the left palm. A pinch of manna travels from the right fingers into the bowl. The grounded pose and wrist targets are in `src/people/person.ts`. Both interactive visitors and film viewers see the same gathering movement. Interactive neighbours have finite tasks in `src/manna/engine.ts`. They select patches, return to their own tent area, lower the vessel, let go and stand up. Film positions are staged separately so seeking works. The visitor's own basket follows their grip directly.

All props, gait, family assignments, timing and scoop counts are artistic choices. The counters illustrate physical work. They do not measure omers or change the player's results. On the Sabbath nobody gathers. A phone-sized browser test in `e2e/visit.spec.ts` checks contacts, visible bowls, return, release and the untouched inventory. The day transition test checks that food and vessels from the previous day have cleared. Independent historical and theological reviews and a physical device pass are outstanding.

**31 December 2026 · Watch as a movie**

On the phone preview, open `/episodes/manna/watch` or choose **Watch as a movie** beside the Exodus 16 entry on the Bible path. The film lasts 2 minutes 38 seconds and follows one imagined household. It tells a selection of events and includes summaries. The full 36 verses can be read separately. No actions are written to the interactive episode. This is the first chapter film. Other chapters still need their own script, assets and direction.

The shot list lives in `src/film/scene.ts`. Dialogue and summaries are timed in `src/film/manna.json`. If voice timing or recordings change, regenerate the combined track with `python3 scripts/manna-film.py` using FFmpeg. Keep the existing recordings and checked Scripture source. The browser uses its media clock for the visuals and captions. This is real-time 3D, so performance still needs a physical iPhone test. No theology or history review has been claimed.

**31 December 2026 · iPhone staging follow-up**

This branch (`codex/iphone-sound-control`) starts at `eca516e4` on `feature/tabernacle-flagship`. Keep the preview separate from production. Review the changes since that commit before continuing on another branch. Check GitHub for current CI.

Manna and Workshop share a testable voice player, touch controls and short scripted exchanges with neighbours. Stop cancels walking and queued actions. End talk interrupts a response. The Sabbath meal rules now reject two invalid actions even if called directly. See DEVICE_COMPATIBILITY for the physical retest. Phone audibility, performance and headset behaviour remain unverified. These changes do not approve the workshop or unlock Solomon’s temple.

## Earlier handover, second night cycle

**Done this session:** a new opening in which a gift is refused before anyone explains why; an event director with seeds; five small stories; evidence cards; spinning shown by hand; goats, herald and small talk; all findings of the due diligence review; tools that record films from the scene; the consequence engine with Exodus 16 as tested rules.

See PRODUCTION_DASHBOARD for counts.

**Night cycle of 31 December:** The Bread of the Morning can be played. `src/manna/` holds the scene, `src/xr/explore.ts` the shared walker, `src/pages/MannaPage.tsx` the page.

**Second night cycle:** four contradictions in the manna rules corrected, each with a test that failed first, and a test that walks every sequence of choices for eight days (`src/consequence/consequence.test.ts`). People have jointed fingers, five kinds of grip and fitted sleeves. The visitor has a body (`src/people/self.ts`): both hands hold what is carried, and gathering is a stoop and a reach. The family in the manna scene have their own faces. The smith uses a stone held in the hand.

The workshop had the same audit: thread held out to the smith met silence, and other things could be offered to people with no answer. Both corrected and tested in every order.

**Next:** item 1 of BACKLOG.

**Known faults**
- The manna scene has VR signs and captions, tried only in an emulator. It has no AR and no third person.
- The people are not photorealistic. Cloth does not move by itself. A small fold stands out inside the visitor's elbow. The arms are half hidden behind an armful of firewood.
- The earlier phone visit exposed defects. The revised build needs a physical retest.
- In VR the visitor has hands only as the headset gives them: the new body is for the flat screen.
- Nothing has been reviewed by a theologian or a historian.

**Useful to know**
- `?seed=1` repeats a morning. `?opening=a` gives the plain opening. `?quality=full` keeps full detail.
- Voices need Kokoro and Rhubarb (see `tools/voice/record_guide.py`), and people need Blender (`tools/character`). Neither is kept in the repository. If they are missing, fetch them from their GitHub releases or work on something else.
- The shell reaches GitHub, npm and PyPI only. Use web search for research.
- Film making is slow: about one second for each frame.
- Films are made with `tools/capture/record.js`. An uncut playthrough was recorded from commit 0966f668.
