#!/usr/bin/env node
// =============================================================================
// TG-Stories — Story Card Renderer
// Renders 9:16 story cards (front + optional back) to PNG via headless Chromium.
// Because cards are real HTML/CSS, they can composite anything a web page can:
// full-bleed photo/background images, a logo, gradient scrims, plus text + icons.
//
// Content: --data <file.json> (one card or an array) OR inline --flags.
// Theme:   --config <file.js> (default ./config.js) — one config per client/brand.
//
// Card fields (all optional except `headline`):
//   FRONT: eyebrow, icon, headline, attribution, attributionSub
//   BACK:  backEyebrow, hook, body (\n\n = paragraph break), footerLabel, cta
//   IMAGE LAYERS (front+back): bg (full-bleed image path), overlay (scrim on/off,
//          default on when bg set), logo (image path, shown top-centre)
//   name:  output filename prefix. A back renders only if hook/body/cta present.
//
// Image paths are resolved relative to where you run the command (cwd), or absolute.
// =============================================================================

const path = require('path');
const fs = require('fs');

// --config is read before the module config loads, so one renderer serves many brands.
function preArg(name, def) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; }
const C = require(path.resolve(preArg('config', path.join(__dirname, 'config.js'))));
const ICONS = require('./icons')(C.accent);

let puppeteer;
try { puppeteer = require(C.chromiumPath || 'puppeteer'); }
catch (e) { puppeteer = require('/home/din/huginn/node_modules/puppeteer'); }

// ---- CLI ----------------------------------------------------------------------
function parseArgs() {
  const args = {}; const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 2) args[argv[i].replace(/^--/, '')] = argv[i + 1];
  return args;
}

