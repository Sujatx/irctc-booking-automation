// Fills IRCTC faster than your thumbs ever could. Stops for captchas, OTPs and whatever fresh hell IRCTC invents next.
const PACE = 300; // ms between actions: raise to go slower, lower to go fast as fuck (and get noticed)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const $ = (s, r = document) => r.querySelector(s);
const at = (re) => re.test(location.pathname);
const expired = () => at(/\/nget\/error/); // IRCTC's most visited page
const shown = (e) => e.getClientRects().length > 0;

let runId = 0;
const badge = document.createElement('button'); // ugly yellow on purpose: you were going to miss it
badge.style.cssText = 'position:fixed;z-index:2147483647;top:16px;left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;background:#ffe600;color:#111;border:3px solid #111;border-radius:12px;padding:14px 24px;font:700 20px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5);cursor:pointer';
badge.onclick = () => { runId++; disarm(); badge.remove(); };
const prank = document.createElement('div'), real = document.createElement('div');
prank.style.fontSize = '26px';
badge.append(prank, real);

// Lies, in pairs: the heart attack, then the punchline. The small print under them is the truth.
const LIES = [
  ['Deleting your IRCTC account…', 'Oops. Wrong button.'],
  ['Emailing your browser history to your mom…', 'She says you need to talk.'],
  ['Cancelling all your upcoming trips…', 'Relax. You have no life.'],
  ['Posting your Aadhaar photo on Instagram…', '3 likes. Rough.'],
  ['Giving your Side Lower to a loud uncle…', 'He says thanks, beta.'],
  ['Reporting you to the TTE…', 'He laughed at your photo.'],
  ['Changing your meal to upma…', 'No undo. Sorry.'],
].sort(() => Math.random() - 0.5);
let beat = 0, lying;
const paint = (bg, fg) => Object.assign(badge.style, { background: bg, color: fg });
const shutUp = () => { clearInterval(lying); lying = 0; prank.textContent = ''; real.style.fontSize = '20px'; paint('#ffe600', '#111'); };
function lie() {
  if (!badge.isConnected) return shutUp();
  const punchline = beat % 2;
  real.style.fontSize = '14px';
  prank.textContent = LIES[(beat++ >> 1) % LIES.length][punchline];
  if (punchline) return paint('#ffe600', '#111');
  paint('#d6001c', '#fff');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) badge.animate({ translate: ['-8px', '8px'] }, { duration: 60, iterations: 8, direction: 'alternate' });
}

// Only messages ending in … get pranked. If you're needed or something broke, no jokes.
const status = (m, click = 'stop') => {
  real.textContent = `${m} (click to ${click})`;
  document.body.append(badge);
  if (!m.endsWith('…')) shutUp();
  else if (!lying) { lie(); lying = setInterval(lie, 2000); }
};

// Asks "are we there yet?" every 50ms until fn() is truthy, and still is after PACE. ms=0 waits forever, like you on WL224.
async function until(fn, what, ms = 10000) {
  const id = runId, end = Date.now() + ms;
  let seen = false;
  for (;;) {
    if (id !== runId) throw new Error('stopped');
    if (expired()) throw new Error('IRCTC ended the session. Press Start again');
    const v = fn();
    if (v && seen) return v;
    if (v) { seen = true; await sleep(PACE); continue; }
    if (ms && Date.now() > end) throw new Error(`Could not find ${what}`);
    await sleep(50);
  }
}

