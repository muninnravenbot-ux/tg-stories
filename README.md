# TG-Stories — Story Card Maker

Renders **9:16 (1080×1920) story cards** as PNGs — a **front** card (icon + eyebrow +
big headline + attribution) and an optional **back** card (hook + body + call-to-action).
Same engine behind Muninn's morning stoic cards, generalized and rebrandable for any client.

> **New here / setting up daily delivery to your Telegram?** Start with
> **[ONBOARDING.md](ONBOARDING.md)** — clone → connect your own Telegram bot → schedule
> a daily send at the time you pick. The rest of this README is the reference manual.

Front | Back
:---:|:---:
icon · eyebrow · **HEADLINE** · attribution | icon · eyebrow · **HOOK** · body · footer · CTA

## Setup

```bash
cd TG-Stories
npm install          # installs puppeteer (bundles Chromium)
npm run example      # renders the sample cards to ./output/
```

(Running inside the Muninn box, it auto-falls back to `huginn/node_modules/puppeteer`, so
`npm install` isn't strictly required here — but do it for a standalone client deployment.)

## Making cards

**From JSON (recommended — one file, many cards, easy to batch/automate):**

```bash
node render-card.js --data examples/example.json --output-dir output
```

The JSON is one card object or an array of them. Classic and proof cards use `headline`;
horoscope cards use `prediction` instead.

| Field | Card | Meaning |
|---|---|---|
| `name` | — | output filename prefix → `<name>-front.png` / `<name>-back.png` |
| `layout` | front | opt-in rich preset: `proof-velocity`, `proof-modular`, `proof-integrations`, or `horoscope`; omit for the classic template |
| `visual` | rich front | local transparent PNG used as foreground artwork |
| `eyebrow` | front+back | small uppercase label under the icon |
| `icon` | front+back | icon key from `icons.js` (`SPARK`, `WISDOM`, …) — omit for none |
| `headline` | front | classic/proof main line; font auto-shrinks on the classic template |
| `stat` | proof front | oversized numeric proof point |
| `subhead` | proof front | supporting copy below the main proof statement |
| `sign` | horoscope | astrology sign name |
| `dateRange` | horoscope | display dates for the sign |
| `prediction` | horoscope | main horoscope prediction copy |
| `cosmicTip` | horoscope | short product-aware tip in the bordered tip block |
| `attribution` | front | name / brand line near the bottom |
| `attributionSub` | front | smaller sub-line (e.g. `@handle`) |
| `backEyebrow` | back | overrides `eyebrow` on the back only |
| `hook` | back | bold uppercase header on the back |
| `body` | back | paragraph(s); use `\n\n` to split paragraphs |
| `footerLabel` | back | small accent label above the CTA (e.g. `TODAY`, `TRY IT`) |
| `cta` | proof front / classic back | short proof-card CTA, or the call-to-action line on a classic back |

A classic **back card is only produced if** `hook`, `body`, or `cta` is present — so
quote-only cards stay single-sided automatically. Rich layouts are front-only; on a proof
layout, `cta` belongs to the front card.

**From inline flags (quick one-offs):**

```bash
node render-card.js --headline "Your big line" --eyebrow "TIP" --icon SPARK \
  --attribution "Client Name" --hook "The point" --body "Line one.\\n\\nLine two." \
  --cta "Follow for daily drops" --output-dir output
```

## Customizing per client (this is the whole job)

1. **Brand look → `config.js`**: colours (`bg`, `accent`, `text`, `body`, `muted`, `sep`),
   `font` + `fontUrl` (any Google Font), `paperGrain` on/off, canvas size.
2. **Icons → `icons.js`**: add the client's own inline-SVG marks. Use `${accent}` for
   strokes/fills so they follow the theme automatically. Reference by key via `icon`.
3. **Layout/structure → `render-card.js`**: `frontHtml()` / `backHtml()` are plain HTML
   template strings — add a logo image, change spacing, add a third card type, etc.
4. **Content → a JSON file** the client (or an automation) fills in.

Everything is plain Node + HTML/CSS rendered by headless Chromium — no build step, no
framework. Fonts load from Google Fonts (needs network at render time); to go fully
offline, self-host the font with `@font-face` in the templates.

## Real images, logos & backgrounds (how far it goes)

Cards are real HTML/CSS rendered by Chromium, so they can composite anything a web page
can — not just text + SVG. Per-card image fields:

| Field | Effect |
|---|---|
| `bg` | full-bleed background image (photo, gradient, texture) — `object-fit: cover` |
| `overlay` | dark scrim over `bg` for text legibility (on by default when `bg` is set; `false` to disable) |
| `logo` | a logo image shown top-centre (use a light-on-dark logo for dark themes) |
| `visual` | transparent foreground artwork used by rich layouts |

Image paths are relative to where you run the command (or absolute). Local files are
inlined automatically, so no web server is needed.

**Generating on-brand backgrounds/assets with Codex** (or any image-gen): produce a dark,
calm 1080×1920 background in the brand palette, drop it in `assets/`, reference it as `bg`.
Keep the visual interest toward the edges so headlines stay readable over the middle. See
`examples/irev.json` for a full worked brand (iREV) using a real logo + generated backgrounds.

## Per-client themes (`--config`)

One renderer, many brands — keep a config file per client and select it:

```bash
node render-card.js --config config.irev.js --data examples/irev.json --output-dir output
```

`config.irev.js` is a real example: iREV's navy/electric-blue/mint palette, Open Sans font,
dark theme, a navy scrim, and a logo height. Copy it per client and edit the palette.

## Delivery — daily bot to the client

The client posts manually; the bot just sends them the day's cards.

```bash
node deliver.js --token <BOT_TOKEN> --chat <CHAT_ID> --dir output
```

For every delivery, render into a new empty or versioned directory and verify its exact PNG
count before sending. `deliver.js` sends every matching image in the selected directory, so
never deliver from a reused shared `output/` folder. Run the send command once; do not resend
merely to verify delivery.

- `sendDocument` by default → the client gets the **uncompressed** 1080×1920 PNG to post.
  Add `--photo` to send a compressed in-chat preview instead.
- Token from **@BotFather**; the client's numeric chat id from **@userinfobot**. The client
  must `/start` the bot once so it's allowed to message them.
- Real pipeline: a daily cron runs `render-card.js` then `deliver.js` → the client wakes up
  to fresh cards in Telegram and taps **Add to Story** (or posts to their channel).

## Notes
- Output lands in `./output/` (or `--output-dir`). Text-only ~500–700KB; over a photo bg it
  compresses smaller. All 1080×1920 (9:16).
- The 2.5s wait in `shoot()` lets the web font load before the screenshot — keep it.
- Telegram tip: front + back work well as a 2-frame story or swipe. Bot API can't auto-publish
  ephemeral *Stories* — deliver the image and the client taps "Add to Story" (2 seconds).