// ---- helpers ------------------------------------------------------------------
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function formatText(s) { return esc(s).replace(/\\n\\n/g, '\n\n'); }
function formatParagraphs(s) {
  return esc(s).split(/\\n\\n|\n\n/).filter(p => p.trim())
    .map(p => `<span style="display:block;text-wrap:balance;margin-bottom:0.6em;">${p.trim()}</span>`).join('');
}
// Inline a local image as a data URI so headless Chromium resolves it without a web server.
function imgDataUri(p) {
  if (!p) return '';
  const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  const buf = fs.readFileSync(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime = ext === '.svg' ? 'image/svg+xml' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg'
    : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

// adaptive sizing
function headlineSize(t) { const n = (t || '').length; return n < 55 ? 110 : n < 80 ? 96 : n < 120 ? 78 : n < 180 ? 64 : n < 280 ? 52 : 42; }
function bodyStyle(t) {
  const n = (t || '').length;
  if (n < 200) return { font: 56, line: 1.5, gap: 44 };
  if (n < 350) return { font: 52, line: 1.45, gap: 40 };
  if (n < 500) return { font: 48, line: 1.4, gap: 36 };
  if (n < 650) return { font: 44, line: 1.38, gap: 32 };
  return { font: 40, line: 1.35, gap: 28 };
}
function hookSize(t) { const n = (t || '').length; return n < 30 ? 72 : n < 50 ? 64 : 56; }
function ctaSize(t) { const n = (t || '').length; return n < 80 ? 44 : n < 140 ? 40 : n < 200 ? 36 : 32; }

const GRAIN = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="300" height="300" filter="url(#g)" opacity="0.06"/></svg>`;
const PAPER = C.paperGrain
  ? `background:${C.bg};background-image:url('data:image/svg+xml,${encodeURIComponent(GRAIN)}');`
  : `background:${C.bg};`;
const SCRIM = C.scrim || 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.6) 100%)';

const RICH_LAYOUTS = new Set([
  'proof-velocity',
  'proof-modular',
  'proof-integrations',
  'horoscope',
]);

// Keep brand marks and calls to action clear of Telegram's author/progress UI
// and reply/reaction controls when the rendered image is posted as a Story.
const STORY_SAFE_ZONE = Object.freeze({ top: 170, bottom: 240 });

const PROOF_PRESETS = {
  'proof-velocity': {
    className: 'velocity',
    visualStyle: 'width:920px;height:920px;right:-120px;bottom:350px;',
  },
  'proof-modular': {
    className: 'modular',
    visualStyle: 'width:880px;height:880px;right:-30px;bottom:250px;',
  },
  'proof-integrations': {
    className: 'integrations',
    visualStyle: 'width:830px;height:830px;right:-170px;bottom:300px;',
  },
};

const HOROSCOPE_THEMES = Object.freeze({
  aries: Object.freeze({
    key: 'aries', paper: '#FFF3E3', ink: '#000932', spot: '#F05A45', accent: '#0F5EF7', wash: '#FFD5C6',
  }),
  gemini: Object.freeze({
    key: 'gemini', paper: '#F4F3FF', ink: '#000932', spot: '#6633CB', accent: '#008B70', wash: '#DED7FF',
  }),
  virgo: Object.freeze({
    key: 'virgo', paper: '#F2F7E9', ink: '#000932', spot: '#0F5EF7', accent: '#9B6700', wash: '#D8EAD0',
  }),
  default: Object.freeze({
    key: 'default', paper: '#F7F2E8', ink: '#000932', spot: '#0F5EF7', accent: '#008B70', wash: '#DDE5F4',
  }),
});

const HOROSCOPE_VISUAL_STYLES = Object.freeze({
  aries: 'width:630px;height:630px;right:8px;top:510px;transform:rotate(3deg);',
  gemini: 'width:660px;height:660px;left:210px;top:500px;',
  virgo: 'width:620px;height:620px;left:18px;top:530px;transform:rotate(-3deg);',
  default: 'width:620px;height:620px;right:25px;top:520px;',
});

function isRichLayout(layout) {
  return RICH_LAYOUTS.has(layout);
}

function isProofLayout(layout) {
  return isRichLayout(layout) && layout.startsWith('proof-');
}

function visualLayer(d, style) {
  if (!d.visual) return '';
  return `<img class="story-visual" src="${imgDataUri(d.visual)}" alt="" style="${style}">`;
}

function horoscopeTheme(sign) {
  const key = String(sign == null ? '' : sign).trim().toLowerCase();
  return HOROSCOPE_THEMES[key] || HOROSCOPE_THEMES.default;
}

function hasCopy(value) {
  return String(value == null ? '' : value).trim().length > 0;
}

function hasRenderableFront(d) {
  if (d.layout === 'horoscope') return hasCopy(d.prediction);
  if (isProofLayout(d.layout)) return hasCopy(d.headline) || hasCopy(d.stat);
  return hasCopy(d.headline);
}

function frontRequirement(d) {
  if (d.layout === 'horoscope') return '"prediction"';
  if (isProofLayout(d.layout)) return '"headline" or "stat"';
  return '"headline"';
}

function shouldRenderBack(d) {
  if (isRichLayout(d.layout)) return false;
  return Boolean(d.hook || d.body || d.cta);
}

function sep(margin) { return `<div style="width:100px;height:3px;background:${C.sep};border-radius:2px;margin:${margin};flex-shrink:0;"></div>`; }
function logoTop(d) {
  if (!d.logo) return '';
  const h = C.logoHeight || 70;
  return `<img src="${imgDataUri(d.logo)}" style="height:${h}px;width:auto;margin-bottom:36px;flex-shrink:0;">`;
}
function eyebrow(label, icon) {
  if (!label && !icon) return '';
  const iconSvg = icon && ICONS[icon] ? ICONS[icon] : '';
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:20px;flex-shrink:0;">
    ${iconSvg}
    ${label ? `<span style="font-family:${C.font};font-size:36px;font-weight:700;color:${C.accent};text-transform:uppercase;letter-spacing:5px;">${esc(label)}</span>` : ''}
  </div>`;
}
// Wrap content in the layered card: [bg image] → [scrim] → [content]. Falls back to
// the flat/paper background when no bg image is given.
function shell(d, padding, inner) {
  const hasBg = !!d.bg;
  const bgImg = hasBg ? `<img src="${imgDataUri(d.bg)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;">` : '';
  const scrim = (hasBg && (d.overlay === undefined || d.overlay)) ? `<div style="position:absolute;inset:0;background:${SCRIM};z-index:1;"></div>` : '';
  return `<div style="position:relative;width:${C.W}px;height:${C.H}px;overflow:hidden;${hasBg ? `background:${C.bg};` : PAPER}">
    ${bgImg}${scrim}
    <div style="position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;padding:${padding};">
      ${logoTop(d)}${inner}
    </div>
  </div>`;
}

// ---- templates ----------------------------------------------------------------
function page(bodyHtml) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><link href="${C.fontUrl}" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box;}body{width:${C.W}px;height:${C.H}px;overflow:hidden;}</style></head><body>${bodyHtml}</body></html>`;
}

function richPage(bodyHtml, css) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box;}
html,body{width:${C.W}px;height:${C.H}px;overflow:hidden;}
body{font-family:'Open Sans',sans-serif;-webkit-font-smoothing:antialiased;}
${css}
</style></head><body>${bodyHtml}</body></html>`;
}