async function setVal(el, v) {
  await sleep(PACE);
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  el.focus();
  // PrimeNG's calendar ignores input unless a keydown came first. Diva.
  el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

// Station codes only. Type "Delhi" and it gives up on you after 10 seconds, like everyone else.
async function station(form, name, code) {
  const inp = $(`p-autocomplete[formcontrolname=${name}] input`, form);
  const re = new RegExp(`- ${code}\\b`);
  if (re.test(inp.value)) return;
  await setVal(inp, code);
  let nudge = Date.now() + 1500;
  await until(() => {
    if (re.test(inp.value)) return true;
    // Sometimes the list just doesn't show up to work. Poke it.
    if (Date.now() > nudge) { nudge += 1500; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    // Click on sight: IRCTC's list can vanish in 200ms, like its seats. findLast, because it leaves dead copies of old lists lying around.
    // An option with ➨ is somebody's old trip, not a station.
    $$(`p-autocomplete[formcontrolname=${name}] li`, form).findLast((l) => re.test(l.innerText) && !l.innerText.includes('➨'))?.click();
  }, `station ${code}. Use its code, like NDLS`);
}

async function dropdown(form, name, label) {
  const dd = $(`p-dropdown[formcontrolname=${name}]`, form);
  const current = () => $('.ui-dropdown-label', dd).innerText.trim();
  if (current() === label) return;
  $('.ui-dropdown', dd).click();
  (await until(() => $$('li', dd).findLast((l) => l.innerText.trim() === label), label)).click();
  await until(() => current() === label, label);
}

const LOGIN = 'a[aria-label="Click here to Login in application"]';
const LOGGED_IN = '[aria-label="Sub Menu of my Profile, logout"]';

async function login() {
  await until(() => $(`${LOGIN}, ${LOGGED_IN}`), 'the IRCTC header', 30000);
  if ($(LOGGED_IN)) return;
  status('Logging in…');
  $$('app-header .ui-dialog button').find((b) => b.innerText.trim() === 'English')?.click();
  $(LOGIN).click();
  const user = await until(() => $('app-login input[formcontrolname=userid]'), 'the login form');
  const env = await chrome.runtime.sendMessage('env');
  if (env?.USERNAME && env.PASSWORD) {
    await setVal(user, env.USERNAME);
    await setVal($('app-login input[formcontrolname=password]'), env.PASSWORD);
    // One shot. Retrying a wrong password could lock the account, and then you're taking the bus.
    if (!$('app-login #captcha')) $('app-login button[type=submit]').click();
  }
  status('Signing in… if IRCTC shows a captcha or an error, finish it yourself');
  await until(() => $(LOGGED_IN), '', 0);
}

async function journey(c) {
  status('Filling journey…');
  const form = await until(() => $('app-jp-input form, app-modify-search form'), 'the search form');
  const [y, m, d] = c.date.split('-');
  await station(form, 'origin', c.from);
  await station(form, 'destination', c.to);
  const date = $('p-calendar[formcontrolname=journeyDate] input', form);
  await setVal(date, `${d}/${m}/${y}`);
  date.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', keyCode: 9, bubbles: true }));
  date.blur();
  await dropdown(form, 'journeyClass', c.cls);
  await dropdown(form, 'journeyQuota', c.quota);
  const old = $$('app-train-avl-enq');
  $$('button.search_btn', form).find(shown).click();
  status('Searching…');
  return until(() => $$('app-train-avl-enq').find((t) => !old.includes(t) && t.innerText.includes(`(${c.train})`)), `train ${c.train}`, 20000);
}

async function train(c, row) {
  status(`Checking ${c.cls}…`);
  (await until(() => $$('.pre-avl', row).find((e) => e.innerText.includes(classCode(c))), c.cls)).click();
  // Catches IRCTC's poetry, like "Date outside Tatkal ARP- (50018)".
  const failed = () => row.innerText.match(/^.*- \(\d{5}\)$/m);
  const cell = await until(() => $$('td .pre-avl', row).find((e) => e.innerText.includes(dayMonth(c))) || failed(), `availability for ${dayMonth(c)}`, 20000);
  if (!(cell instanceof Element)) throw new Error(`IRCTC says: ${cell[0]}`);
  cell.click();
  (await until(() => $$('button.train_Search:not(.disable-book)', row)[0], `an active Book Now (IRCTC shows ${cell.innerText.split('\n').pop()})`, 5000)).click();
  status('Log in or answer the IRCTC message if one appears');
}

const classCode = (c) => c.cls.match(/\(\w+\)/)[0];

const dayMonth = (c) => {
  const d = new Date(c.date + 'T00:00');
  return `${String(d.getDate()).padStart(2, '0')} ${d.toLocaleString('en-US', { month: 'short' })}`;
};

async function passengers(c) {
  status('Filling passengers…');
  const rows = () => $$('app-passenger');
  await until(() => rows().length, 'the passenger form');
  for (let i = 0; i < c.pax.length; i++) {
    if (!rows()[i]) {
      $$('app-passenger-input a').find((a) => /add passenger/i.test(a.innerText)).click();
      await until(() => rows()[i], 'a new passenger row');
    }
    const p = c.pax[i], r = rows()[i];
    const name = $('p-autocomplete[formcontrolname=passengerName] input', r);
    if (!name.readOnly) {
      await setVal(name, p.name);
      name.blur();
      await setVal($('input[formcontrolname=passengerAge]', r), p.age);
      await setVal($('select[formcontrolname=passengerGender]', r), p.gender);
    }
    await setVal($('select[formcontrolname=passengerBerthChoice]', r), p.berth);
  }
  // Insurance only shows up on AVAILABLE/RAC tickets. On WL, even IRCTC doesn't think you're boarding.
  const insure = $('[name^=travelInsuranceOpted]') && await until(() => $(`p-radiobutton[id^=travelInsuranceOpted${c.insurance}] .ui-radiobutton-box`), 'the insurance choice');
  insure?.click();
  $('p-radiobutton[name=paymentType][id="2"] .ui-radiobutton-box').click();
  await sleep(PACE);
  if (insure && !insure.classList.contains('ui-state-active')) throw new Error('Insurance choice did not stick. Select it and press Continue');
  // Trust nobody. Especially not a form that just said it saved your name.
  c.pax.forEach((p, i) => {
    const r = rows()[i];
    if ($('p-autocomplete input', r).value.toUpperCase() !== p.name.toUpperCase() || $('input[formcontrolname=passengerAge]', r).value !== p.age)
      throw new Error(`Passenger ${i + 1} does not match the popup. Fix it and press Continue`);
  });
  $$('app-passenger-input button[type=submit]').find(shown).click();
  status('Loading the review page…');
}

async function review() {
  const go = await until(() => $$('app-review-booking button[type=submit]').find(shown), 'Continue on the review page');
  await sleep(300);
  // A visible input or a dead Continue means captcha or OTP. Your turn, human.
  if (go.disabled || $$('app-review-booking input').some(shown)) return status('Type the captcha/OTP and press Continue');
  go.click();
  status('Loading payment…');
}

async function payment(c) {
  const root = await until(() => $('app-payment-options'), 'payment options');
  (await until(() => $$('.bank-type', root).find((e) => /Multiple Payment Service/.test(e.innerText)), 'Multiple Payment Service')).click();
  (await until(() => $$('.bank-text', root).find((e) => shown(e) && e.innerText.trim() === c.gateway), c.gateway)).click();
  // Wrong train, class, quota, date or name? Not one rupee.
  const text = root.innerText.toUpperCase();
  const missing = [`(${c.train})`, classCode(c), `| ${c.quota} |`, dayMonth(c), ...c.pax.map((p) => p.name)].filter((s) => !text.includes(s.toUpperCase()));
  if (missing.length) throw new Error(`Payment page does not show: ${missing.join(', ')}. Not paying`);
  (await until(() => $$('button.btn-primary', root).find((b) => shown(b) && /Pay & Book/.test(b.innerText)), 'Pay & Book')).click();
  badge.remove();
}

async function run(c) {
  runId++;
  try {
    if (!at(/train-search|train-list|psgninput|reviewBooking|bkgPaymentOptions/)) return location.assign('/nget/train-search');
    const searching = at(/train-search|train-list/);
    if (searching) await login();
    disarm();
    if (searching) await train(c, await journey(c));
    await until(() => at(/psgninput|reviewBooking|bkgPaymentOptions/), '', 0);
    if (at(/psgninput/)) await passengers(c);
    await until(() => at(/reviewBooking|bkgPaymentOptions/), '', 0);
    if (c.stop === 'review') return status('Stopped at review, as ordered. The rest is on you', 'close');
    if (at(/reviewBooking/)) await review();
    await until(() => at(/bkgPaymentOptions/), '', 0);
    await payment(c);
  } catch (e) {
    if (e.message === 'stopped') return;
    // IRCTC swears you're logged in until you actually ask for something. So sign in again, once. We have dignity.
    if (expired() && !(await chrome.storage.local.get('retried')).retried) {
      await chrome.storage.local.set({ armed: Date.now(), retried: true });
      return location.assign('/nget/train-search');
    }
    disarm();
    status(e.message, 'close');
  }
}

// Start "arms" for 2 minutes, so a run survives IRCTC reloading itself before login for no damn reason.
const disarm = () => chrome.storage.local.remove('armed');
async function startIfArmed() {
  const { cfg, armed } = await chrome.storage.local.get(['cfg', 'armed']);
  if (cfg && armed > Date.now() - 120000) run(cfg);
}
chrome.runtime.onMessage.addListener((_, __, reply) => { startIfArmed(); reply(true); });
startIfArmed();
console.log('%cSnooping in the console? Seats are selling out. Go pay.', 'font:700 18px system-ui;color:#ff8a1f');
