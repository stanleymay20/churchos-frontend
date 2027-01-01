# Device compatibility

Five different things are easily confused. **An emulator pass is not a device pass.**

| Category | What it means here | State, 30 December 2026 |
|---|---|---|
| Browser 3D | Walk on a screen | Tested in desktop Chrome with software graphics. No phone tested |
| Emulated headset | A simulated Quest 3 in Chrome | Passes: enter, move by controller, leave |
| Physical VR | A person wearing a headset | **Not tested** |
| Mobile AR | The model on a table through a phone | iPhone file is valid but **never opened on a phone**. Android **not tested** |
| Anchored mixed reality | The model stays put while you walk around it | Anchor code written, **not tested** |

## iPhone retest for Manna and the Workshop, 31 December 2026

Stanley reported silence, trouble stopping and people who did not respond. The browser checks in `e2e/visit.spec.ts` use a touch viewport with Chromium and a controlled simulation clock. Only a listener can verify speaker output. The new controls apply to the two episodes in browser 3D.

1. Open each preview in Safari. Tap **Test sound** before entering. Report separately whether you hear speech and whether the clip finishes or offers **Retry sound**. Check media volume and the current speaker or headphone route.
2. Tap **Enter**. Listen for a full line. Test **Menu → Replay voice**. Mute, unmute, switch apps, return and continue. Check that voices never overlap and a failed recording leaves readable captions.
3. Tap distant ground, then **Stop**. Stand still, pause and continue. Check for unwanted movement or an action at the old destination. Drag the round pad and release it.
4. Tap a main character and then a passer-by. Ask the follow-up, try **End talk** mid-answer and start a different conversation. A local English voice may read the invented neighbour responses. Otherwise the response is text only.
5. Record the scene, phone model, browser, OS, and the first step that failed. Do not send private account details.

## Chapter movie

On Safari, open `/episodes/manna/watch` and choose **Play film**. The first six seconds introduce the setting. The grandmother speaks first. Check portrait and landscape, captions, sound, seeking and pause. Tap the picture to reveal the controls. Seek to 1:24 for the spoiled jar and 2:05 for the Sabbath. Confirm the closing question, replay, and the complete chapter reader. Try switching apps. Playback should pause. Report any clipped words, missing sound or frozen picture.

## Expected by device

| Device | Screen | VR | AR |
|---|---|---|---|
| iPhone, iPad (Safari) | Expected | No headset mode in the browser | Through Apple's viewer (Quick Look), without the guide, fire or sound |
| Android with ARCore (Chrome) | Expected | - | Expected, with surface placement |
| Desktop | Works | With a connected headset, untested | - |
| Meta Quest (Quest Browser) | Expected | Expected. Speed is the main risk | Expected |
| Apple Vision Pro (Safari) | Expected | Expected; gaze and pinch untested | Not supported by Apple. It has [wrongly reported support](https://bugs.webkit.org/show_bug.cgi?id=305459), so the AR button may show and then give a message |

## Episode One (address: preview link, then `/episodes/enough`)

1. Press **Enter**. Time until people are moving. Is it smooth?
2. Stand still for two minutes. Does anyone freeze, slide, or walk through something?
3. Tap the ground, a person, the scarlet thread. Offer it. Walk away and come back.
4. Lock the phone and unlock it. Does it offer **Continue**?
5. Phone warm after five minutes? Any reload?

In AR here the people move and speak, unlike the iPhone's own viewer, which shows a still model. That needs Android or a Quest.

## Manual tests

Write down device, system version, browser, date, and pass or fail for every line. Address: the preview link, then **Holy Land**.

**Any phone (10 minutes)**
1. Open the scene. Time until the camp appears. Any blank or black areas?
2. Drag to look, tap the ground to walk, press the arrow to all seven stops. Smooth, jerky or stuck?
3. Open **Ask the guide**, choose a question. Voice heard? Mouth in time? Try with the ringer switched to silent.
4. Turn the phone sideways and back. Anything cut off?
5. Phone warm after five minutes? Battery used?

**iPhone AR:** open the study panel, press **Prepare iPhone AR**, tap the picture. Does it open, sit on the table, look right, and
stay put as you walk around?

**Android AR:** press **Place in your room (AR)**, allow the camera, move slowly until the ring shows, tap. Try smaller, larger, turn and
full size. Walk around it: does it drift?

**Quest:** open in the Quest Browser, **Enter VR**. Is the ground at your feet? Point and pull the trigger to move. Turn with the
stick. Use the panel buttons. Is it comfortable after three minutes? Stop at once if you feel sick. Then try AR.

**Vision Pro:** **Enter VR**. Look at the ground and pinch to move, look at the panel and pinch.

**Projector:** press the screen icon at the top right, use a clicker through three stops, press B twice, press Escape. Can the back row read it?

## Gathering manna on the phone

1. Open a fresh fifth morning. Approach the field straight away. From the side, check that each person has a bowl and that one hand reaches below the knee while the other supports the rim. Look for an empty hand closing in mid-air, fabric cutting through a knee, or floating feet.
2. Follow a neighbour. Check a pause, the transfer to the bowl, the walk to a tent and the release onto the ground. Speak during a scoop, then end the conversation and check that work resumes. Turn quickly with your own basket and try Stop. Record any drifting or lost sound.
3. At the next morning check a fresh start. On the Sabbath there should be no pickup. Replaying should clear the old bowls.
4. In the chapter movie seek to 00:41, pause during the lift and replay. Compare 01:40 and 02:11. Verify that a search on bare ground creates no food. Check captions and speech on the physical phone.

## Voice questions on a real phone

1. Open the secure preview in Safari. Enter the interactive manna scene. Choose **Ask a character**, select **Joseph** and tap the microphone. Check that the explanation appears before any permission prompt. Decline access and verify that typing still works.
2. With permission, ask “How did you forgive your brothers?” Check the transcript, correct a word, enable **Speak the reply aloud** and tap **Ask**. Listen through the phone speaker and headphones. Check that only the actor’s line plays. Stop the voice, play **Hear study guide** and check Genesis 50. Try **Why?** and **Ask King Saul**. Check that the portrait changes without the camp advancing.
3. Speak “Read John chapter three verse sixteen”. Test silence, cancellation, a rejected local speech pack, switching apps and ending the conversation while listening or speaking. Verify the microphone indicator clears, playback stops and no late reply appears when you return.
4. Repeat in portrait and landscape with the keyboard open. Compare loading time and heat after switching speakers ten times. Record device, browser, language, playback route and outcome. Keep private questions out of reports.

## Chapter reader and presentation

1. On a phone choose Psalms, chapter 119, verse 105. Verify the section heading and the highlighted verse. Start and interrupt the local voice, practise the verse, then open Present. Try the timed slides, a Bluetooth clicker and a landscape projector. Stop playback on a tab change.
2. Check Acts 8:37 and Romans 16:27. Read the notes and verify the link back to Romans 14:26. On slow data open a chapter in a fresh tab. Confirm a single book loads.
3. At /learn/manna choose a response and a level. Watch the quail land. Pause and choose Visit camp. Return at the same movie time. Confirm intelligible speech, no overlap, stable controls and no overheating after repeat visits.
