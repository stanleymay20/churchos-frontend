# Genesis to Revelation

The scope is every chapter and verse of the 66-book World English Bible used by this project. Scripture access, guided studies, films and 3D production have separate completion criteria. Never describe a related scene or a verse slideshow as a movie of an entire chapter.

## Canonical production sequence

Follow `sequence` in `/chapters/coverage.json` from 1 to 1,189. Genesis 1 is the active draft. Genesis 2 follows, beginning with the seventh day. Keep the existing Exodus prototypes accessible. The featured places in `src/data/registry.ts` are only a selection of passages. The order follows the books in this edition, rather than a reconstruction of historical chronology.

### Episode 001 · In the beginning

The home page, Bible path and Genesis 1 reader open the same narrated 3D sequence. Direct links use `/bible/genesis/1/27?mode=watch` or `?mode=explore` with the desired verse. Timed silent playback is independent of the narration. The section menu and verse slider pause before moving. Play resumes within the current line. Switching activities returns to the selected verse. Continue from verse 31 to Genesis 2:1. The audio is a synthetic reading of the text, with no personification of the speaker of divine words.

| Verses | Visible treatment | Question for review |
|---|---|---|
| 1–2 | Dark water, no visible deity | How does the opening set the scene? |
| 3–5 | Light and dark without a solar disc | How does the account distinguish light from the later lights? |
| 6–8 | Sky, clouds and water | Which details are imagined? |
| 9–13 | Coastline, then vegetation | Where does seed appear again? |
| 14–19 | Day, night, stars and lights | What purposes does the text describe? |
| 20–23 | Birds and sea creatures | Who receives a blessing? |
| 24–26 | Land animals | What changes in verse 26? |
| 27–31 | Human figures, provision and the sixth day | How might dignity and care shape the way we treat one another? |

Every verse has its own caption and audio cue. A shared shot across several verses is an illustration, not a reconstruction of every detail. The guide and family discussion are drafts. No duration of creation, species, clothing, geography or physical model of the cosmos is asserted. The VR view uses the landscape and a reading panel. AR offers the verse panel only. Full room interaction and physical-device validation are pending.

The chapter uses `src/creation/chapter.ts`, `landscape.ts`, `audio.ts` and `cues.json`. To regenerate the original speech track, use the generated WEB chapter files and run `python3 scripts/creation-audio.py` with FFmpeg and Flite SLT. The script normalises typographic punctuation for speech and records sample-based offsets. The build checks hashes of the text and MP3, verse count and ordered cue starts. Verify pronunciations, drift and audibility separately. This file is a narrated 3D draft and has no separate rendered movie.

## One experience across the whole Bible

Every book, chapter and verse from Genesis to Revelation is in scope for **every** activity. Finish the experience at verse level. A book link, a reusable screen, a discussion prompt or a single scene for a whole book cannot close an editorial task. The pinned 66-book WEB edition sets the initial chapter and verse boundaries. Preserve manuscript notes, headings and alternate addresses.

The reader offers the same nine activities throughout. A selected verse stays selected when opening an activity. The shared controls use the chapter from its beginning when no verse is selected.

| Activity | Available throughout | What needs separate production or verification |
|---|---|---|
| Read | Direct chapter and verse links, headings, publisher notes and alternate addresses | Review any further edition independently |
| Listen | Start at a verse, continue, stop and see a failure message | Requires a local English voice. Verify audio on physical devices |
| Memorise | Hide, recite and reveal a selected line | Personal review schedules and authored memory plans |
| Present | Class display, manual navigation, timed pages and device narration | Check a real projector and clicker |
| Watch | Timed Scripture reading on an original 3D terrace with a moving camera and reduced-motion support | Author the chapter as a directed film with every verse accounted for |
| Explore | Orbit the book, approach it and move between verses. Where WebXR is available, read inside the terrace in VR or on a transparent-background verse panel in AR | Reconstruct the relevant world, people, actions and objects. Real hardware, spatial anchoring and full room interaction remain open |
| Ask | Read the selection, search within the chapter and request surrounding verses by typing or supported dictation. Existing scripted character comparisons and the study guide remain available | Author era-specific character answers, record their basis and test natural follow-up. No universal in-character answer service |
| Study | Discover the missing word, understand nearby text, deepen with a book-specific question and examine the source | Write and review individual explanations, historical evidence, quizzes and teaching notes |
| Apply | Reflect, discuss or act privately with an optional prayer prompt | Write context-sensitive choices and consequences where appropriate. Separate what happened from any imagined branch |