function richLogo(d) {
  if (!d.logo) return '';
  const surface = path.basename(d.logo).toLowerCase().includes('light') ? 'dark' : 'light';
  return `<div class="brand-lockup brand-lockup--${surface}"><img class="brand-logo" src="${imgDataUri(d.logo)}" alt="IREV"></div>`;
}

function proofFrontHtml(d) {
  const preset = PROOF_PRESETS[d.layout];
  if (!preset) return frontHtml(d);
  const art = visualLayer(d, preset.visualStyle);
  const html = `<main class="proof-card proof-card--${preset.className}" data-layout="rich-${esc(d.layout)}">
    <div class="proof-grid" aria-hidden="true"></div>
    <div class="proof-orbit proof-orbit--one" aria-hidden="true"></div>
    <div class="proof-orbit proof-orbit--two" aria-hidden="true"></div>
    <header class="proof-header">
      ${richLogo(d)}
      <span class="proof-index">PARTNER PERFORMANCE / LIVE</span>
    </header>
    <section class="proof-copy">
      ${d.eyebrow ? `<p class="proof-eyebrow">${esc(d.eyebrow)}</p>` : ''}
      ${d.stat ? `<p class="proof-stat">${esc(d.stat)}</p>` : ''}
      ${d.headline ? `<h1 class="proof-headline">${esc(d.headline)}</h1>` : ''}
      ${d.subhead ? `<p class="proof-subhead">${esc(d.subhead)}</p>` : ''}
    </section>
    ${art}
    ${d.cta ? `<footer class="proof-footer"><span>${esc(d.cta)}</span><b aria-hidden="true">↗</b></footer>` : ''}
  </main>`;

  const css = `
.proof-card{position:relative;width:${C.W}px;height:${C.H}px;overflow:hidden;padding:${STORY_SAFE_ZONE.top}px 72px 70px;color:#fff;isolation:isolate;}
.proof-card::before,.proof-card::after{content:'';position:absolute;pointer-events:none;z-index:-1;}
.proof-header{position:relative;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:32px;}
.brand-lockup{display:flex;align-items:center;justify-content:center;width:190px;height:64px;padding:14px 22px;border-radius:999px;box-shadow:0 18px 55px rgba(0,9,50,.18);}
.brand-lockup--dark{background:#000932;}.brand-lockup--light{background:#fff;}
.brand-logo{display:block;max-width:100%;max-height:36px;width:auto;height:auto;}
.proof-index{font-size:20px;font-weight:700;letter-spacing:3.2px;white-space:nowrap;}
.proof-copy{position:relative;z-index:4;margin-top:72px;width:850px;}
.proof-eyebrow{display:inline-block;padding:13px 20px;border:2px solid currentColor;border-radius:999px;font-size:23px;font-weight:800;line-height:1;letter-spacing:3.5px;text-transform:uppercase;}
.proof-stat{margin-top:38px;font-size:286px;font-weight:800;line-height:.82;letter-spacing:-20px;white-space:nowrap;}
.proof-headline{max-width:850px;margin-top:34px;font-size:74px;font-weight:800;line-height:1.02;letter-spacing:-3.4px;text-transform:uppercase;text-wrap:balance;}
.proof-stat+.proof-headline{margin-top:44px;font-size:62px;max-width:760px;}
.proof-subhead{max-width:690px;margin-top:34px;font-size:35px;font-weight:600;line-height:1.35;text-wrap:balance;}
.story-visual{position:absolute;z-index:3;display:block;object-fit:contain;pointer-events:none;}
.proof-footer{position:absolute;z-index:6;left:72px;right:72px;bottom:${STORY_SAFE_ZONE.bottom + 20}px;display:flex;align-items:center;justify-content:space-between;padding:28px 34px;border-radius:22px;font-size:27px;font-weight:800;letter-spacing:2.8px;text-transform:uppercase;}
.proof-footer b{font-size:40px;line-height:1;}
.proof-grid{position:absolute;inset:0;z-index:-2;pointer-events:none;}
.proof-orbit{position:absolute;border:2px solid currentColor;border-radius:999px;opacity:.2;pointer-events:none;z-index:1;}
.proof-card--velocity{background:radial-gradient(circle at 86% 51%,rgba(15,94,247,.48),transparent 32%),radial-gradient(circle at 23% 8%,rgba(102,51,203,.32),transparent 30%),#000932;}
.proof-card--velocity::before{width:430px;height:430px;right:-160px;top:260px;border:90px solid rgba(0,238,181,.12);border-radius:50%;}
.proof-card--velocity::after{width:210px;height:28px;left:71px;bottom:445px;background:#00eeb5;transform:skewX(-24deg);}
.proof-card--velocity .proof-grid{background-image:linear-gradient(rgba(255,255,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.055) 1px,transparent 1px);background-size:86px 86px;mask-image:linear-gradient(to bottom,#000 0%,transparent 90%);}
.proof-card--velocity .proof-index{color:#8ca3dc;}
.proof-card--velocity .proof-eyebrow{color:#00eeb5;background:rgba(0,238,181,.07);}
.proof-card--velocity .proof-stat{color:#fff;text-shadow:0 18px 65px rgba(15,94,247,.38);}
.proof-card--velocity .proof-subhead{color:#c7d2ec;}
.proof-card--velocity .proof-footer{color:#000932;background:#00eeb5;box-shadow:0 28px 80px rgba(0,238,181,.22);}
.proof-card--velocity .proof-orbit--one{width:720px;height:720px;right:-310px;top:650px;color:#0f5ef7;}
.proof-card--velocity .proof-orbit--two{width:510px;height:510px;right:-205px;top:755px;color:#00eeb5;}
.proof-card--modular{color:#000932;background:radial-gradient(circle at 85% 33%,rgba(15,94,247,.14),transparent 27%),linear-gradient(145deg,#fff 0 43%,#f4f3ff 43% 72%,#eef7ff 72%);}
.proof-card--modular::before{width:315px;height:315px;right:-94px;top:-82px;border-radius:82px;background:#00eeb5;transform:rotate(18deg);opacity:.72;}
.proof-card--modular::after{width:460px;height:460px;left:-300px;bottom:180px;border:62px solid #6633cb;border-radius:110px;transform:rotate(20deg);opacity:.14;}
.proof-card--modular .proof-grid{background-image:radial-gradient(#0f5ef7 1.5px,transparent 1.5px);background-size:32px 32px;opacity:.12;clip-path:polygon(55% 0,100% 0,100% 100%,25% 100%);}
.proof-card--modular .proof-index{color:#52618d;}
.proof-card--modular .proof-eyebrow{color:#0f5ef7;background:#eef7ff;}
.proof-card--modular .proof-stat{color:#0f5ef7;text-shadow:12px 14px 0 rgba(0,238,181,.28);}
.proof-card--modular .proof-headline{color:#000932;}
.proof-card--modular .proof-subhead{color:#455277;}
.proof-card--modular .proof-footer{color:#fff;background:#000932;box-shadow:0 28px 80px rgba(0,9,50,.2);}
.proof-card--modular .proof-orbit--one{width:550px;height:550px;right:-120px;top:715px;color:#0f5ef7;}
.proof-card--modular .proof-orbit--two{width:390px;height:390px;right:-40px;top:795px;color:#00eeb5;}
.proof-card--integrations{background:linear-gradient(151deg,#0f5ef7 0 55%,#6633cb 55% 72%,#000932 72%);}
.proof-card--integrations::before{width:570px;height:570px;right:-190px;top:185px;border-radius:50%;background:#00eeb5;opacity:.92;}
.proof-card--integrations::after{width:210px;height:210px;left:-95px;bottom:340px;border-radius:44px;background:#ff7657;transform:rotate(22deg);}
.proof-card--integrations .proof-grid{background:repeating-linear-gradient(105deg,transparent 0 82px,rgba(255,255,255,.08) 82px 84px);}
.proof-card--integrations .proof-index{color:#dbe5ff;}
.proof-card--integrations .proof-eyebrow{color:#fff;background:#000932;border-color:#000932;}
.proof-card--integrations .proof-stat{color:#fff;text-shadow:12px 14px 0 #000932;}
.proof-card--integrations .proof-headline{max-width:720px;color:#fff;}
.proof-card--integrations .proof-subhead{max-width:620px;color:#fff;}
.proof-card--integrations .proof-footer{color:#000932;background:#fff;box-shadow:0 28px 80px rgba(0,9,50,.3);}
.proof-card--integrations .proof-orbit--one{width:590px;height:590px;right:-170px;top:680px;color:#000932;opacity:.25;}
.proof-card--integrations .proof-orbit--two{width:430px;height:430px;right:-90px;top:760px;color:#fff;opacity:.2;}
`;
  return richPage(html, css);
}

