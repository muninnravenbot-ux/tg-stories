// =============================================================================
// TG-Stories — iREV brand theme (irev.com)
// Real brand palette pulled from irev.com: navy #000932 + electric blue #0f5ef7
// + mint #00eeb5 pop. Dark theme for photo/gradient backgrounds.
// Use: node render-card.js --config config.irev.js --data examples/irev.json
// =============================================================================

module.exports = {
  W: 1080,
  H: 1920,

  // Dark navy brand. Fallback bg when a card has no image.
  bg:    '#000932', // iREV navy
  accent:'#00EEB5', // mint pop — eyebrows, labels, icon, attribution
  text:  '#FFFFFF', // headlines / hooks
  body:  '#C7D2EC', // paragraph text (soft blue-white, reads on navy)
  muted: '#8A96BE', // sub-labels
  sep:   '#0F5EF7', // electric-blue separators

  // Typography — clean modern B2B sans.
  font:    "'Open Sans', sans-serif",
  fontUrl: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap',

  paperGrain: false,

  // Scrim over background images — navy-tinted so photos stay on-brand + text stays legible.
  scrim: 'linear-gradient(180deg, rgba(0,9,50,0.62) 0%, rgba(0,9,50,0.80) 100%)',

  // Logo shown top-centre of each card (place a light-on-dark version in assets/).
  logoHeight: 66,

  chromiumPath: null,
};
