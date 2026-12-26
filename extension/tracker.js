/* Hidden frame that does the tracking, so the meeting page never has to load it. */
import { Vision } from './vision.js';
addEventListener('message', e => {
  if (e.source !== parent || e.data !== 'exeunt-port' || !e.ports[0]) return;
  const port = e.ports[0]; let vision, failed;
  const ready = new Vision().load().then(v => { vision = v; port.postMessage({ ready: true }); }, err => { failed = String(err); port.postMessage({ failed }); });
  port.onmessage = async ({ data: { id, big, small } }) => {
    await ready; let out = { hands: [], face: null, mask: null };
    try { if (vision) out = vision.run(big, small, !!big); } catch (err) { out.error = String(err); }
    big?.close(); small?.close(); port.postMessage({ id, ...out }, out.mask ? [out.mask.data.buffer] : []);
  };
});
parent.postMessage('exeunt-tracker', '*');
