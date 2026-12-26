/* Face, hand and person tracking. Everything runs on this computer; nothing is uploaded. */
import { FaceLandmarker, HandLandmarker, ImageSegmenter } from './vendor/vision_bundle.mjs';
const at = f => new URL('./vendor/' + f, import.meta.url).href;
const files = { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') };
export class Vision {
  async load(prefer = 'GPU') {
    const make = async (C, model, extra) => {
      let err; for (const delegate of prefer === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) try { return await C.createFromOptions(files, { baseOptions: { modelAssetPath: at(model), delegate }, runningMode: 'VIDEO', ...extra }); } catch (e) { err = e; }
      throw err;
    };
    this.seg = await make(ImageSegmenter, 'selfie_segmentation_landscape.tflite', { outputConfidenceMasks: true, outputCategoryMask: false });
    this.hands = await make(HandLandmarker, 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: .55, minTrackingConfidence: .5 });
    this.face = await make(FaceLandmarker, 'face_landmarker.task', { numFaces: 1 });
    this.last = 0; this.filler = new Worker(new URL('./inpaint.js', import.meta.url)); return this;
  }
  /** Works out the hidden part of the room in the background. Resolves with a map for Engine.setMap. */
  fill(job) { return new Promise(ok => { this.filler.onmessage = e => ok(e.data); this.filler.onerror = () => ok(null); this.filler.postMessage(job); }); }
  /** big: frame for the hands, small: 256x144 copy for the person mask */
  run(big, small, track) {
    const ts = this.last = Math.max(this.last + 1, Math.round(performance.now())); const out = { hands: [], face: null, mask: null };
    if (small) { const r = this.seg.segmentForVideo(small, ts), m = r.confidenceMasks[r.confidenceMasks.length - 1], f = m.getAsFloat32Array(), d = new Uint8Array(f.length); for (let i = 0; i < f.length; i++) d[i] = f[i] * 255; out.mask = { data: d, w: m.width, h: m.height }; r.close?.(); }
    if (track && big) {
      out.hands = this.hands.detectForVideo(big, ts).landmarks.map(h => h.map(p => ({ x: p.x, y: p.y, z: p.z })));
      const f = this.face.detectForVideo(big, ts).faceLandmarks[0]; if (f) out.face = f.map(p => ({ x: p.x, y: p.y }));
    }
    return out;
  }
}
