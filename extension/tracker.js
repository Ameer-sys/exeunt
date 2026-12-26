/* Hidden frame that does the tracking, so the meeting page never has to load it. */
import { Vision } from './vision.js';
const asUrl = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
addEventListener('message', e => {
  if (e.source !== parent || e.data !== 'exeunt-port' || !e.ports[0]) return;
  const port = e.ports[0]; let vision, failed;
  const ready = new Vision().load().then(v => { vision = v; port.postMessage({ ready: true }); }, err => { failed = String(err); port.postMessage({ failed }); });
  port.onmessage = async ({ data }) => {
    if (data.save) return chrome.storage.local.set({ room: { cam: data.cam, url: await asUrl(data.save) } }); // your empty room, kept on this computer only
    if (data.load) { const { room } = await chrome.storage.local.get('room'); if (room?.cam === data.load) { const bmp = await createImageBitmap(await (await fetch(room.url)).blob()); port.postMessage({ room: bmp }, [bmp]); } return; }
    await ready; if (data.fill) { const m = vision && await vision.fill(data.fill); if (m?.map) port.postMessage({ map: m }, [m.map.buffer, m.low.buffer]); else port.postMessage({ map: null }); return; }
    const { id, big, small } = data; let out = { hands: [], face: null, mask: null };
    try { if (vision) out = vision.run(big, small, !!big); } catch (err) { out.error = String(err); }
    big?.close(); small?.close(); port.postMessage({ id, ...out }, out.mask ? [out.mask.data.buffer] : []);
  };
});
parent.postMessage('exeunt-tracker', '*');
