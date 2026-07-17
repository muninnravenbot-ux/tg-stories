#!/usr/bin/env node
// =============================================================================
// TG-Stories — Delivery
// Sends rendered card PNGs to a client via their Telegram bot. Default is
// sendDocument (delivers the pristine 1080x1920 PNG, no Telegram compression);
// pass --photo to send as a compressed in-chat photo instead.
//
//   node deliver.js --token <BOT_TOKEN> --chat <CHAT_ID> --dir output
//   (or set TG_BOT_TOKEN / TG_CHAT_ID in the environment)
//
// Get a bot token from @BotFather; the client's numeric chat id from @userinfobot
// (they just message that bot). The bot must have been /start-ed by the client once.
// Typical use: a daily cron renders the card(s) then runs this to DM them the client.
// =============================================================================

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function arg(n, d) { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; }

const token = arg('token', process.env.TG_BOT_TOKEN);
const chat = arg('chat', process.env.TG_CHAT_ID);
const dir = arg('dir', 'output');
const caption = arg('caption', '');
const asPhoto = process.argv.includes('--photo');

if (!token || !chat) { console.error('Need --token and --chat (or TG_BOT_TOKEN / TG_CHAT_ID).'); process.exit(2); }

const files = fs.readdirSync(dir).filter(f => /\.(png|jpe?g)$/i.test(f)).sort();
if (!files.length) { console.error(`No images in ${dir}.`); process.exit(1); }

const method = asPhoto ? 'sendPhoto' : 'sendDocument';
const field = asPhoto ? 'photo' : 'document';
let sent = 0;

for (const f of files) {
  const fp = path.join(dir, f);
  const args = ['-sS', `https://api.telegram.org/bot${token}/${method}`,
    '-F', `chat_id=${chat}`, '-F', `${field}=@${fp}`];
  if (caption) args.push('-F', `caption=${caption}`);
  try {
    const out = execFileSync('curl', args, { encoding: 'utf-8' });
    const ok = JSON.parse(out).ok;
    console.log(`${ok ? '✓' : '✗'} ${f}${ok ? '' : ' — ' + out.slice(0, 160)}`);
    if (ok) sent++;
  } catch (e) {
    console.log(`✗ ${f} — ${e.message.slice(0, 120)}`);
  }
}
console.log(`Delivered ${sent}/${files.length} to chat ${chat}.`);
