<p align="center">
  <img src="icons/icon.svg" width="120" alt="Unbothered face">
</p>

<h1 align="center">IRCTC Booking Automation</h1>

<p align="center">Fill details prior and when the clock hits 10 AM - hit the book button to snatch the seat asap.</p>

Tatkal sells out while you're still typing your own name. Stop typing.

## What it does

You hit **Start**. It logs in, searches, picks your train, fills everyone in, and drops you at the payment page.

You do the captcha, the OTP and the paying. It's a bot, not your dad.

## Setup

1. Download this repo.
2. Copy `env.example.json`, name it `env.json`, put your IRCTC login in it.
3. Go to `chrome://extensions` (Brave: `brave://extensions`) and turn on Developer mode.
4. Click **Load unpacked** and pick this folder.

## Use

1. Click the extension and fill in your trip. It remembers.
2. **9:58** - hit Start. It logs you in, then whines that Tatkal isn't open.
3. **10:00** - hit Start again. Go.
4. Pay. Fast.

10 AM is for AC. Sleeper opens at 11.

## Fine print

- `env.json` is your password in plain text. Share it and you deserve what happens.
- Too fast or too slow? Change `PACE` in `src/content.js`.
- IRCTC hates bots and can block your account. Your account, your problem.
- It can't make seats exist. Waitlist is between you and God.
