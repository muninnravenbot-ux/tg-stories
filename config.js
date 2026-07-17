// =============================================================================
// TG-Stories — THEME CONFIG
// This is the main customization surface. Rebrand a card set by editing THIS file:
// colours, fonts, dimensions, paper texture. No need to touch render-card.js.
// =============================================================================

module.exports = {
  // Canvas — Telegram / Instagram story size. Keep 9:16 (1080x1920) for stories.
  W: 1080,
  H: 1920,

  // Palette — the whole brand lives here.
  bg:    '#F5F0E6', // card background (warm paper)
  accent:'#8B6914', // eyebrows, icon, attribution (the "brand" colour)
  text:  '#1A1A1A', // headline / big text
  body:  '#3A3A3A', // paragraph body text
  muted: '#6B6256', // sub-labels, source line
  sep:   '#C4B08A', // separator rules

  // Typography — any Google Font works; swap the family + URL together.
  font:    "'Lexend', sans-serif",
  fontUrl: 'https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600;700;800;900&display=swap',

  // Subtle paper-grain texture behind the card. Set to false for a flat background.
  paperGrain: true,

  // Puppeteer / Chromium. Leave null to auto-resolve the installed `puppeteer`
  // package; set an absolute path to a specific Chromium if you need one.
  chromiumPath: null,
};
