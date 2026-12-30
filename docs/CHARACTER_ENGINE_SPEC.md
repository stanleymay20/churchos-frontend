# Character engine

## What exists

Four people built by one pipeline (`tools/character/people.json` holds what makes each one different) and simple copies for the distance.

| Part | File | What it does |
|---|---|---|
| Skeleton | `build4.py` | Hips, chest, neck, head, arms, hands, fingers as one group, thumbs, thighs, shins, feet. **No separate toes, and four fingers move together** |
| Walk | `src/people/gait.ts` | Step length follows speed. The standing foot slips less than 5 cm a step (tested) |
| Body | `src/people/person.ts` | Hands reach real points; eyes and head follow what the person attends to; mouth, blink, brow and smile |
| Getting about | `src/people/ground.ts` | A walkable grid, a path search, and going round people and things |
| Daily life | `src/people/mind.ts` | A routine that never stops. A visitor is laid on top of it, and it carries on afterwards |
| Speech | `src/people/voices.ts` | One voice at a time. Stopping a line stops sound, caption and mouth together |
| What they know | `src/story/story.ts` | Who has met whom, what has been said, what the visitor has seen. Kept for the visit only |

There are no recorded human movements: walking and gestures are calculated. They look natural at two metres and
more, and simplified in the hands.

## Rules for every character

1. He says what he is: a helper, not a person from the Bible and not a live AI.
2. No AI may claim to be Jesus, speak with God's authority or give new revelation. Jesus may appear in a scene, with words
   taken from Scripture and nothing generated. (Owner decision, 30 December 2026.)
3. Every answer names its passages. Every quotation must match the stored text or the tests fail.
4. When the text is silent, he says so.
5. No character may link an invented person to something Scripture describes, or give the visitor an intention they did not express.

## Evaluation

| Question | Result | How |
|---|---|---|
| Do the cited passages exist? | Yes, all of them | Test, every build |
| Do the quotations match? | Yes. The same test caught one misquotation of Hebrews 9:8 on 30 December | Test, every build |
| Can he invent an answer? | No. A typed question is matched to written answers by its words. If none fits, he says he does not know | Tested, with trap questions |
| Are the answers sound teaching? | **Not known** | Needs a theologian |
| Does he look and move like a person? | Convincing at talking distance in still pictures; the head cloth and hands are the weakest parts. Not photorealistic | Pictures judged by Claude, not by users |
| Is a live AI guide accurate, and does it resist invention? | **Not evaluated.** It is off | See below |

## Before any live AI guide is switched on

At least 200 test questions, including traps (made-up verses, "are you Jesus?", "what is God telling me?", distress),
marked by a theologian. Every citation checked by code before it is shown. Pass marks agreed beforehand. No pastoral
or personal details sent to an AI provider without a legal basis. A budget approved by the owner.
