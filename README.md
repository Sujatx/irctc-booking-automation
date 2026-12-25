<p align="center">
  <img src="icons/icon.svg" width="120" alt="Unbothered face">
</p>

<h1 align="center">IRCTC Booking Automation</h1>

<p align="center">Fill details prior and when the clock hits 10 AM - hit the book button to snatch the seat asap.</p>

Tatkal sells out while you're still typing your own name. Stop typing.

## What it does

You hit **Start**. It logs in, searches, picks your train, fills everyone in, and drops you at the payment gateway.

You do the captcha, the OTP and the paying. It's a bot, not your dad.

## Setup

1. Download this repo.
2. Copy `env.example.json`, name it `env.json`, put your IRCTC login in it.
3. Go to `chrome://extensions` (Brave: `brave://extensions`) and turn on Developer mode.
4. Click **Load unpacked** and pick this folder.
5. Open IRCTC once and give it ten seconds. The extension borrows the station list.

## Use

1. Click the extension and fill in your trip. It remembers.
2. **9:58** - hit Start. It logs you in, then whines that Tatkal isn't open.
3. **10:00** - hit Start again. Go.
4. Pay. Fast.

10 AM is for AC. Sleeper opens at 11.

## The popup

- **Stations:** type a name or a code, pick from the list. No more memorising `NDLS`.
- **☆ Save:** keeps a route and train as a favourite. One tap next time. **⇄** flips it for the trip back.
- **Only confirmed berths:** ticks IRCTC's own box. IRCTC only offers that box when there are seats, so without it the bot stops. On General it stops even earlier, at the search results.
- **Insurance:** 45 paise of optimism.
- **Fast:** no pauses between steps. Login stays at normal speed. Quicker, and easier for IRCTC to notice.
- **Stop before payment:** parks on the review page. Use it for a dry run.

## When things break

IRCTC will break. The bot gets back up: same page first, then from search, four tries before it gives up and tells you why. When IRCTC plainly says no (Tatkal not open, no confirmed seats), it stops right away.

It never retries after **Pay & Book**, so it can't pay twice. It won't resend a password IRCTC hasn't accepted.

Want it to stop? Click the tab at the top. The orange glow around the page means the bot is driving. Reloading the page won't save you.

The "pick your language" popup is thrown out before it can bother you.

## Fine print

- `env.json` is your password in plain text. Share it and you deserve what happens.
- IRCTC hates bots and can block your account. Your account, your problem.
- It can't make seats exist. Waitlist is between you and God.
