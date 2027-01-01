# Genesis to Revelation

The scope is every chapter and verse of the 66-book World English Bible used by this project. Scripture access, guided studies, films and 3D production have separate completion criteria. Never describe a related scene or a verse slideshow as a movie of an entire chapter.

## What to open

- `/bible` provides the book, chapter and verse picker in canonical order. Try `1 John 4:8`, `Psalm 119:105` and `Revelation 22:21`.
- `/bible/exodus/16` contains links to the film, walk, conversation and four-level study. Choose a verse number to share the URL, practise recall, play from the selection or open the associated film segment. Segments cover themes and can include summaries or inferred details.
- **Present chapter** or **Present** opens a large-text reader. Arrow keys, Page Up and Page Down, touch buttons and timed progression are available. Narration uses a local English browser voice if supported. Timed progression works without speech. Both modes play the main text only. Close the dialog or leave the page to stop playback.
- `/learn/manna` begins with an imagined modern dilemma. Each of four levels has an observation, a passage, a comprehension check with correction, family discussion, application and prayer. A contemporary household’s choices do not rewrite Exodus.
- Pause the film and choose **Visit camp** to enter a fresh interactive visit. **Return to film** carries the elapsed seconds and requires a tap to resume. The interactive state does not become part of the film. The quail landing at 15.5 seconds uses original rigged shapes and deterministic motion. The birds’ appearance, numbers and flight paths are imagined.
- `/chapters/coverage.json` lists chapter routes, main-text counts, exceptions, the Exodus 16 study and movie, and related 3D experiences. The three immersive settings remain the manna camp, the workshop and the Tabernacle. Most chapters have no authored production yet.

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

Keep every book reachable independently of its film status. Develop films, 3D scenes, conversations, lessons and applications in chapter order or agreed story groups. Track which verses are shown, summarised, discussed or absent. For poetry, genealogy, law and letters choose an appropriate presentation and label creative reconstruction. A film requires an authored sequence with direction, sound, captions, controls and tested continuity. A complete chapter adaptation requires a verse-by-verse editorial review. The family study awaits theological review. Device and classroom tests remain open.

To validate changes, run the type check, scripture check, dashboard check, unit tests, production build and the chapters, film and microphone Playwright specs. The source and navigation checks catch missing text and broken references. They cannot establish the accuracy of a reconstruction, an interpretation, a physical microphone or a device’s speaker.
