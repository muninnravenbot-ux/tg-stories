#!/usr/bin/env node
// =============================================================================
// TG-Stories — daily scheduler
// Installs (or removes) a cron job that renders + delivers your cards to
// Telegram every day at the time you choose. Wraps `crontab` so you never
// have to hand-edit it.
//
//   node schedule.js --time 08:30     # send daily at 08:30 (server local time)
//   node schedule.js --status         # show the current schedule
//   node schedule.js --off            # remove the daily job
//
// The cron entry runs run-daily.sh, which reads your .env (bot token + chat id)
// and sends the day's PNGs. Times use the machine's local timezone.
// =============================================================================

const { execSync } = require('child_process');
const path = require('path');

const MARK = '# tg-stories-daily';               // tag so we only touch our own line
const repo = __dirname;
const logFile = path.join(repo, 'logs', 'daily.log');

function has(flag) { return process.argv.includes(flag); }
function opt(name) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : undefined; }
function readCron() { try { return execSync('crontab -l 2>/dev/null', { encoding: 'utf-8' }); } catch { return ''; } }
function writeCron(text) { execSync('crontab -', { input: text === '' ? '' : (text.endsWith('\n') ? text : text + '\n') }); }
function withoutOurs(text) { return text.split('\n').filter(l => l && !l.includes(MARK)).join('\n'); }

if (has('--status')) {
  const ours = readCron().split('\n').filter(l => l.includes(MARK));
  console.log(ours.length ? 'Scheduled:\n  ' + ours.join('\n  ') : 'No tg-stories daily job scheduled.');
  process.exit(0);
}

if (has('--off')) {
  const rest = withoutOurs(readCron());
  writeCron(rest ? rest + '\n' : '');
  console.log('Removed the tg-stories daily job.');
  process.exit(0);
}

const time = opt('time');
const m = time && time.match(/^(\d{1,2}):(\d{2})$/);
if (!m) {
  console.error('Usage:\n  node schedule.js --time HH:MM   (24h clock, server local time)\n  node schedule.js --status\n  node schedule.js --off');
  process.exit(2);
}
const hour = Number(m[1]);
const min = Number(m[2]);
if (hour > 23 || min > 59) { console.error('Invalid time — hour must be 0-23, minute 0-59.'); process.exit(2); }

const line = `${min} ${hour} * * * cd ${repo} && bash run-daily.sh >> ${logFile} 2>&1 ${MARK}`;
const rest = withoutOurs(readCron());
writeCron((rest ? rest + '\n' : '') + line + '\n');

const hh = String(hour).padStart(2, '0');
const mm = String(min).padStart(2, '0');
console.log(`Scheduled  Cards will render + send every day at ${hh}:${mm} (server local time).`);
console.log('Verify with:  node schedule.js --status');
console.log('Logs:         ' + logFile);