Test links include `/bible/genesis/1/1?mode=watch`, `/bible/psalms/119/105?mode=explore`, `/bible/john/3/16?mode=ask`, `/bible/romans/12/2?mode=study` and `/bible/revelation/22/21?mode=apply`. The headset buttons appear in Explore when the browser reports support. Select advances and squeeze goes back. Use system controls to exit. A browser without WebGL retains the text and narration controls.

The register distinguishes `sharedModes` and `lastAddress` from the source boundary `last` and the authored flags `film`, `study` and `relatedScenes`. The flags describe related work, with no implication that every verse has been adapted. Track an explicit reference range, treatment, source, review and test evidence for each future adaptation. Keep uncovered verses open until accounted for. The shared terrace never counts as a historical scene.

## What to open

- `/bible` provides the book, chapter and verse picker in canonical order. Try `1 John 4:8`, `Psalm 119:105` and `Revelation 22:21`.
- `/bible/exodus/16` contains links to the film, walk, conversation and four-level study. Choose a verse number to share the URL, practise recall, play from the selection or open the associated film segment. Segments cover themes and can include summaries or inferred details.
- **Present chapter** or **Present** opens a large-text reader. Arrow keys, Page Up and Page Down, touch buttons and timed progression are available. Narration uses a local English browser voice if supported. Timed progression works without speech. Automatic continuation skips notes. A visitor can choose an edition note directly and hear its label before the text. Close the dialog or leave the page to stop playback.
- `/learn/manna` begins with an imagined modern dilemma. Each of four levels has an observation, a passage, a comprehension check with correction, family discussion, application and prayer. A contemporary household’s choices do not rewrite Exodus.
- Pause the film and choose **Visit camp** to enter a fresh interactive visit. **Return to film** carries the elapsed seconds and requires a tap to resume. The interactive state does not become part of the film. The quail landing at 15.5 seconds uses original rigged shapes and deterministic motion. The birds’ appearance, numbers and flight paths are imagined.
- `/chapters/coverage.json` lists chapter routes, main-text counts, exceptions, the Exodus 16 study and movie, and related 3D experiences. The available settings include Creation, the manna camp, the workshop and the Tabernacle. Most chapters have no authored production yet.

## Text audit

The build reads the pinned public-domain `world-english-bible@1.0.1` package. `src/bible/books.json` follows its verse-count table. `scripts/reading-index.js` validates chapter boundaries, preserves verse sections and keeps 138 Psalm headings at the next non-blank section. The 66 individual book files support lighter mobile reading. The full index stays available to the conversation search. Only generated files are served. Do not edit them directly.

There are 1,189 chapters, 31,103 numbered source positions and 31,098 non-empty main-text verses. These are counts of this edition. Four blank positions have alternate manuscript readings extracted separately from the publisher’s World English Bible Updated notes. The fifth position introduces a numbering difference. Do not add these to the main text or count alternate addresses as extra verses.

| Position | Publisher note |
|---|---|
| Luke 17:36 | [Luke 17](https://ebible.org/engwebp/LUK17.htm) |
| Acts 8:37 | [Acts 8](https://ebible.org/engwebp/ACT08.htm) |
| Acts 15:34 | [Acts 15](https://ebible.org/engwebp/ACT15.htm) |
| Acts 24:7 | [Acts 24](https://ebible.org/engwebp/ACT24.htm) |
| Romans 16:25–27 | [Romans 16](https://ebible.org/engwebp/ROM16.htm) explains the corresponding Romans 14:24–26 text. The reader accepts either address. |

## Continuing production

Keep every book reachable independently of its film status. Develop films, 3D scenes, conversations, lessons and applications in the canonical chapter order. Track which verses are shown, summarised, discussed or absent. For poetry, genealogy, law and letters choose an appropriate presentation and label creative reconstruction. A film requires an authored sequence with direction, sound, captions, controls and tested continuity. A complete chapter adaptation requires a verse-by-verse editorial review. The family study awaits theological review. Device and classroom tests remain open.

To validate changes, run the type check, scripture check, dashboard check, unit tests, production build and the creation, ux, chapters, film and microphone Playwright specs. The source and navigation checks catch missing text and broken references. They cannot establish the accuracy of a reconstruction, an interpretation, a physical microphone or a device’s speaker.
