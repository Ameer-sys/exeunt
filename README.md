# Exeunt

Eight superpowers for your video calls, fired by your eyes, hands and punches. A Chrome extension for Google Meet, with a live demo you can try on your own webcam.

**Live demo:** https://ameer-sys.github.io/exeunt/

![Four of the powers](preview.jpg)

## The powers

| Power | Move | What happens |
| --- | --- | --- |
| Floodlight | Hold an OK sign, then look around | Beams fire from your eyes and follow your head until you burn into light |
| Lift Off | Raise a fist above your head | The floor blows and you launch out of frame |
| Slipstream | Swipe an open hand sideways | You leave at speed, with streaks and afterimages behind you |
| Nova | Hold both palms up | Energy charges between your hands, then detonates |
| Mind Quake | Put a hand on each side of your head | The room breaks into floating slabs and you rise out of it |
| Side Door | Draw a line down with one finger | A door opens in mid-air and you leave through it |
| Split | Hold a peace sign | Copies of you fan out, then blink away one by one |
| Ink Fist | Throw three punches | Each punch paints a stroke along its path, and the third washes you out |

Every power charges while you hold the move, and also plays in reverse as an entrance.

## Install

1. Download [`exeunt-extension.zip`](exeunt-extension.zip) and unpack it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Join a Google Meet with your camera on. The green panel appears top left.

Press **Arm** (`Alt+Shift+A`), then make a move. `Alt+Shift+1` to `8` fires a power directly. Shift-click a power to appear with it. To learn the moves, open the live demo, turn on your camera and pick a power: it shows the move and listens for that one only.

**Do this once:** step out of frame for two seconds. Exeunt notices the empty room, saves a picture of it on your computer and uses it in later calls, matched to the current light. If the camera moves, it drops the picture and asks again. Until it has one, the whole background eases into a soft blur as you vanish, so there is no outline of you left behind.

## How it works

- `inject.js` wraps `getUserMedia`, reads camera frames with `MediaStreamTrackProcessor` and returns a track it can draw on. Frames pass through untouched until a power fires.
- `tracker.html` is a hidden extension frame that runs MediaPipe face landmarks, hand landmarks and person segmentation, so the meeting page's security policy never blocks it.
- `engine.js` reads the moves (holds, swipes, punches, a drawn line) and renders the powers in WebGL2: one scene shader, a slab mesh for the room, GPU particles and bloom. Eye, gaze and hand positions feed the shaders live. Each frame is drawn with the mask measured on that same frame, so edges stay tight while you move.
- `inpaint.js` estimates the hidden part of the room in a worker (multi-scale PatchMatch) until a clean picture exists.
- Every effect is a function of time only, which is why it can run backwards.
- The website imports the same engine and tracker files.

Everything runs on your computer. No frame leaves it except as your normal camera feed.

## Status

Tested in Chrome against a local page that copies a meeting's security headers, with a recorded camera feed. Microsoft Teams on the web is enabled but untested.

The first version, twelve hand-sign exits, is on the [`v1-dissolves`](../../tree/v1-dissolves) branch.

## Credits

The idea of leaving a call with a superpower comes from a [reel by rajhere.in](https://www.instagram.com/reel/DhXn3MwsPse/). The powers, code and artwork here are original. Tracking uses [MediaPipe](https://github.com/google-ai-edge/mediapipe) and its models (Apache 2.0, licence in `extension/vendor`).
