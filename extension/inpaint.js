/* Worker: works out what is behind you. For every hidden pixel it finds a patch of the visible room that fits there
   (multi-scale PatchMatch) and returns where to copy from, so the full-resolution picture keeps real texture. */
function shrink({ w, h, c, k }) {
  const W = w >> 1, H = h >> 1, C = new Float32Array(W * H * 3), M = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0, s = [0, 0, 0]; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const p = (y * 2 + j) * w + x * 2 + i; if (k[p]) { n++; for (let q = 0; q < 3; q++) s[q] += c[p * 3 + q]; } } if (n >= 3) { M[y * W + x] = 1; for (let q = 0; q < 3; q++) C[(y * W + x) * 3 + q] = s[q] / n; } }
  return { w: W, h: H, c: C, k: M };
}
function fill(img) {
  const { w: W0, h: H0 } = img, levels = [img]; while (levels.at(-1).h > 28) levels.push(shrink(levels.at(-1)));
  let nx, ny, pw, ph, prev, seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, R = 3;
  for (let L = levels.length - 1; L >= 0; L--) {
    const { w, h, k } = levels[L], c = Float32Array.from(levels[L].c), N = w * h, ok = new Uint8Array(N), src = [], tgt = [];
    for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) { let a = 1; for (let j = -R; j <= R && a; j++) for (let i = -R; i <= R; i++) if (!k[(y + j) * w + x + i]) { a = 0; break; } if (a) { ok[y * w + x] = 1; src.push(y * w + x); } }
    if (src.length < 30) { if (L) continue; return null; }
    for (let p = 0; p < N; p++) if (!k[p]) tgt.push(p);
    const X = new Int16Array(N), Y = new Int16Array(N), D = new Float32Array(N).fill(1e9);
    // start: from the coarser answer, or by pulling colour in from the edges
    if (prev) for (const p of tgt) { const x = p % w, y = p / w | 0, q = Math.min(ph - 1, y >> 1) * pw + Math.min(pw - 1, x >> 1); let sx = Math.min(w - 1 - R, nx[q] * 2 + (x & 1)), sy = Math.min(h - 1 - R, ny[q] * 2 + (y & 1)); if (!ok[sy * w + sx]) { const s = src[rnd() * src.length | 0]; sx = s % w; sy = s / w | 0; } X[p] = sx; Y[p] = sy; for (let i = 0; i < 3; i++) c[p * 3 + i] = c[(sy * w + sx) * 3 + i]; }
    else {
      const done = Uint8Array.from(k); let left = tgt.slice();
      while (left.length) { const next = [], now = []; for (const p of left) { const x = p % w, y = p / w | 0; let n = 0, s = [0, 0, 0]; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < w && b < h && done[b * w + a]) { n++; for (let q = 0; q < 3; q++) s[q] += c[(b * w + a) * 3 + q]; } } if (n) { for (let q = 0; q < 3; q++) c[p * 3 + q] = s[q] / n; now.push(p); } else next.push(p); } if (!now.length) break; for (const p of now) done[p] = 1; left = next; }
      for (const p of tgt) { const s = src[rnd() * src.length | 0]; X[p] = s % w; Y[p] = s / w | 0; }
    }
    const cost = (p, sx, sy, best) => { const x = p % w, y = p / w | 0; let d = ((sx - x) ** 2 * .35 + (sy - y) ** 2) * 6 / (h * h) * 900; for (let j = -R; j <= R; j++) { const b = y + j; if (b < 0 || b >= h) continue; for (let i = -R; i <= R; i++) { const a = x + i; if (a < 0 || a >= w) continue; const u = (b * w + a) * 3, v = ((sy + j) * w + sx + i) * 3, wt = k[b * w + a] ? 2.2 : 1, r = c[u] - c[v], g = c[u + 1] - c[v + 1], l = c[u + 2] - c[v + 2]; d += (r * r + g * g + l * l) * wt; } if (d > best) return d; } return d; };
    const rounds = L ? 9 : 5;
    for (let it = 0; it < rounds; it++) {
      for (const p of tgt) D[p] = cost(p, X[p], Y[p], 1e18);
      for (let pass = 0; pass < 2; pass++) {
        const f = pass ? -1 : 1, n = tgt.length;
        for (let t = 0; t < n; t++) {
          const p = tgt[f > 0 ? t : n - 1 - t], x = p % w, y = p / w | 0; let bx = X[p], by = Y[p], bd = D[p];
          const go = (sx, sy) => { if (sx < R || sy < R || sx >= w - R || sy >= h - R || !ok[sy * w + sx]) return; const d = cost(p, sx, sy, bd); if (d < bd) { bd = d; bx = sx; by = sy; } };
          if (x - f >= 0 && x - f < w && !k[p - f]) go(X[p - f] + f, Y[p - f]); if (y - f >= 0 && y - f < h && !k[p - f * w]) go(X[p - f * w], Y[p - f * w] + f);
          for (let r = Math.max(w, h) >> 1; r >= 1; r >>= 1) go(bx + ((rnd() * 2 - 1) * r | 0), by + ((rnd() * 2 - 1) * r | 0)); go(src[rnd() * src.length | 0] % w, y);
          X[p] = bx; Y[p] = by; D[p] = bd;
        }
      }
      // vote: each hidden pixel becomes the agreement of the patches that cover it
      const o = Float32Array.from(c);
      for (const p of tgt) { const x = p % w, y = p / w | 0; let s0 = 0, s1 = 0, s2 = 0, ws = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h) continue; const q = b * w + a; if (k[q]) continue; const v = ((Y[q] - j) * w + X[q] - i) * 3; if (v < 0 || v + 2 >= c.length) continue; const wt = 1 / (60 + D[q]) / (1 + i * i + j * j); s0 += c[v] * wt; s1 += c[v + 1] * wt; s2 += c[v + 2] * wt; ws += wt; } if (ws) { o[p * 3] = s0 / ws; o[p * 3 + 1] = s1 / ws; o[p * 3 + 2] = s2 / ws; } }
      c.set(o);
    }
    nx = X; ny = Y; pw = w; ph = h; prev = c;
  }
  const map = new Float32Array(W0 * H0 * 4), { k } = img;
  for (let p = 0; p < W0 * H0; p++) { const x = p % W0, y = p / W0 | 0, q = p * 4; if (k[p]) continue; const s = (ny[p] * W0 + nx[p]) * 3; map[q] = (nx[p] - x) / W0; map[q + 1] = (ny[p] - y) / H0; map[q + 2] = 1; map[q + 3] = 0; }
  // small colour map: what the filled room should look like at low resolution, to iron out patch seams
  const low = new Uint8Array(W0 * H0 * 4); for (let p = 0; p < W0 * H0; p++) { for (let i = 0; i < 3; i++) low[p * 4 + i] = Math.max(0, Math.min(255, prev[p * 3 + i])); low[p * 4 + 3] = 255; }
  return { w: W0, h: H0, map, low };
}
self.onmessage = ({ data: { id, w, h, rgba } }) => {
  const c = new Float32Array(w * h * 3), k = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) { const a = rgba[p * 4 + 3]; if (a > 245) { k[p] = 1; for (let i = 0; i < 3; i++) c[p * 3 + i] = rgba[p * 4 + i] * 255 / a; } }
  // pull the edge of the known room back a little: right beside a person it is shadow and hair, not room
  const e = Uint8Array.from(k); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (!k[p]) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < w && b < h) e[b * w + a] = 0; } }
  let r = null; try { r = fill({ w, h, c, k: e }); } catch (err) { r = null; } self.postMessage({ id, ...(r || {}) }, r ? [r.map.buffer, r.low.buffer] : []);
};
