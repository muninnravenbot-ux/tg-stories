// =============================================================================
// TG-Stories — ICON SET (optional)
// Swappable inline-SVG icons shown at the top of a card. Referenced by key
// (e.g. --icon WISDOM, or "icon":"WISDOM" in the card JSON). Add your client's
// own icons here — keep them single-colour using {{ACCENT}} so they inherit the
// theme accent automatically. Return "" to render no icon.
// =============================================================================

// Each icon is a function of the accent colour so it always matches the theme.
module.exports = (accent) => ({
  WISDOM: `<svg viewBox="0 0 64 40" width="72" height="45" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 20 Q16 4 32 4 Q48 4 62 20 Q48 36 32 36 Q16 36 2 20 Z" fill="none" stroke="${accent}" stroke-width="2.5"/>
    <circle cx="32" cy="20" r="9" fill="none" stroke="${accent}" stroke-width="2.5"/>
    <circle cx="32" cy="20" r="3.5" fill="${accent}"/>
  </svg>`,

  COURAGE: `<svg viewBox="0 0 48 58" width="54" height="65" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 4 L44 14 L42 40 L24 54 L6 40 L4 14 Z" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24 16 L34 21 L33 33 L24 40 L15 33 L14 21 Z" fill="none" stroke="${accent}" stroke-width="1.5" stroke-linejoin="round" opacity="0.5"/>
  </svg>`,

  TEMPERANCE: `<svg viewBox="0 0 64 56" width="72" height="63" xmlns="http://www.w3.org/2000/svg">
    <line x1="32" y1="6" x2="32" y2="50" stroke="${accent}" stroke-width="2.5"/>
    <line x1="10" y1="18" x2="54" y2="18" stroke="${accent}" stroke-width="2.5"/>
    <path d="M10 18 L18 34" stroke="${accent}" stroke-width="2" fill="none"/>
    <path d="M54 18 L46 34" stroke="${accent}" stroke-width="2" fill="none"/>
    <path d="M12 34 Q18 42 24 34" stroke="${accent}" stroke-width="2" fill="none"/>
    <path d="M40 34 Q46 42 52 34" stroke="${accent}" stroke-width="2" fill="none"/>
    <line x1="22" y1="50" x2="42" y2="50" stroke="${accent}" stroke-width="2.5"/>
  </svg>`,

  JUSTICE: `<svg viewBox="0 0 44 58" width="50" height="65" xmlns="http://www.w3.org/2000/svg">
    <rect x="16" y="4" width="12" height="6" rx="1" fill="none" stroke="${accent}" stroke-width="2.5"/>
    <line x1="22" y1="10" x2="22" y2="46" stroke="${accent}" stroke-width="2.5"/>
    <rect x="8" y="46" width="28" height="6" rx="1" fill="none" stroke="${accent}" stroke-width="2.5"/>
  </svg>`,

  // A neutral starter icon — a simple star/spark. Good default for a generic brand.
  SPARK: `<svg viewBox="0 0 48 48" width="60" height="60" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 3 L29 19 L45 24 L29 29 L24 45 L19 29 L3 24 L19 19 Z" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`,

  // Horoscope mark — crescent moon flanked by small stars. Used by the daily-stars cards.
  ZODIAC: `<svg viewBox="0 0 84 60" width="84" height="60" xmlns="http://www.w3.org/2000/svg">
    <path d="M54 8 A22 22 0 1 0 54 52 A17 17 0 1 1 54 8 Z" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M14 12 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6 Z" fill="${accent}"/>
    <path d="M72 34 l1.3 3.6 3.6 1.3 -3.6 1.3 -1.3 3.6 -1.3 -3.6 -3.6 -1.3 3.6 -1.3 Z" fill="${accent}"/>
    <circle cx="24" cy="44" r="2" fill="${accent}"/>
  </svg>`,
});
