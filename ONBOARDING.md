# Onboarding — daily story cards to your Telegram

This gets you from a fresh clone to **fresh story cards arriving in your Telegram
every morning at a time you pick**. About 10 minutes, one-time.

You'll: install → connect your own Telegram bot → test → schedule.

---

## 0. Prerequisites

- **Node.js 18 or newer** — check with `node -v`. ([nodejs.org](https://nodejs.org))
- **git** — to clone this repo.
- A **Telegram account** (on your phone or desktop).

---

## 1. Clone & install

```bash
git clone <your-repo-url> tg-stories
cd tg-stories
npm install          # installs Chromium (used to render the PNGs) — takes a minute
```

Render the sample deck to confirm everything works:

```bash
npm run showcase     # writes PNGs into ./output/
```

Open the `output/` folder — you should see the iREV cards. If you do, you're good.

---

## 2. Create YOUR Telegram bot (this is the part that sends you the cards)

The tool sends cards through **your own** Telegram bot — you own it, you control it,
nothing routes through anyone else.

1. In Telegram, open **[@BotFather](https://t.me/BotFather)**.
2. Send `/newbot`. Pick a name (e.g. *iREV Daily Stars*) and a username ending in `bot`.
3. BotFather replies with a **token** that looks like `123456789:AAE...`. **Copy it.**
4. Now open **[@userinfobot](https://t.me/userinfobot)** and press Start. It replies
   with your numeric **Id** (e.g. `123456789`). **Copy it.**
5. Finally, **open your new bot** (tap its link from BotFather) and press **Start**.
   This one tap is required — a bot can't message you until you've started it.

> Want the cards to land in a **channel or group** instead of your DMs? Add your bot
> to that channel as an admin, and use the channel's id (starts with `-100…`) in step 3
> below. For personal use, your own Id from @userinfobot is simplest.

---

## 3. Plug in your bot

Copy the settings template and fill in the two values from step 2:

```bash
cp .env.example .env
```

Open `.env` and set:

```
TG_BOT_TOKEN=123456789:AAE...     # from BotFather
TG_CHAT_ID=123456789              # from @userinfobot
```

Leave the rest as-is for now. (`.env` is git-ignored, so your token stays private.)

---

## 4. Test it — send yourself the cards right now

```bash
npm run daily
```

This renders the deck and DMs every card to your Telegram. Within a few seconds you
should get the PNGs from your bot. **That's the whole daily flow, run once by hand.**

To post one to your Story: open the image in Telegram → **Add to Story** (2 seconds).

---

## 5. Schedule it — automatic every day at your time

Pick a time (24-hour clock, your server's local time):

```bash
node schedule.js --time 08:00     # every day at 8:00 AM
```

That's it — a background job now renders and sends the cards daily. Manage it with:

```bash
node schedule.js --status         # show the current schedule
node schedule.js --off            # stop the daily send
node schedule.js --time 07:30     # change the time (just run it again)
```

> The scheduler uses `cron`, so the machine needs to be **on** at that time. Run it on
> an always-on box (a cheap VPS, an office PC, etc.). On a laptop that sleeps, it fires
> the next time the machine is awake.

---

## 6. Make the cards your own

**Edit the words:** open `examples/irev-showcase.json`. Each `{ ... }` block is one
card. For the horoscope cards, change `sign`, `dateRange`, `prediction`, and
`cosmicTip`. Re-run `npm run daily` to preview + send. Point `.env`'s `DATA=` at a
different JSON file to swap decks entirely.

**Change the look** (colors, font, logo): see the **Customizing per client** and
**Real images, logos & backgrounds** sections of [`README.md`](README.md).

**Card fields** (what each JSON key does) are documented in `README.md` too.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `deliver.js` prints `chat not found` / `bot was blocked` | You didn't press **Start** on your own bot (step 2.5), or the `TG_CHAT_ID` is wrong. |
| `Need --token and --chat` | `.env` is missing or `TG_BOT_TOKEN` / `TG_CHAT_ID` aren't set. |
| Nothing arrives, no error | Check the id is the numeric one from @userinfobot, not your @username. |
| Scheduled job never fires | The machine was off/asleep at that time, or `cron` isn't running. Check `node schedule.js --status` and the machine's clock/timezone. |
| Render fails / blank cards | Run `npm install` again; you need network the first time so the web font can load. |
| Cron job logs | `logs/daily.log` in the repo folder. |

Stuck? The daily log at `logs/daily.log` shows exactly what each run did.
