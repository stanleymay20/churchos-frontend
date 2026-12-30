# ScrollXR architecture

One scene runs in the browser, in a headset and in phone AR. There is no app to install.

| Part | File | Job |
|---|---|---|
| Measurements | `src/xr/plan.ts` | Cubits from Exodus, walls and where a visitor can walk |
| World | `src/xr/world.ts` | Builds the court, tent, furnishings, camp and light |
| Assets | `src/xr/assets.ts` | Loads surfaces and terrain |
| Engine | `src/xr/engine.ts` | Camera, movement, touch, VR, AR, iPhone export |
| Guide | `src/xr/guide.ts` | Loads him, moves his mouth, eyes and head |
| Sound | `src/xr/sound.ts` | Wind, fire and voice, placed in space |
| Interface | `src/pages/TabernaclePage.tsx` | Floor plan, study panel, presentation mode |
| Teaching | `src/learning/` | Lesson, studies, review. Works without the scene |

## Episode One

| Part | File |
|---|---|
| The world, routines, meetings, objects, VR and AR | `src/story/engine.ts` |
| Workshop at Sinai | `src/story/workshop.ts` |
| Story rules, tested without 3D | `src/story/story.ts` |
| Who holds what, so nothing is in two places | `src/story/things.ts` |
| Script, voices, mouth timing | `src/data/story.*.json`, `public/audio/morning` |
| Screen | `src/pages/MorningPage.tsx`. No panel is open unless asked for |

To make another episode: a script file, a place, routines for its people, and rules. The people, walking, speech, objects and sound are shared.

A live AI could later choose among written answers, or draft one that code checks for citations, by replacing `answer()` in `story.ts`. It is
off, and stays off until the steps in CHARACTER_ENGINE_SPEC are done.

## Choices

- **Teaching never depends on 3D.** If the scene cannot start, every stop and passage appears as a page.
- **Slower devices** get fewer tents, stones and smoke. If the picture stays below 28 frames a second, sharpness drops
  in steps. `?quality=full` turns that off, for a church projector.
- **Security policy stays strict.** The guide is a zipped file the browser unpacks itself, so WebAssembly is not needed.

## Cost, measured 30 December 2026

At most 187 draw calls and 453,000 triangles a frame on desktop, counting shadows. About 5.4 MB unpacked on first visit;
voice loads on request. **No real frame rate is known**: the test machine has no graphics card. A Quest may struggle
with this triangle count, so test it before adding detail. The first things to cut are the guide's hair and the camp.