function horoscopeFrontHtml(d) {
  const theme = horoscopeTheme(d.sign);
  const sign = String(d.sign == null ? '' : d.sign).toUpperCase();
  const art = visualLayer(d, HOROSCOPE_VISUAL_STYLES[theme.key]);
  const html = `<main class="horoscope-card horoscope-card--${theme.key}" data-layout="rich-horoscope" data-sign-theme="${theme.key}" style="--paper:${theme.paper};--ink:${theme.ink};--spot:${theme.spot};--accent:${theme.accent};--wash:${theme.wash};">
    <div class="newsprint-grain" aria-hidden="true"></div>
    <div class="halftone halftone--one" aria-hidden="true"></div>
    <div class="halftone halftone--two" aria-hidden="true"></div>
    <header class="horoscope-header">
      ${richLogo(d)}
      <div class="edition"><b>THE DAILY SIGNAL</b><span>TRAFFIC · CONVERSION · GOOD OMENS</span></div>
    </header>
    <section class="masthead">
      <span>FREE FORECAST</span>
      <h1>THE TRAFFIC HOROSCOPE</h1>
      <span>ISSUE 01</span>
    </section>
    <section class="sign-heading">
      <p class="sign-kicker">YOUR SIGN</p>
      <h2>${esc(sign)}</h2>
      ${d.dateRange ? `<p class="date-range">${esc(d.dateRange)}</p>` : ''}
    </section>
    <div class="zodiac-disc" aria-hidden="true"><i></i><i></i><i></i></div>
    ${art}
    <section class="prediction-block">
      <p class="prediction-label">TODAY'S FORECAST</p>
      <p class="prediction-copy">${esc(d.prediction)}</p>
    </section>
    ${d.cosmicTip ? `<aside class="cosmic-tip"><b>COSMIC TIP</b><p>${esc(d.cosmicTip)}</p><span aria-hidden="true">✦</span></aside>` : ''}
    <footer class="horoscope-footer"><span>SMARTER ROUTES. BETTER MATCHES.</span><b>irev.com</b></footer>
  </main>`;

  const css = `
.horoscope-card{position:relative;width:${C.W}px;height:${C.H}px;overflow:hidden;padding:${STORY_SAFE_ZONE.top}px 64px 54px;color:var(--ink);background:var(--paper);isolation:isolate;}
.newsprint-grain{position:absolute;inset:0;z-index:-1;opacity:.12;mix-blend-mode:multiply;background-image:url('data:image/svg+xml,${encodeURIComponent(GRAIN)}');pointer-events:none;}
.horoscope-card::before{content:'';position:absolute;z-index:-2;inset:0;background:linear-gradient(118deg,transparent 0 56%,var(--wash) 56% 72%,transparent 72%);opacity:.58;}
.horoscope-header{position:relative;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:28px;min-height:64px;}
.brand-lockup{display:flex;align-items:center;justify-content:center;width:178px;height:60px;padding:13px 20px;border-radius:999px;box-shadow:5px 6px 0 var(--spot);}
.brand-lockup--dark{background:#000932;}.brand-lockup--light{background:#fff;}
.brand-logo{display:block;max-width:100%;max-height:34px;width:auto;height:auto;}
.edition{display:flex;flex-direction:column;align-items:flex-end;gap:6px;text-align:right;}
.edition b{font-size:20px;letter-spacing:3px;}
.edition span{font-size:14px;font-weight:700;letter-spacing:1.7px;color:var(--accent);}
.masthead{position:relative;z-index:6;display:grid;grid-template-columns:130px 1fr 100px;align-items:center;gap:20px;margin-top:34px;padding:20px 0;border-top:4px solid var(--ink);border-bottom:4px solid var(--ink);text-align:center;}
.masthead h1{font-size:55px;font-weight:800;line-height:.96;letter-spacing:-2.8px;white-space:nowrap;}
.masthead span{font-size:14px;font-weight:800;line-height:1.25;letter-spacing:1.8px;color:var(--accent);}
.sign-heading{position:relative;z-index:5;margin-top:30px;width:100%;}
.sign-kicker{font-size:16px;font-weight:800;letter-spacing:4px;color:var(--accent);}
.sign-heading h2{margin-top:4px;font-size:126px;font-weight:800;line-height:.9;letter-spacing:-7px;color:var(--spot);text-transform:uppercase;}
.date-range{display:inline-block;margin-top:18px;padding:10px 16px;border:2px solid var(--ink);background:var(--paper);font-size:25px;font-weight:800;line-height:1;letter-spacing:.4px;box-shadow:6px 6px 0 var(--ink);}
.story-visual{position:absolute;z-index:3;display:block;object-fit:contain;pointer-events:none;filter:drop-shadow(12px 16px 0 color-mix(in srgb,var(--ink) 16%,transparent));}
.zodiac-disc{position:absolute;z-index:1;right:-55px;top:498px;width:610px;height:610px;border:5px solid var(--ink);border-radius:50%;background:var(--wash);box-shadow:18px 18px 0 var(--spot);opacity:.78;}
.zodiac-disc::before,.zodiac-disc::after{content:'';position:absolute;inset:70px;border:2px dashed var(--ink);border-radius:50%;}
.zodiac-disc::after{inset:145px;border-style:solid;}
.zodiac-disc i{position:absolute;width:18px;height:18px;border-radius:50%;background:var(--spot);}
.zodiac-disc i:nth-child(1){left:92px;top:112px;}.zodiac-disc i:nth-child(2){right:75px;top:250px;}.zodiac-disc i:nth-child(3){left:210px;bottom:62px;}
.prediction-block{position:absolute;z-index:7;left:64px;right:64px;top:1055px;min-height:330px;padding:38px 42px 42px;border-top:9px solid var(--spot);background:color-mix(in srgb,var(--paper) 91%,white);box-shadow:12px 14px 0 var(--ink);}
.prediction-label{font-size:17px;font-weight:800;letter-spacing:4.5px;color:var(--accent);}
.prediction-copy{margin-top:20px;max-width:865px;font-family:Georgia,'Times New Roman',serif;font-size:49px;font-weight:700;line-height:1.22;letter-spacing:-1.2px;text-wrap:balance;}
.cosmic-tip{position:absolute;z-index:8;left:64px;right:64px;bottom:${STORY_SAFE_ZONE.bottom + 75}px;display:grid;grid-template-columns:190px 1fr 54px;align-items:center;gap:25px;min-height:205px;padding:32px 34px;border:4px solid var(--ink);background:var(--spot);color:#fff;box-shadow:10px 10px 0 var(--ink);}
.cosmic-tip b{align-self:stretch;display:flex;align-items:center;border-right:3px solid currentColor;font-size:22px;line-height:1.05;letter-spacing:3px;}
.cosmic-tip p{font-size:33px;font-weight:800;line-height:1.2;text-wrap:balance;}
.cosmic-tip span{font-size:50px;text-align:right;}
.horoscope-footer{position:absolute;z-index:9;left:64px;right:64px;bottom:${STORY_SAFE_ZONE.bottom}px;display:flex;align-items:center;justify-content:space-between;padding-top:17px;border-top:3px solid var(--ink);font-size:17px;font-weight:800;letter-spacing:2.2px;}
.horoscope-footer b{font-size:25px;letter-spacing:0;}
.halftone{position:absolute;z-index:0;width:290px;height:290px;background-image:radial-gradient(var(--ink) 1.7px,transparent 1.7px);background-size:13px 13px;opacity:.17;pointer-events:none;}
.halftone--one{left:-72px;top:700px;transform:rotate(12deg);}.halftone--two{right:-85px;bottom:320px;transform:rotate(-8deg);}
.horoscope-card--gemini .zodiac-disc{left:235px;right:auto;border-radius:42%;box-shadow:-18px 18px 0 var(--spot);}
.horoscope-card--gemini .sign-heading{text-align:right;}.horoscope-card--gemini .date-range{box-shadow:-6px 6px 0 var(--ink);}
.horoscope-card--virgo .zodiac-disc{left:-80px;right:auto;border-radius:80px;transform:rotate(-6deg);box-shadow:18px 18px 0 var(--spot);}
.horoscope-card--virgo .sign-heading{padding-left:410px;}.horoscope-card--virgo .sign-heading h2{font-size:114px;}
.horoscope-card--aries .cosmic-tip{transform:rotate(-.5deg);}.horoscope-card--gemini .cosmic-tip{background:var(--ink);box-shadow:10px 10px 0 var(--spot);}.horoscope-card--virgo .cosmic-tip{transform:rotate(.5deg);}
`;
  return richPage(html, css);
}

