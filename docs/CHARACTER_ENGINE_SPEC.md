# Character engine

## What exists

The Tabernacle guide: a realistic adult man, invented, with nine written answers, a recorded computer voice, matching mouth
shapes, blinking, breathing and eye contact. The words, voice and references all come from one file,
`src/data/guide.tabernacle.json`. A new guide needs a model with the same expression names, a lines file and
`tools/voice/record_guide.py`.

## Rules for every character

1. He says what he is: a helper, not a person from the Bible and not a live AI.
2. No AI may claim to be Jesus, speak with God's authority or give new revelation. Jesus may appear in a scene, with words
   taken from Scripture and nothing generated. (Owner decision, 30 December 2026.)
3. Every answer names its passages. Every quotation must match the stored text or the tests fail.
4. When the text is silent, he says so.

## Evaluation

| Question | Result | How |
|---|---|---|
| Do the cited passages exist? | Yes, all of them | Test, every build |
| Do the quotations match? | Yes. The same test caught one misquotation of Hebrews 9:8 on 30 December | Test, every build |
| Can he invent an answer? | No. He has only written answers | By design |
| Are the answers sound teaching? | **Not known** | Needs a theologian |
| Does he look and move like a person? | Convincing at talking distance in still pictures; the head cloth and hands are the weakest parts. Not photorealistic | Pictures judged by Claude, not by users |
| Is a live AI guide accurate, and does it resist invention? | **Not evaluated.** It is off | See below |

## Before any live AI guide is switched on

At least 200 test questions, including traps (made-up verses, "are you Jesus?", "what is God telling me?", distress),
marked by a theologian. Every citation checked by code before it is shown. Pass marks agreed beforehand. No pastoral
or personal details sent to an AI provider without a legal basis. A budget approved by the owner.
