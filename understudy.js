/* The understudy: a drawn stand-in who performs every move. Returns the frame, its exact mask and the live positions. */
const HAND = (up, thumb) => { const o = [['M19 29h10v9H19z', 9]], X = [17.2, 22, 26.8, 31.4], Y = [9, 6, 8, 13]; up.forEach((u, i) => o.push([`M${X[i]} 27V${u ? Y[i] : 21.5}`, 4.2])); if (thumb) o.push(['M17 36L8 26', 4.4]); return o; };
const HANDS = { fist: HAND([0, 0, 0, 0]), one: HAND([1, 0, 0, 0]), palm: HAND([1, 1, 1, 1], 1), v: [...HAND([0, 0, 0, 0]), ['M18 27L12.5 8M22.5 27L27.5 6', 4.2]], ok: [['M22 29h8v9h-8z', 9], ['M23.5 27V7M28 27V9M32.4 27V14', 4.2], ['M19 32C10 32 7 26 10 21.5S19 18 19 25', 4]] };
const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, mix = (a, b, v) => a + (b - a) * v;
/** what the arms do, ms after the start. fire = when the power goes off. */
const PLAY = {
  beam: { fire: 1500, at: ms => [['ok', 930, mix(760, 440, ease(ms / 400))]] },
  lift: { fire: 1400, at: ms => [['fist', mix(900, 850, ease((ms - 200) / 500)), mix(780, 92, ease(ms / 700))]] },
  slip: { fire: 1150, at: ms => [['palm', mix(1010, 330, ease((ms - 800) / 330)), mix(780, 440, ease(ms / 450))]] },
  nova: { fire: 1900, at: ms => { const y = mix(780, 480, ease(ms / 400)), j = Math.sin(ms * .06) * 3 * ease((ms - 500) / 900); return [['palm', 470 + j, y, true], ['palm', 790 - j, y]]; } },
  quake: { fire: 1700, at: ms => { const y = mix(780, 290, ease(ms / 500)), j = Math.sin(ms * .07) * 2; return [['palm', 440 + j, y, true], ['palm', 820 - j, y]]; } },
  door: { fire: 1650, at: ms => [['one', 1010, ms < 600 ? mix(780, 210, ease(ms / 450)) : mix(210, 480, ease((ms - 650) / 950))]] },
  split: { fire: 1400, at: ms => [['v', 930, mix(760, 440, ease(ms / 400))]] },
  ink: { fire: 1750, hits: [650, 1150, 1650], at: ms => { const go = (a) => Math.max(0, 1 - Math.abs(ms - a) / 150), p = [[660, 420], [560, 330], [700, 250]]; let x = 940, y = mix(780, 500, ease(ms / 350)); [650, 1150, 1650].forEach((a, i) => { const g = ease(go(a)); x = mix(x, p[i][0], g); y = mix(y, p[i][1], g); }); return [['fist', x, y]]; } },
};
export class Understudy {
  constructor(w = 1280, h = 720) { this.w = w; this.h = h; this.c = Object.assign(document.createElement('canvas'), { width: w, height: h }); this.m = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }); this.room = Object.assign(document.createElement('canvas'), { width: w, height: h }); this.x = this.c.getContext('2d'); this.mx = this.m.getContext('2d', { willReadFrequently: true }); this.drawRoom(); this.k = -1; this.ms = 0; this.look = [0, 0]; }
  drawRoom() {
    const x = this.room.getContext('2d'), g = x.createLinearGradient(0, 0, 1280, 720); g.addColorStop(0, '#d9c9ae'); g.addColorStop(1, '#a98f74'); x.fillStyle = g; x.fillRect(0, 0, 1280, 720);
    const wd = x.createLinearGradient(0, 90, 0, 400); wd.addColorStop(0, '#7fb2cf'); wd.addColorStop(1, '#e9d6b4'); x.fillStyle = '#f3ece0'; x.fillRect(70, 70, 300, 360); x.fillStyle = wd; x.fillRect(86, 86, 268, 328); x.fillStyle = '#5d8a76'; x.beginPath(); x.moveTo(86, 414); x.lineTo(86, 340); x.quadraticCurveTo(170, 290, 240, 345); x.quadraticCurveTo(300, 310, 354, 350); x.lineTo(354, 414); x.fill(); x.fillStyle = '#f3ece0'; x.fillRect(214, 86, 12, 328); x.fillRect(86, 240, 268, 12);
    x.fillStyle = '#6d4a33'; for (const y of [150, 290, 430]) x.fillRect(900, y, 330, 14);
    const cs = ['#b5483a', '#2f6b5b', '#d9a441', '#34506e', '#efe4cf', '#7b3f58', '#4c7f8c']; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const y of [150, 290, 430]) { let bx = 910; while (bx < 1190) { const w = 14 + r() * 20, h = 62 + r() * 42; if (r() > .12) { x.fillStyle = cs[r() * 7 | 0]; x.fillRect(bx, y - h, w, h); x.fillStyle = '#ffffff40'; x.fillRect(bx + 3, y - h + 12, w - 6, 4); } bx += w + 2; } }
    x.fillStyle = '#c56b45'; x.fillRect(935, 610, 90, 110); x.fillStyle = '#3f7a55'; for (let i = 0; i < 9; i++) { x.save(); x.translate(980, 615); x.rotate((i - 4) * .3); x.beginPath(); x.ellipse(0, -78, 15, 78, 0, 0, 7); x.fill(); x.restore(); }
    const v = x.createRadialGradient(560, 300, 150, 640, 380, 850); v.addColorStop(0, '#fff3d822'); v.addColorStop(1, '#2a1a1066'); x.fillStyle = v; x.fillRect(0, 0, 1280, 720);
  }
  person(x, t, flat) {
    const F = c => { x.fillStyle = flat ? '#fff' : c; }, S = (c, w) => { x.strokeStyle = flat ? '#fff' : c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; };
    const br = Math.sin(t * 1.6) * 4, hx = Math.sin(t * .7) * 9, lx = this.look[0] * 26, ly = this.look[1] * 20, skin = '#a9714b', sk2 = '#8d5a3a', hood = '#1f7d5c', hd2 = '#17634a';
    F(hood); x.beginPath(); x.moveTo(340, 730); x.bezierCurveTo(345, 560, 390, 485, 520, 455 + br); x.lineTo(740, 455 + br); x.bezierCurveTo(870, 485, 915, 560, 925, 730); x.fill();
    F(hd2); x.beginPath(); x.ellipse(630, 462 + br, 128, 50, 0, 0, 7); x.fill(); F(sk2); x.fillRect(585, 380, 90, 92); x.beginPath(); x.ellipse(630, 470 + br * .5, 48, 24, 0, 0, 7); x.fill();
    if (!flat) { S('#e9f1ea', 5); x.beginPath(); x.moveTo(580, 500 + br); x.lineTo(576, 585 + br); x.moveTo(680, 500 + br); x.lineTo(686, 575 + br); x.stroke(); S('#17634a', 5); x.beginPath(); x.moveTo(445, 730); x.quadraticCurveTo(440, 640, 455, 590); x.moveTo(830, 730); x.quadraticCurveTo(836, 640, 818, 590); x.stroke(); }
    x.save(); x.translate(630 + hx, 285 + br); x.rotate(hx * .004); F('#1d1512'); x.beginPath(); x.ellipse(0, -36, 122, 112, 0, 0, 7); x.fill(); F(skin); x.beginPath(); x.ellipse(-104, 18, 17, 27, 0, 0, 7); x.ellipse(104, 18, 17, 27, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-100, -30); x.bezierCurveTo(-104, 95, -52, 134, 0, 134); x.bezierCurveTo(52, 134, 104, 95, 100, -30); x.quadraticCurveTo(0, -84, -100, -30); x.fill();
    if (!flat) { x.save(); x.translate(lx, ly); const bl = (t % 4.1) < .13 ? .1 : 1; x.fillStyle = '#1d1512'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 40, 14, 8.5, 11 * bl, 0, 0, 7); x.fill(); } S('#1d1512', 8); x.beginPath(); x.moveTo(-58, -16); x.quadraticCurveTo(-40, -26, -22, -17); x.moveTo(22, -17); x.quadraticCurveTo(40, -26, 58, -16); x.stroke(); S(sk2, 6); x.beginPath(); x.moveTo(2, 22); x.quadraticCurveTo(12, 50, -4, 54); x.stroke(); S('#5c2c22', 7); x.beginPath(); x.moveTo(-32, 84); x.quadraticCurveTo(0, 106, 36, 80); x.stroke(); x.restore(); }
    this.eyes = [(590 + hx + lx) / 1280, (299 + br + ly) / 720, (670 + hx + lx) / 1280, (299 + br + ly) / 720]; x.restore();
    for (const [sign, cx, cy, flip] of this.hands()) {
      if (cy > 770) continue; const sx = flip ? 400 : 860, far = Math.abs(cx - sx);
      S(hood, 80); x.beginPath(); x.moveTo(sx, 705); x.quadraticCurveTo(flip ? Math.min(sx - 90, cx - 40) : Math.max(sx + 100, cx + 40), mix(700, cy + 150, .55), cx, cy + 92); x.stroke();
      this.hand(x, sign, cx, cy, 4.3, flat ? '#fff' : skin, flip);
    }
  }
  play(k, ms) { this.k = k; this.ms = ms; }
  rest() { this.k = -1; }
  hands() { return this.k < 0 ? [] : PLAY[Exeunt.POWERS[this.k].id].at(this.ms); }
  get fireAt() { return PLAY[Exeunt.POWERS[this.k].id].fire; }
  get charge() { if (this.k < 0) return 0; const p = PLAY[Exeunt.POWERS[this.k].id], id = Exeunt.POWERS[this.k].id; if (id === 'slip') return 0; if (id === 'ink') return p.hits.filter(h => this.ms >= h).length / 3; const s = id === 'door' ? 700 : 450; return ease((this.ms - s) / (p.fire - s)); }
  /** same shape the tracker reports, in 0..1 frame coordinates */
  live(now) {
    const H = this.hands().map(([, x, y]) => [x / 1280, y / 720]), out = { eyes: this.eyes, look: this.look, dir: -1, x: 1010 / 1280 * .985 };
    if (H.length) out.hands = [...H[0], ...(H[1] || H[0])];
    if (this.k === Exeunt.K.ink) { const S = [[.84, .62, .30, .44], [.74, .20, .26, .70], [.50, .92, .52, .20]]; out.strokes = PLAY.ink.hits.map((h, i) => [...S[i], now - (this.ms - h)]).filter((_, i) => this.ms >= PLAY.ink.hits[i]); }
    return out;
  }
  hand(x, sign, cx, cy, s, col, flip) { x.save(); x.translate(cx, cy); x.scale(flip ? -s : s, s); x.translate(-24, -24); x.lineCap = x.lineJoin = 'round'; for (const [d, w] of HANDS[sign]) { x.strokeStyle = col; x.lineWidth = w; x.stroke(new Path2D(d)); } x.restore(); }
  frame(t) {
    this.x.drawImage(this.room, 0, 0); this.person(this.x, t, false); const m = this.mx; m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#000'; m.fillRect(0, 0, 320, 180); m.setTransform(.25, 0, 0, .25, 0, 0); this.person(m, t, true);
    const d = m.getImageData(0, 0, 320, 180).data, a = new Uint8Array(320 * 180); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return { src: this.c, mask: { data: a, w: 320, h: 180 } };
  }
}
