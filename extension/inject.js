/* Runs inside the meeting page. Hands the page a camera track that we can draw on. */
(() => {
if (window.__exeunt) return; window.__exeunt = true;
const { POWERS, K, Engine, Moves, readFace, sound, glyph } = Exeunt;
const cfg = { on: true, armed: false, leave: true, sound: false };
const moves = new Moves(); let port = null, ready = false, cam = null, lastTell = '';
const tell = (type, more = {}) => window.postMessage({ exeunt: 'page', type, ...more }, location.origin);

window.addEventListener('message', e => {
  if (e.source !== window || !e.data || e.data.exeunt !== 'panel') return; const m = e.data;
  if (m.type === 'port') { port = e.ports[0]; port.onmessage = onTracked; }
  if (m.type === 'cfg') { Object.assign(cfg, m.cfg); if (!cfg.armed) { moves.clear(); if (cam?.eng?.phase === 'charge') cam.eng.reset(); } }
  if (m.type === 'fire') cam?.fire(m.k, null, m.enter);
  if (m.type === 'empty') cam && (cam.emptyUntil = performance.now() + 900);
  if (m.type === 'hello') { tell('powers', { powers: POWERS.map(({ name, how }, i) => ({ name, how, glyph: glyph(i) })) }); tell('camera', { live: !!cam }); }
});
function onTracked({ data }) {
  if (data.ready) { ready = true; tell('ready'); return; }
  if (data.failed) { tell('failed', { why: data.failed }); return; }
  if ('map' in data) { if (cam) { cam.filling = false; cam.eng?.setMap(data.map); } return; }
  if (data.room) { if (cam) cam.saved = data.room; return; }
  cam?.tracked(data);
}

class Camera {
  constructor(src) {
    this.src = src; this.open = 0; this.pend = null; this.id = 0; this.sent = 0; this.eng = null; this.emptyUntil = 0;
    this.gen = new MediaStreamTrackGenerator({ kind: 'video' }); this.reader = new MediaStreamTrackProcessor({ track: src }).readable.getReader(); this.writer = this.gen.writable.getWriter();
    const tracks = this.tracks = new Set(); src.addEventListener('ended', () => tracks.forEach(t => t.dispatchEvent(new Event('ended'))));
    this.track = this.dress(this.gen); this.pump();
  }
  /** Make our track answer like the real camera would, and only stop the camera when every copy has stopped. */
  dress(t) {
    const src = this.src, me = this, stop = t.stop.bind(t), clone = t.clone.bind(t); let done = false; this.tracks.add(t);
    const own = { getSettings: () => src.getSettings(), getCapabilities: () => src.getCapabilities(), getConstraints: () => src.getConstraints(), applyConstraints: c => src.applyConstraints(c), clone: () => me.dress(clone()),
      stop: () => { if (done) return; done = true; stop(); me.tracks.delete(t); if (!me.tracks.size) me.end(); } };
    for (const [k, value] of Object.entries(own)) Object.defineProperty(t, k, { value, configurable: true, writable: true });
    Object.defineProperty(t, 'label', { get: () => src.label, configurable: true });
    return t;
  }
  end() { this.over = true; this.src.stop(); this.drop(); if (cam === this) { cam = null; tell('camera', { live: false }); } }
  drop() { this.pend?.bmp.close(); this.pend = null; }
  async pump() {
    for (;;) {
      let r; try { r = await this.reader.read(); } catch { break; } if (r.done || this.over) { r.value?.close(); break; }
      let f = r.value;
      try { f = await this.frame(f); } catch (e) { console.warn('[Exeunt]', e); this.eng = null; }
      try { await this.writer.ready; await this.writer.write(f); } catch { try { f.close(); } catch {} break; }
    }
  }
  async frame(f) {
    const now = performance.now(), busy = this.eng && this.eng.phase !== 'here';
    if (this.pend && now - this.sent > 4000) this.drop();
    const gap = busy || cfg.armed ? 0 : now < this.emptyUntil ? 60 : 400;
    if (cfg.on && port && ready && !this.pend && now - this.sent >= gap && this.eng?.phase !== 'gone') {
      const w = f.displayWidth, h = f.displayHeight, id = ++this.id; this.sent = now;
      const [bmp, small, big] = await Promise.all([createImageBitmap(f), createImageBitmap(f, { resizeWidth: 256, resizeHeight: 144 }), cfg.armed || (busy && this.k === K.beam) ? createImageBitmap(f, { resizeWidth: 640, resizeHeight: Math.round(640 * h / w) }) : null]);
      this.pend = { id, bmp, w, h }; port.postMessage({ id, small, big }, big ? [small, big] : [small]);
    }
    if (!busy) return f;
    const phase = this.eng.render(now);
    if (phase === 'gone' && !this.goneAt) { this.goneAt = now; }
    if (this.goneAt && now - this.goneAt > 1000 && !this.after) {
      this.after = true;
      if (cfg.leave) tell('leave'); else { const k = this.k; if (cfg.sound) sound(k, true); this.eng.enter(k, now, true); this.goneAt = 0; }
    }
    if (phase === 'here') { this.goneAt = 0; this.after = false; return f; }
    const out = new VideoFrame(this.eng.canvas, { timestamp: f.timestamp, duration: f.duration ?? undefined, alpha: 'discard' }); f.close(); return out;
  }
  begin() {
    const e = this.eng = new Engine(new OffscreenCanvas(16, 16)); let t;
    e.onclean = ok => { tell('room', { ok }); clearTimeout(t); if (ok) t = setTimeout(async () => { const b = await e.photo(); if (b) port.postMessage({ save: b, cam: this.src.label }); }, 700); };
    port.postMessage({ load: this.src.label });
  }
  /** Keeps the picture of the room behind you ready. */
  room(now) {
    const e = this.eng; if (this.saved) { const ok = e.restore(this.saved); this.saved.close(); this.saved = null; if (ok) tell('room', { ok: true, saved: true }); }
    if (now - (this.looked || 0) < 1200 || this.filling) return; this.looked = now; const job = e.survey(); if (job) { this.filling = true; port.postMessage({ fill: job }, [job.rgba.buffer]); }
  }
  tracked(d) {
    const p = this.pend; if (!p || p.id !== d.id) return; this.pend = null;
    try {
      if (d.mask) { if (!this.eng) this.begin(); this.eng.frame(p.bmp, p.w, p.h, d.mask); if (performance.now() < this.emptyUntil) this.eng.learn(true); else this.eng.learn(false, .3); this.room(performance.now()); }
    } finally { p.bmp.close(); }
    const e = this.eng, asp = p.w / p.h, face = readFace(d.face, asp); if (!e) return;
    if (e.phase === 'leaving' && this.k === K.beam && face) e.follow({ eyes: face.eyes, look: face.look }); // the beams go where you look
    if (!cfg.armed || (e.phase !== 'here' && e.phase !== 'charge')) return;
    const m = moves.step(d.hands || [], face, asp, performance.now());
    const s = m.k + ':' + Math.round(m.c * 20); if (s !== lastTell) { lastTell = s; tell('hold', { k: m.k, p: m.c }); }
    if (m.fire) return this.fire(m.k, m.live);
    e.charge(m.k, m.c); if (m.k >= 0 && m.live) e.follow(m.live);
  }
  fire(k, live, enter) {
    if (!this.eng || !POWERS[k]) return tell('notready'); const now = performance.now(); this.k = k;
    if (enter ? this.eng.enter(k, now) : this.eng.exit(k, now, live)) { this.goneAt = 0; this.after = false; cfg.armed = false; moves.clear(); if (cfg.sound) sound(k, enter); tell('fired', { k, enter: !!enter }); }
  }
}
const real = MediaDevices.prototype.getUserMedia;
MediaDevices.prototype.getUserMedia = async function (c) {
  const s = await real.call(this, c), v = s.getVideoTracks()[0];
  if (!v || !cfg.on || typeof MediaStreamTrackGenerator === 'undefined' || typeof MediaStreamTrackProcessor === 'undefined') return s;
  try { const next = new Camera(v); cam = next; tell('camera', { live: true }); return new MediaStream([next.track, ...s.getAudioTracks()]); }
  catch (e) { console.warn('[Exeunt] using the plain camera:', e); return s; }
};
})();
