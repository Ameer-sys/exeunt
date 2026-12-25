/* The understudy: a drawn stand-in, for trying the exits without a camera. Returns the frame and its exact mask. */
export class Understudy {
  constructor(w = 1280, h = 720) { this.w = w; this.h = h; this.c = Object.assign(document.createElement('canvas'), { width: w, height: h }); this.m = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }); this.room = Object.assign(document.createElement('canvas'), { width: w, height: h }); this.x = this.c.getContext('2d'); this.mx = this.m.getContext('2d', { willReadFrequently: true }); this.drawRoom(); this.raise = 0; this.sign = null; }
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
    const br = Math.sin(t * 1.6) * 4, hx = Math.sin(t * .7) * 9, up = this.raise * this.raise * (3 - 2 * this.raise), skin = '#a9714b', sk2 = '#8d5a3a', hood = '#1f7d5c', hd2 = '#17634a';
    F(hood); x.beginPath(); x.moveTo(340, 730); x.bezierCurveTo(345, 560, 390, 485, 520, 455 + br); x.lineTo(740, 455 + br); x.bezierCurveTo(870, 485, 915, 560, 925, 730); x.fill();
    F(hd2); x.beginPath(); x.ellipse(630, 462 + br, 128, 50, 0, 0, 7); x.fill(); F(sk2); x.fillRect(585, 380, 90, 92); x.beginPath(); x.ellipse(630, 470 + br * .5, 48, 24, 0, 0, 7); x.fill();
    if (!flat) { S('#e9f1ea', 5); x.beginPath(); x.moveTo(580, 500 + br); x.lineTo(576, 585 + br); x.moveTo(680, 500 + br); x.lineTo(686, 575 + br); x.stroke(); S('#17634a', 5); x.beginPath(); x.moveTo(445, 730); x.quadraticCurveTo(440, 640, 455, 590); x.moveTo(830, 730); x.quadraticCurveTo(836, 640, 818, 590); x.stroke(); }
    x.save(); x.translate(630 + hx, 285 + br); x.rotate(hx * .004); F('#1d1512'); x.beginPath(); x.ellipse(0, -36, 122, 112, 0, 0, 7); x.fill(); F(skin); x.beginPath(); x.ellipse(-104, 18, 17, 27, 0, 0, 7); x.ellipse(104, 18, 17, 27, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-100, -30); x.bezierCurveTo(-104, 95, -52, 134, 0, 134); x.bezierCurveTo(52, 134, 104, 95, 100, -30); x.quadraticCurveTo(0, -84, -100, -30); x.fill();
    if (!flat) { const bl = (t % 4.1) < .13 ? .1 : 1; x.fillStyle = '#1d1512'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 40, 14, 8.5, 11 * bl, 0, 0, 7); x.fill(); } S('#1d1512', 8); x.beginPath(); x.moveTo(-58, -16); x.quadraticCurveTo(-40, -26, -22, -17); x.moveTo(22, -17); x.quadraticCurveTo(40, -26, 58, -16); x.stroke(); S(sk2, 6); x.beginPath(); x.moveTo(2, 22); x.quadraticCurveTo(12, 50, -4, 54); x.stroke(); S('#5c2c22', 7); x.beginPath(); x.moveTo(-32, 84); x.quadraticCurveTo(0, 108 - up * 4, 36, 80); x.stroke(); }
    x.restore();
    if (up > .01 && this.sign) {
      const two = ['palms', 'fists', 'triangle'].includes(this.sign); const arm = (sx, ex, hx2, hy) => { S(hood, 84); x.beginPath(); x.moveTo(sx, 700); x.quadraticCurveTo(ex, 690, hx2, hy + 95); x.stroke(); };
      const y = 760 - up * 300, L = [430, y], R = [830, y]; if (this.sign === 'triangle') { arm(420, 380, 470, y + 60); arm(840, 880, 790, y + 60); this.hand(x, 'triangle', 630, y + 20, 5.6, flat ? '#fff' : skin); }
      else if (two) { const o = this.sign === 'palms' ? 'palm' : 'fist'; arm(400, 330, 340, y); arm(860, 930, 920, y); this.hand(x, o, 920, y, 4.2, flat ? '#fff' : skin); this.hand(x, o, 340, y, 4.2, flat ? '#fff' : skin, true); }
      else { arm(860, 940, 930, y); this.hand(x, this.sign, 930, y, 4.4, flat ? '#fff' : skin); }
    }
  }
  hand(x, sign, cx, cy, s, col, flip) { x.save(); x.translate(cx, cy); x.scale(flip ? -s : s, s); x.translate(-24, -24); x.lineCap = x.lineJoin = 'round'; for (const g of Exeunt.glyph(sign)) { x.strokeStyle = col; x.lineWidth = g.w; x.stroke(new Path2D(g.d)); } x.restore(); }
  get at() { return { triangle: [.49, .62], palms: [.49, .62], fists: [.49, .62] }[this.sign] || [.727, this.sign === 'one' || this.sign === 'ok' ? .5 : .6]; }
  frame(t) {
    this.x.drawImage(this.room, 0, 0); this.person(this.x, t, false); const m = this.mx; m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#000'; m.fillRect(0, 0, 320, 180); m.setTransform(.25, 0, 0, .25, 0, 0); this.person(m, t, true);
    const d = m.getImageData(0, 0, 320, 180).data, a = new Uint8Array(320 * 180); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return { src: this.c, mask: { data: a, w: 320, h: 180 } };
  }
}
