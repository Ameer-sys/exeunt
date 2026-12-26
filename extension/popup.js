const D = { on: true, leave: true, sound: false };
chrome.storage.local.get(D).then(s => { for (const k in D) { const i = document.getElementById(k); i.checked = s[k]; i.onchange = () => chrome.storage.local.set({ [k]: i.checked }); } });
for (const [i, p] of Exeunt.POWERS.entries()) { const li = document.createElement('li'), t = document.createElement('div'), s = document.createElement('small'); t.textContent = p.name; s.textContent = p.how; t.append(s); li.append(Exeunt.glyphSVG(i), t); document.getElementById('list').append(li); }
