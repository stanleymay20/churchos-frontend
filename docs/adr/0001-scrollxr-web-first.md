# ADR 0001: ScrollXR starts on the web, with three.js and WebXR

**Status:** proposed, for Stanley's approval.

## Decision

Build ScrollXR as a web layer (three.js, WebXR) inside the existing React app. Keep each scene's content in the
engine-neutral `Experience` schema in `src/learning/types.ts`, so another engine can use it later.

## Why

| | three.js and WebXR | Unity XR | Unreal Engine |
|---|---|---|---|
| Opens from a link, no install | Yes | No | No |
| Works for people without a headset | Yes | Separate builds | Separate builds |
| Reuses the current app | Yes | No | No |
| Photorealistic people | Limited | Better | Best |
| Cost now | None | Licence terms to check | Licence terms to check |

A church can open a link on a projector today. iPhone Safari does not offer WebXR sessions, so iPhones get the 3D
scene plus an exported model for Apple's AR viewer.

## Cost of this choice

Photorealistic, talking people are not realistic in a phone browser with this approach. That requirement stays open.
Decide it with a separate prototype before committing to Unreal, Unity or a hosted avatar service.

## Adding a scene

1. Write an `Experience`: passages, stations with their basis, lesson, questions.
2. Write its plan file with measurements and sources, then its world builder.
3. Add references to `scripts/extract-scripture.js`.
4. Have it reviewed before removing the draft label.
