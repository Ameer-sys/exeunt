/* The panel you see in the call, the tracker frame, and the Leave button. */
(() => {
let POWERS = null; const KEYS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => 'Digit' + n), CAPS = KEYS.map(k => k.at(-1));
const cfg = { on: true, leave: true, sound: false, armed: false }; let live = false, ready = false, room = false, disarm, ui;
const say = (type, more = {}, ports = []) => window.postMessage({ exeunt: 'panel', type, ...more }, location.origin, ports);
const push = () => { say('cfg', { cfg }); draw(); };
const el = (t, p = {}, ...kids) => { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };

function glyphSVG(segs) {
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
  for (const g of segs) { const p = document.createElementNS(N, 'path'); for (const [k, v] of Object.entries({ d: g.d, 'stroke-width': g.w, stroke: 'currentColor', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...(g.t && { transform: g.t }) })) p.setAttribute(k, v); s.append(p); }
  return s;
}
chrome.storage.local.get(['on', 'leave', 'sound']).then(s => { Object.assign(cfg, s); push(); });
chrome.storage.onChanged.addListener(ch => { for (const k of ['on', 'leave', 'sound']) if (ch[k]) cfg[k] = ch[k].newValue; push(); });

function tracker() {
  const src = chrome.runtime.getURL('tracker.html'), f = el('iframe', { src, title: 'Exeunt tracker', tabIndex: -1 }); f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;border:0;opacity:.01;pointer-events:none';
  addEventListener('message', e => { if (e.source !== f.contentWindow || e.data !== 'exeunt-tracker') return; const c = new MessageChannel(); f.contentWindow.postMessage('exeunt-port', new URL(src).origin, [c.port1]); say('port', {}, [c.port2]); });
  document.documentElement.append(f);
}
function leave() {
  const icon = [...document.querySelectorAll('button i, button span')].find(i => i.childElementCount === 0 && i.textContent.trim() === 'call_end');
  const b = icon?.closest('button') || document.querySelector('button[aria-label="Leave call" i], #hangup-button, button[data-tid="hangup-main-btn"], button[data-tid="hangup-button"]');
  if (b) b.click(); else note('Could not find the Leave button. You are off camera, so leave by hand.');
}
const arm = on => { cfg.armed = on; clearTimeout(disarm); if (on) { disarm = setTimeout(() => { arm(false); note('Disarmed after 45 seconds.'); }, 45000); note(room ? 'Make a move. It charges up, then fires.' : 'For a perfect vanish, step out of frame for 2 seconds first. You only do this once.'); } else note(''); push(); };
let nt; const note = s => { if (!ui) return; ui.note.textContent = s; ui.note.hidden = !s; clearTimeout(nt); if (s) nt = setTimeout(() => { ui.note.hidden = true; }, 7000); };
const fire = (k, enter) => { if (!live) return note('Turn your camera on first.'); if (!ready) return note('Still loading the tracker. Try again in a moment.'); say('fire', { k, enter }); };

addEventListener('message', e => {
  if (e.source !== window || e.data?.exeunt !== 'page') return; const m = e.data;
  if (m.type === 'powers') { POWERS = m.powers; push(); }
  if (m.type === 'camera') { live = m.live; if (live && !ui && POWERS) panel(); if (!live) { cfg.armed = false; clearTimeout(disarm); } draw(); }
  if (m.type === 'ready') { ready = true; draw(); }
  if (m.type === 'failed') note('The tracker could not start: ' + m.why);
  if (m.type === 'room') { if (m.ok && !room) note(m.saved ? 'Using your saved empty room.' : 'Empty room saved. Come back in.'); room = m.ok; }
  if (m.type === 'notready') note('Give it a second to see you first.');
  if (m.type === 'hold') hold(m.k, m.p);
  if (m.type === 'fired') { cfg.armed = false; clearTimeout(disarm); hold(-1, 0); note(POWERS[m.k].name + '.'); draw(); }
  if (m.type === 'leave') leave();
});
addEventListener('keydown', e => {
  if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || !cfg.on) return;
  if (e.code === 'KeyA') { e.preventDefault(); e.stopPropagation(); arm(!cfg.armed); }
  const k = KEYS.indexOf(e.code); if (k >= 0) { e.preventDefault(); e.stopPropagation(); fire(k); }
}, true);