function frontHtml(d) {
  const qfs = headlineSize(d.headline);
  const inner = `
    ${eyebrow(d.eyebrow, d.icon)}
    ${(d.eyebrow || d.icon) ? sep('44px 0') : ''}
    <div style="flex:1;display:flex;align-items:center;justify-content:center;max-width:920px;">
      <p style="font-family:${C.font};font-size:${qfs}px;font-weight:800;color:${C.text};text-transform:uppercase;text-align:center;line-height:1.18;letter-spacing:-0.5px;">${esc(d.headline)}</p>
    </div>
    ${(d.attribution || d.attributionSub) ? sep('44px 0') : ''}
    ${(d.attribution || d.attributionSub) ? `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;flex-shrink:0;">
      ${d.attribution ? `<span style="font-family:${C.font};font-size:36px;font-weight:700;color:${C.accent};text-transform:uppercase;letter-spacing:5px;">${esc(d.attribution)}</span>` : ''}
      ${d.attributionSub ? `<span style="font-family:${C.font};font-size:26px;font-weight:400;color:${C.muted};letter-spacing:1px;">${esc(d.attributionSub)}</span>` : ''}
    </div>` : ''}`;
  return page(shell(d, '120px 80px', inner));
}
function backHtml(d) {
  const bs = bodyStyle(d.body);
  const inner = `
    ${eyebrow(d.backEyebrow || d.eyebrow, d.icon)}
    ${sep(`${bs.gap}px 0`)}
    ${d.hook ? `<p style="font-family:${C.font};font-size:${hookSize(d.hook)}px;font-weight:800;color:${C.text};text-transform:uppercase;text-align:center;line-height:1.12;letter-spacing:-1px;max-width:940px;flex-shrink:0;text-wrap:balance;">${esc(d.hook)}</p>` : ''}
    <div style="flex:1;display:flex;align-items:center;justify-content:center;max-width:920px;">
      <div style="font-family:${C.font};font-size:${bs.font}px;font-weight:400;color:${C.body};text-align:center;line-height:${bs.line};">${formatParagraphs(d.body)}</div>
    </div>
    ${d.cta ? `${sep('0 0 24px 0')}
    ${d.footerLabel ? `<span style="font-family:${C.font};font-size:36px;font-weight:700;color:${C.accent};text-transform:uppercase;letter-spacing:5px;margin-bottom:36px;flex-shrink:0;">${esc(d.footerLabel)}</span>` : ''}
    <p style="font-family:${C.font};font-size:${ctaSize(d.cta)}px;font-weight:600;color:${C.text};line-height:1.4;text-align:center;text-wrap:pretty;max-width:900px;flex-shrink:0;">${formatText(d.cta)}</p>` : ''}`;
  return page(shell(d, '100px 72px', inner));
}

