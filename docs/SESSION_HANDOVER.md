# Handover

**Last updated:** 31 December 2026, second night cycle.

**Done this session:** a new opening in which a gift is refused before anyone explains why; an event director with seeds; five small stories; evidence cards; spinning shown by hand; goats, herald and small talk; all findings of the due diligence review; tools that record films from the scene; the consequence engine with Exodus 16 as tested rules.

**State:** CI passed on 3d529547, both runs. Later commits may only change notes: check. Counts: PRODUCTION_DASHBOARD.

**Night cycle of 31 December:** The Bread of the Morning can be played. `src/manna/` holds the scene, `src/xr/explore.ts` the shared walker, `src/pages/MannaPage.tsx` the page.

**Second night cycle:** four contradictions in the manna rules corrected, each with a test that failed first, and a test that walks every sequence of choices for eight days (`src/consequence/consequence.test.ts`). People have jointed fingers, five kinds of grip and fitted sleeves. The visitor has a body (`src/people/self.ts`): both hands hold what is carried, and gathering is a stoop and a reach. The family in the manna scene have their own faces. The smith uses a stone held in the hand.

The workshop had the same audit: thread held out to the smith met silence, and other things could be offered to people with no answer. Both corrected and tested in every order.

**Next:** item 1 of BACKLOG.

**Known faults**
- The manna scene has VR signs and captions, tried only in an emulator. It has no AR and no third person.
- The people are not photorealistic. Cloth does not move by itself. A small fold stands out inside the visitor's elbow. The arms are half hidden behind an armful of firewood.
- No phone or headset has been tested. Pictures are drawn by a processor here.
- In VR the visitor has hands only as the headset gives them: the new body is for the flat screen.
- Nothing has been reviewed by a theologian or a historian.

**Useful to know**
- `?seed=1` repeats a morning. `?opening=a` gives the plain opening. `?quality=full` keeps full detail.
- Voices need Kokoro and Rhubarb (see `tools/voice/record_guide.py`), and people need Blender (`tools/character`). Neither is kept in the repository. If they are missing, fetch them from their GitHub releases or work on something else.
- The shell reaches GitHub, npm and PyPI only. Use web search for research.
- Film making is slow: about one second for each frame.
- Films are made with `tools/capture/record.js`. An uncut playthrough was recorded from commit 0966f668.