function panel() {
  const host = el('div'), root = host.attachShadow({ mode: 'closed' }); host.style.cssText = 'position:fixed;left:16px;top:16px;z-index:2147483000';
  const css = new CSSStyleSheet(); css.replaceSync(`
    :host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}
    .box{font:500 13px/1.35 "Google Sans",Roboto,system-ui,sans-serif;color:#fff;width:max-content;max-width:300px}
    button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}button:focus-visible{outline:2px solid #ffc22e;outline-offset:2px}
    .bar{display:flex;width:max-content;border-radius:8px;overflow:hidden;background:#00744a;box-shadow:0 2px 10px #0006}
    .bar button{padding:9px 12px}.arm{background:#fff;color:#00593a;font-weight:700;min-width:76px}.arm.on{background:#ffc22e;color:#2b1d00}
    .tray{margin-top:8px;background:#0d1814f2;border-radius:10px;padding:10px;width:300px;box-shadow:0 6px 24px #0008}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}
    .p{display:flex;align-items:center;gap:8px;text-align:left;padding:5px 6px;border-radius:6px;position:relative;overflow:hidden}.p:hover{background:#ffffff1c}
    .p svg{width:28px;height:28px;flex:none;color:#7fe3b4}.p i{position:absolute;inset:auto 0 0 0;height:3px;background:#ffc22e;transform:scaleX(0);transform-origin:left}
    .row{display:flex;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid #ffffff24;align-items:center;justify-content:space-between}.row{font-size:12px}.row button{white-space:nowrap;padding:6px 8px;border-radius:6px;background:#ffffff1c}a{color:#7fe3b4}
    label{white-space:nowrap;display:flex;gap:6px;align-items:center;cursor:pointer}input{accent-color:#19b377}
    .note{margin-top:8px;background:#0d1814f2;border-radius:8px;padding:8px 10px}`);
  root.adoptedStyleSheets = [css];
  const armB = el('button', { className: 'arm', title: 'Alt+Shift+A', onclick: () => arm(!cfg.armed) }), more = el('button', { textContent: 'Exeunt', title: 'Show the powers', onclick: () => { tray.hidden = !tray.hidden; more.setAttribute('aria-expanded', !tray.hidden); } });
  const cards = POWERS.map((p, k) => { const bar = el('i'), b = el('button', { className: 'p', title: `${p.how}. Alt+Shift+${CAPS[k]}. Shift-click to appear with it instead.`, onclick: e => fire(k, e.shiftKey) }, glyphSVG(p.glyph), el('span', { textContent: p.name }), bar); b.bar = bar; return b; });
  const chk = el('input', { type: 'checkbox', onchange: () => chrome.storage.local.set({ leave: chk.checked }) });
  const empty = el('button', { textContent: 'Learn empty room', onclick: () => { let n = 4; const t = () => { if (n) { note(`Step out of frame: ${n--}`); setTimeout(t, 1000); } else { say('empty'); setTimeout(() => { if (!room) note('I could still see someone. Step fully out of frame and try again.'); }, 1500); } }; t(); } });
  const tray = el('div', { className: 'tray', hidden: true }, el('div', { className: 'grid' }, ...cards), el('div', { className: 'row' }, el('label', {}, chk, 'Hang up after'), empty, el('a', { href: 'https://ameer-sys.github.io/exeunt/', target: '_blank', rel: 'noopener', textContent: 'Practice' }))), noteE = el('div', { className: 'note', hidden: true, role: 'status' });
  root.append(el('div', { className: 'box' }, el('div', { className: 'bar' }, more, armB), noteE, tray)); (document.body || document.documentElement).append(host);
  ui = { host, armB, cards, chk, note: noteE }; draw();
}
function hold(k, p) { ui?.cards.forEach((c, i) => { c.bar.style.transform = `scaleX(${i === k ? Math.min(1, p) : 0})`; }); if (ui && cfg.armed) ui.armB.textContent = k >= 0 && p > .1 ? POWERS[k].name : 'Armed'; }
function draw() { if (!ui) return; ui.host.style.display = cfg.on && live ? '' : 'none'; ui.armB.textContent = !ready ? 'Loading' : cfg.armed ? 'Armed' : 'Arm'; ui.armB.classList.toggle('on', cfg.armed); ui.armB.disabled = !ready; ui.chk.checked = cfg.leave; }

const start = () => { tracker(); say('hello'); push(); };
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start, { once: true }) : start();
})();
