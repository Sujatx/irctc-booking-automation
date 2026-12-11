const f = document.getElementById('f'), pax = document.getElementById('pax'), msg = document.getElementById('msg');
const SITE = 'https://www.irctc.co.in/nget/';
const JOURNEY = ['from', 'to', 'date', 'train', 'quota', 'cls', 'insurance', 'gateway', 'stop'], PAX = ['name', 'age', 'gender', 'berth'];

// Four is the Tatkal limit. The rest of the family can walk.
function addRow(p = {}) {
  if (pax.children.length >= 4) return (msg.textContent = 'Tatkal allows 4 passengers.');
  const row = document.getElementById('row').content.firstElementChild.cloneNode(true);
  for (const k of PAX) if (p[k]) row.querySelector(`[name=${k}]`).value = p[k];
  row.querySelector('.del').onclick = () => { if (pax.children.length > 1) { row.remove(); save(); } };
  pax.append(row);
}

const read = () => ({
  ...Object.fromEntries(JOURNEY.map((k) => [k, f.elements[k].value.trim()])),
  from: f.elements.from.value.trim().toUpperCase(),
  to: f.elements.to.value.trim().toUpperCase(),
  pax: [...pax.children].map((r) => Object.fromEntries(PAX.map((k) => [k, r.querySelector(`[name=${k}]`).value.trim()]))),
});
const save = () => chrome.storage.local.set({ cfg: read() });

chrome.storage.local.get('cfg').then(({ cfg }) => {
  for (const k of JOURNEY) if (cfg?.[k]) f.elements[k].value = cfg[k];
  (cfg?.pax ?? [{}]).forEach((p) => addRow(p));
});
f.addEventListener('input', save);
document.getElementById('add').onclick = () => { addRow(); save(); };
f.onsubmit = async (e) => {
  e.preventDefault();
  await chrome.storage.local.set({ cfg: read(), armed: Date.now(), retried: false });
  const tabs = await chrome.tabs.query({ url: SITE + '*' });
  const tab = tabs.find((t) => t.active) ?? tabs[0];
  if (!tab) return chrome.tabs.create({ url: SITE + 'train-search' });
  // No answer means the tab is older than this install, so reload it. Yes, we turned it off and on again.
  await chrome.tabs.sendMessage(tab.id, 'start').catch(() => chrome.tabs.reload(tab.id));
  chrome.windows.update(tab.windowId, { focused: true });
  chrome.tabs.update(tab.id, { active: true });
};
