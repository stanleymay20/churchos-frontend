# Handover

**Last updated:** 31 December 2026, night cycle.

**Done this session:** a new opening in which a gift is refused before anyone explains why; an event director with seeds; five small stories; evidence cards; spinning shown by hand; goats, herald and small talk; all findings of the due diligence review; tools that record films from the scene; the consequence engine with Exodus 16 as tested rules.

**State:** unit tests and the type check pass. Browser tests: see the last CI run, not this page. Counts: PRODUCTION_DASHBOARD.

**Night cycle of 31 December:** The Bread of the Morning can be played. `src/manna/` holds the scene, `src/xr/explore.ts` the shared walker, `src/pages/MannaPage.tsx` the page.

**Next:** item 1 of BACKLOG.

**Known faults**
- The manna scene has VR signs and captions, tried only in an emulator. It has no AR and no third person.
- The people are not photorealistic. Sleeves fold stiffly, and fingers do not close round things.
- No phone or headset has been tested. Pictures are drawn by a processor here.
- The metalworker's handled hammer has no source.
- Nothing has been reviewed by a theologian or a historian.

**Useful to know**
- `?seed=1` repeats a morning. `?opening=a` gives the plain opening. `?quality=full` keeps full detail.
- Voices need Kokoro and Rhubarb (see `tools/voice/record_guide.py`), and people need Blender (`tools/character`). Neither is kept in the repository. If they are missing, fetch them from their GitHub releases or work on something else.
- The shell reaches GitHub, npm and PyPI only. Use web search for research.
- Film making is slow: about one second for each frame.
- Films are made with `tools/capture/record.js`. An uncut playthrough was recorded from commit 0966f668.
