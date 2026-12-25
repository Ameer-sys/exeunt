# Exeunt

Twelve hand signs, twelve ways to vanish from a video call. A Chrome extension for Google Meet, with a live demo you can try on your own webcam.

**Live demo:** https://ameer-sys.github.io/exeunt/

![Four of the exits](preview.jpg)

## The exits

| Power | Sign | What happens |
| --- | --- | --- |
| Ink Fist | Fist | Brush strokes circle you, you turn to ink and run off the page |
| Paper Crane | Triangle with both hands | You fold into a paper crane and fly off |
| Gravity Well | OK sign | A black hole opens at your fingertips |
| Dead Channel | Thumbs down | You switch off like an old television |
| Breakaway | One finger up | You crack like glass and fall |
| Stormcall | One open palm | Three lightning strikes |
| High Tide | Both open palms | The sea rises over you |
| Kaleidoscope | Shaka | You break into butterflies |
| Cinder | Rock sign | You burn away from the feet up |
| Block Drop | Peace sign | You turn to blocks and collapse |
| Constellation | Three fingers up | You become stars and join up |
| Cold Snap | Both fists | You freeze and shatter |

Every exit also plays in reverse, as an entrance.

## Install

1. Download [`exeunt-extension.zip`](exeunt-extension.zip) and unpack it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Join a Google Meet with your camera on. The green panel appears top left.

Press **Arm** (`Alt+Shift+A`), then hold a sign for about a second. `Alt+Shift+1` to `=` fires a power directly. Shift-click a power to appear with it.

For the cleanest exit, press **Learn my empty room** once and step out of frame. Without it, the background behind you is guessed from what the camera has seen.

## How it works

- `inject.js` wraps `getUserMedia`, reads camera frames with `MediaStreamTrackProcessor` and returns a track it can draw on. Frames pass through untouched until a power fires.
- `tracker.html` is a hidden extension frame that runs MediaPipe hand landmarks and person segmentation, so the meeting page's security policy never blocks it.
- `engine.js` renders the exits in WebGL2: one scene shader, a shard mesh, GPU particles and bloom. Each frame is drawn with the mask measured on that same frame, so edges stay tight while you move.
- Every effect is a function of time only, which is why it can run backwards.
- The website imports the same engine and tracker files.

Everything runs on your computer. No frame leaves it except as your normal camera feed.

## Status

Tested in Chrome against a local page that copies a meeting's security headers, with a recorded camera feed. Microsoft Teams on the web is enabled but untested.

## Credits

The idea of leaving a call with a superpower comes from a [reel by rajhere.in](https://www.instagram.com/reel/DhXn3MwsPse/). The powers, code and artwork here are original. Tracking uses [MediaPipe](https://github.com/google-ai-edge/mediapipe) and its models (Apache 2.0, licence in `extension/vendor`).
