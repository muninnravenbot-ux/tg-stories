const test = require('node:test');
const assert = require('node:assert/strict');

const renderer = require('../render-card');

test('exports pure HTML render helpers without running the CLI', () => {
  assert.equal(typeof renderer.frontHtml, 'function');
  assert.equal(typeof renderer.backHtml, 'function');
  assert.equal(typeof renderer.renderFrontHtml, 'function');
});

test('classic cards remain on the classic template', () => {
  const html = renderer.renderFrontHtml({ headline: 'Classic card' });
  assert.match(html, /Classic card/);
  assert.doesNotMatch(html, /data-layout="rich-/);
});

test('velocity proof layout inlines its visual and escapes copy', () => {
  const html = renderer.renderFrontHtml({
    layout: 'proof-velocity',
    logo: 'assets/irev-logo-light.svg',
    visual: 'assets/irev-favicon.png',
    eyebrow: 'Lead <Distribution>',
    stat: '30%',
    headline: 'Average revenue increase',
    subhead: 'Within the first 60 days',
    cta: 'Book a demo'
  });
  assert.match(html, /data-layout="rich-proof-velocity"/);
  assert.match(html, /data:image\/png;base64,/);
  assert.match(html, /Lead &lt;Distribution&gt;/);
  assert.doesNotMatch(html, /Lead <Distribution>/);
});

test('supports modular and integrations proof presets', () => {
  for (const layout of ['proof-modular', 'proof-integrations']) {
    const html = renderer.renderFrontHtml({ layout, headline: 'Proof' });
    assert.match(html, new RegExp(`data-layout="rich-${layout}"`));
  }
});

test('horoscope layout renders sign data and safely escapes prediction copy', () => {
  const html = renderer.renderFrontHtml({
    layout: 'horoscope',
    sign: 'Gemini',
    dateRange: 'May 21 — June 20',
    prediction: 'Split <traffic> & test both.',
    cosmicTip: 'A/B tests beat cosmic guesswork.',
    visual: 'assets/irev-favicon.png'
  });
  assert.match(html, /data-layout="rich-horoscope"/);
  assert.match(html, /GEMINI/);
  assert.match(html, /May 21 — June 20/);
  assert.match(html, /Split &lt;traffic&gt; &amp; test both\./);
  assert.match(html, /COSMIC TIP/);
});

test('horoscope layout assigns a deterministic sign theme', () => {
  const aries = renderer.horoscopeTheme('Aries');
  const gemini = renderer.horoscopeTheme('Gemini');
  assert.notDeepEqual(aries, gemini);
  assert.deepEqual(renderer.horoscopeTheme('Unknown'), renderer.horoscopeTheme('default'));
});

test('horoscope prediction is sufficient front content', () => {
  assert.equal(renderer.hasRenderableFront({ layout: 'horoscope', prediction: 'Forecast' }), true);
  assert.equal(renderer.hasRenderableFront({ layout: 'horoscope' }), false);
});

test('proof layouts require a headline or stat', () => {
  assert.equal(renderer.hasRenderableFront({ layout: 'proof-velocity', headline: 'Proof' }), true);
  assert.equal(renderer.hasRenderableFront({ layout: 'proof-velocity', stat: '30%' }), true);
  assert.equal(renderer.hasRenderableFront({ layout: 'proof-velocity' }), false);
});

test('classic cards still require a headline', () => {
  assert.equal(renderer.hasRenderableFront({ headline: 'Classic' }), true);
  assert.equal(renderer.hasRenderableFront({ prediction: 'Not classic content' }), false);
});

test('rich front CTA does not create a back card', () => {
  assert.equal(renderer.shouldRenderBack({ layout: 'proof-velocity', cta: 'Book a demo' }), false);
  assert.equal(renderer.shouldRenderBack({ layout: 'horoscope', cta: 'Learn more' }), false);
});

test('classic back-card triggers remain unchanged', () => {
  for (const field of ['hook', 'body', 'cta']) {
    assert.equal(renderer.shouldRenderBack({ headline: 'Classic', [field]: 'Back copy' }), true);
  }
});

test('unknown proof layout names retain classic semantics', () => {
  const card = { layout: 'proof-experimental', headline: 'Classic', cta: 'Back copy' };
  assert.doesNotMatch(renderer.renderFrontHtml(card), /data-layout="rich-/);
  assert.doesNotMatch(renderer.proofFrontHtml(card), /data-layout="rich-/);
  assert.equal(renderer.hasRenderableFront(card), true);
  assert.equal(renderer.shouldRenderBack(card), true);
});

test('rich logo pill contrasts with the official logo variant', () => {
  const darkLogo = renderer.renderFrontHtml({
    layout: 'proof-modular', headline: 'Proof', logo: 'assets/irev-logo.svg'
  });
  const lightLogo = renderer.renderFrontHtml({
    layout: 'proof-velocity', headline: 'Proof', logo: 'assets/irev-logo-light.svg'
  });
  assert.match(darkLogo, /brand-lockup--light/);
  assert.match(lightLogo, /brand-lockup--dark/);
});

test('front requirement labels follow exact rich-layout routing', () => {
  assert.equal(renderer.frontRequirement({ layout: 'horoscope' }), '"prediction"');
  assert.equal(renderer.frontRequirement({ layout: 'proof-velocity' }), '"headline" or "stat"');
  assert.equal(renderer.frontRequirement({ layout: 'proof-experimental' }), '"headline"');
});

test('proof layouts escape every user-facing text field', () => {
  const html = renderer.renderFrontHtml({
    layout: 'proof-velocity',
    eyebrow: 'Lead <Distribution>',
    stat: '<30%>',
    headline: 'Average <revenue> & growth',
    subhead: 'Within "60" & days',
    cta: '<Book> & go'
  });
  for (const escaped of [
    'Lead &lt;Distribution&gt;',
    '&lt;30%&gt;',
    'Average &lt;revenue&gt; &amp; growth',
    'Within &quot;60&quot; &amp; days',
    '&lt;Book&gt; &amp; go'
  ]) {
    assert.ok(html.includes(escaped), `missing escaped copy: ${escaped}`);
  }
});

test('horoscope layouts escape every user-facing text field', () => {
  const html = renderer.renderFrontHtml({
    layout: 'horoscope',
    sign: '<Gemini>',
    dateRange: 'May <21> & after',
    prediction: 'Split <traffic> & test both.',
    cosmicTip: 'A/B <tests> & wins.'
  });
  for (const escaped of [
    '&lt;GEMINI&gt;',
    'May &lt;21&gt; &amp; after',
    'Split &lt;traffic&gt; &amp; test both.',
    'A/B &lt;tests&gt; &amp; wins.'
  ]) {
    assert.ok(html.includes(escaped), `missing escaped copy: ${escaped}`);
  }
});

test('rich layouts reserve Telegram Story interface safe zones', () => {
  assert.deepEqual(renderer.STORY_SAFE_ZONE, { top: 170, bottom: 240 });

  const proof = renderer.renderFrontHtml({
    layout: 'proof-velocity', headline: 'Proof', cta: 'Book a demo'
  });
  assert.match(proof, /\.proof-card\{[^}]*padding:170px 72px 70px/);
  assert.match(proof, /\.proof-footer\{[^}]*bottom:260px/);

  const horoscope = renderer.renderFrontHtml({
    layout: 'horoscope', prediction: 'Forecast', cosmicTip: 'Tip'
  });
  assert.match(horoscope, /\.horoscope-card\{[^}]*padding:170px 64px 54px/);
  assert.match(horoscope, /\.cosmic-tip\{[^}]*bottom:315px/);
  assert.match(horoscope, /\.horoscope-footer\{[^}]*bottom:240px/);
});
