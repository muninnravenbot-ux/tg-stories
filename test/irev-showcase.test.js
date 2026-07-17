const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('showcase contains exactly six unique front-only cards', () => {
  const cards = JSON.parse(fs.readFileSync('examples/irev-showcase.json', 'utf8'));
  assert.equal(cards.length, 6);
  assert.equal(new Set(cards.map(card => card.name)).size, 6);
  for (const card of cards) {
    assert.ok(card.layout);
    assert.ok(card.headline || card.prediction);
    assert.ok(!card.hook && !card.body);
  }
});

test('showcase records use the approved names and final visual assets', () => {
  const cards = JSON.parse(fs.readFileSync('examples/irev-showcase.json', 'utf8'));
  assert.deepEqual(
    cards.map(({ name, visual }) => ({ name, visual })),
    [
      { name: '01-irev-velocity', visual: 'assets/irev-story-routing.png' },
      { name: '02-irev-modularity', visual: 'assets/irev-story-modules.png' },
      { name: '03-irev-integrations', visual: 'assets/irev-story-connectors.png' },
      { name: '04-irev-horoscope-aries', visual: 'assets/irev-zodiac-aries.png' },
      { name: '05-irev-horoscope-gemini', visual: 'assets/irev-zodiac-gemini.png' },
      { name: '06-irev-horoscope-virgo', visual: 'assets/irev-zodiac-virgo.png' },
    ]
  );
});
