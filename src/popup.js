const f = document.getElementById('f'), pax = document.getElementById('pax'), msg = document.getElementById('msg');
const SITE = 'https://www.irctc.co.in/nget/';
const JOURNEY = ['from', 'to', 'date', 'train', 'quota', 'cls', 'insurance', 'gateway', 'stop', 'confirm', 'fast'], PAX = ['name', 'age', 'gender', 'berth'];
const FAV = ['from', 'to', 'train', 'cls', 'quota']; // what a favourite remembers. Dates and people change their minds.
let stations = [], favs = []; // a station is [code, name, city, popular], borrowed from IRCTC by content.js

// "new delhi", "NDLS" and "NEW DELHI (NDLS)" all mean NDLS. Anything doubtful means nothing.
function code(text) {
  const t = text.trim().toUpperCase();
  const picked = t.match(/\(([A-Z0-9]+)\)$/)?.[1];
  // No list yet: only something shaped like a code gets through.
  if (!stations.length) return picked ?? (/^[A-Z0-9]{1,5}$/.test(t) ? t : undefined);
  if (picked) return stations.some((s) => s[0] === picked) ? picked : undefined;
  const named = stations.filter((s) => s[1] === t); // some names belong to two stations. Those you pick yourself.
  return stations.find((s) => s[0] === t)?.[0] ?? (named.length === 1 ? named[0][0] : undefined);
}
const label = (c) => {
  const s = stations.find((x) => x[0] === c);
  return s ? `${s[1]} (${c})` : c;
};
function suggest(input) {
  const q = input.value.trim().toUpperCase();
  const rank = (s) => (s[0] === q ? 0 : s[1].startsWith(q) ? 1 : s[0].startsWith(q) ? 2 : `${s[1]} ${s[2]}`.toUpperCase().includes(q) ? 3 : 9);
  const found = q.length < 2 || q.endsWith(')') ? [] : stations.map((s) => [rank(s), s]).filter(([r]) => r < 9)
    .sort(([a, x], [b, y]) => a - b || y[3] - x[3]).slice(0, 8);
  input.list.replaceChildren(...found.map(([, s]) => Object.assign(document.createElement('option'), { value: `${s[1]} (${s[0]})`, label: s[2] })));
}

// Four is the Tatkal limit. The rest of the family can walk.
function addRow(p = {}) {
  if (pax.children.length >= 4) return (msg.textContent = 'Tatkal allows 4 passengers.');
  const row = document.getElementById('row').content.firstElementChild.cloneNode(true);
  for (const k of PAX) if (p[k]) row.querySelector(`[name=${k}]`).value = p[k];
  row.querySelector('.del').onclick = () => { if (pax.children.length > 1) { row.remove(); save(); } };
  pax.append(row);
}

// A checkbox reads as its value when ticked, data-off when not.
const get = (k) => {
  const el = f.elements[k];
  return el.type === 'checkbox' ? (el.checked ? el.value : el.dataset.off ?? '') : el.value.trim();
};
const set = (k, v) => {
  const el = f.elements[k];
  if (el.type === 'checkbox') el.checked = el.value === v;
  else el.value = v;
};
const read = () => ({
  ...Object.fromEntries(JOURNEY.map((k) => [k, get(k)])),
  from: code(get('from')) ?? get('from').toUpperCase(),
  to: code(get('to')) ?? get('to').toUpperCase(),
  pax: [...pax.children].map((r) => Object.fromEntries(PAX.map((k) => [k, r.querySelector(`[name=${k}]`).value.trim()]))),
});
const save = () => chrome.storage.local.set({ cfg: read() });

function showFavs() {
  const star = document.getElementById('star');
  document.getElementById('favs').replaceChildren(...favs.map((v, i) => {
    const chip = document.createElement('span'), use = document.createElement('button'), del = document.createElement('button');
    chip.className = 'fav';
    use.type = del.type = 'button';
    use.textContent = `${v.from}→${v.to} ${v.train}`;
    use.title = `${v.cls}, ${v.quota}`;
    use.onclick = () => {
      for (const k of FAV) set(k, k === 'from' || k === 'to' ? label(v[k]) : v[k]);
      save();
    };
    del.textContent = '×';
    del.setAttribute('aria-label', `Forget ${use.textContent}`);
    del.onclick = () => { favs.splice(i, 1); chrome.storage.local.set({ favs }); showFavs(); };
    chip.append(use, del);
    return chip;
  }), star);
}
document.getElementById('star').onclick = () => {
  const now = read();
  if (!code(get('from')) || !code(get('to')) || !/^\d{5}$/.test(now.train)) return (msg.textContent = 'Fill From, To and train number first.');
  const fav = Object.fromEntries(FAV.map((k) => [k, now[k]]));
  const i = favs.findIndex((v) => v.from === fav.from && v.to === fav.to && v.train === fav.train);
  favs[i < 0 ? favs.length : i] = fav;
  chrome.storage.local.set({ favs });
  showFavs();
  msg.textContent = '';
};

chrome.storage.local.get(['cfg', 'favs', 'stations']).then(({ cfg, favs: saved, stations: list }) => {
  stations = (list ?? []).map(([c, name, city, big]) => [c, name, city || '', big]); // IRCTC leaves some cities empty, and the dropdown printed "null"
  favs = saved ?? [];
  for (const k of JOURNEY) if (cfg?.[k] != null) set(k, k === 'from' || k === 'to' ? label(cfg[k]) : cfg[k]);
  // en-CA prints YYYY-MM-DD in local time, which is exactly what a date input wants.
  const day = (plus = 0) => new Date(Date.now() + plus * 864e5).toLocaleDateString('en-CA');
  if (cfg?.date && cfg.date < day()) {
    set('date', day(1));
    msg.textContent = 'Saved date had passed, so it is now tomorrow.';
  }
  (cfg?.pax ?? [{}]).forEach((p) => addRow(p));
  showFavs();
});
f.addEventListener('input', (e) => {
  if (e.target.list) suggest(e.target);
  save();
});
f.addEventListener('change', (e) => {
  if (e.target.list && code(e.target.value)) e.target.value = label(code(e.target.value));
});
document.getElementById('swap').onclick = () => {
  const { from, to } = f.elements;
  [from.value, to.value] = [to.value, from.value]; // Going home. Allegedly.
  save();
};
document.getElementById('add').onclick = () => { addRow(); save(); };
f.onsubmit = async (e) => {
  e.preventDefault();
  const unknown = ['from', 'to'].find((k) => !code(get(k)));
  if (unknown) {
    f.elements[unknown].focus();
    return (msg.textContent = stations.length ? `Which station is "${get(unknown)}"? Pick one from the list.` : 'Type the station code. Open IRCTC once and names work too.');
  }
  await chrome.storage.local.set({ cfg: read(), armed: Date.now(), tries: 0, sent: false });
  const tabs = await chrome.tabs.query({ url: SITE + '*' });
  const tab = tabs.find((t) => t.active) ?? tabs[0];
  if (!tab) return chrome.tabs.create({ url: SITE + 'train-search' });
  // No answer means the tab is older than this install, so reload it. Yes, we turned it off and on again.
  await chrome.tabs.sendMessage(tab.id, 'start').catch(() => chrome.tabs.reload(tab.id));
  chrome.windows.update(tab.windowId, { focused: true });
  chrome.tabs.update(tab.id, { active: true });
};