function renderFrontHtml(d) {
  if (isProofLayout(d.layout)) return proofFrontHtml(d);
  if (d.layout === 'horoscope') return horoscopeFrontHtml(d);
  return frontHtml(d);
}

// ---- render -------------------------------------------------------------------
async function shoot(browser, html, outPath) {
  const page = await browser.newPage();
  await page.setViewport({ width: C.W, height: C.H });
  await page.setContent(html, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: outPath, fullPage: false });
  await page.close();
}
async function main() {
  const args = parseArgs();
  const outputDir = args['output-dir'] || 'output';
  fs.mkdirSync(outputDir, { recursive: true });

  let cards;
  if (args.data) {
    const parsed = JSON.parse(fs.readFileSync(args.data, 'utf-8'));
    cards = Array.isArray(parsed) ? parsed : [parsed];
  } else {
    cards = [{
      name: args.name, eyebrow: args.eyebrow, icon: args.icon, headline: args.headline,
      attribution: args.attribution, attributionSub: args.attributionSub, backEyebrow: args.backEyebrow,
      hook: args.hook, body: args.body, footerLabel: args.footerLabel, cta: args.cta,
      bg: args.bg, logo: args.logo, overlay: args.overlay === undefined ? undefined : args.overlay !== 'false',
    }];
  }

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const [i, card] of cards.entries()) {
      if (!hasRenderableFront(card)) {
        console.error(`Card ${i}: skipped — ${frontRequirement(card)} required.`);
        continue;
      }
      const name = card.name || (cards.length > 1 ? `card-${i + 1}` : 'card');
      const fp = path.join(outputDir, `${name}-front.png`);
      await shoot(browser, renderFrontHtml(card), fp);
      console.log(`✓ ${fp} (${(fs.statSync(fp).size / 1024).toFixed(0)}KB)`);
      if (shouldRenderBack(card)) {
        const bp = path.join(outputDir, `${name}-back.png`);
        await shoot(browser, backHtml(card), bp);
        console.log(`✓ ${bp} (${(fs.statSync(bp).size / 1024).toFixed(0)}KB)`);
      }
    }
  } finally { await browser.close(); }
  console.log('Done.');
}

if (require.main === module) {
  main().catch(err => {
    console.error('Render failed:', err.message);
    process.exit(1);
  });
}

module.exports = {
  STORY_SAFE_ZONE,
  esc,
  frontHtml,
  backHtml,
  renderFrontHtml,
  isRichLayout,
  visualLayer,
  proofFrontHtml,
  horoscopeTheme,
  horoscopeFrontHtml,
  hasRenderableFront,
  frontRequirement,
  shouldRenderBack,
};
