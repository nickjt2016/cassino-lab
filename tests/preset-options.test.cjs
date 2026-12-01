const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const E = require('../src/engine.js');
const P = require('../src/preset-options.js');

const variants = baseId => P.catalog(E).filter(entry => entry.baseId === baseId);
const variantAt = (baseId, count, teamMode = 'freeForAll') => variants(baseId).find(entry => entry.players.includes(count) && entry.teamMode === teamMode);

test('catalog preserves every base ID, availability and source-specific name', () => {
  const entries = P.catalog(E);
  assert.equal(new Set(entries.map(entry => entry.baseId)).size, E.PRESET_CATALOG.length);
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
  for (const base of E.PRESET_CATALOG) {
    assert.ok(P.findEntry(E, base.id), base.id + ' remains a stable option ID');
    for (const entry of variants(base.id)) {
      assert.equal(entry.status, base.status);
      assert.ok(entry.name.startsWith(base.name));
      assert.equal(entry.label, entry.name + ' (' + P.formatCounts(entry.players) + ')');
    }
    const original = E.rulesFor(base.id);
    const restored = P.findEntry(E, base.id, original.playerCount);
    assert.deepEqual(P.rulesFor(E, restored.id, { playerCount: original.playerCount }), original,
      'Restoring ' + base.id + ' must preserve its original rules');
  }
  assert.equal(P.findEntry(E, 'skwitz').status, 'preview');
  assert.equal(E.validateRules(P.rulesFor(E, 'skwitz')).playable, false);
});

test('every advertised playable count validates, and each selection defaults to its minimum', () => {
  for (const entry of P.catalog(E)) {
    assert.deepEqual(entry.players, [...new Set(entry.players)].sort((a, b) => a - b));
    assert.equal(P.rulesFor(E, entry.id).playerCount, Math.min(...entry.players));
    for (const playerCount of entry.players) {
      assert.ok(P.PLAYER_COUNTS.includes(playerCount));
      const rules = P.rulesFor(E, entry.id, { playerCount });
      assert.equal(rules.playerCount, playerCount);
      if (entry.status === 'playable') {
        const result = E.validateRules(rules);
        assert.equal(result.playable, true, entry.id + '/' + playerCount + ': ' + result.errors.join('; '));
      }
    }
  }
});

test('grouped entries keep all other configured rules and effective match lengths identical', () => {
  const comparable = rules => {
    const result = { ...rules, effectiveMatchDeals: rules.dealsPerPlayer * rules.playerCount || rules.matchDeals || 0 };
    delete result.playerCount;
    return result;
  };
  for (const entry of P.catalog(E)) {
    const reference = comparable(P.rulesFor(E, entry.id));
    for (const playerCount of entry.players) {
      assert.deepEqual(comparable(P.rulesFor(E, entry.id, { playerCount })), reference, entry.id);
    }
  }
});

test('source-supported ranges are broader than defaults without inventing Cassino or Zwicker counts', () => {
  assert.deepEqual(P.eligibleCounts(E, 'classic'), [2, 3, 4]);
  assert.deepEqual(P.eligibleCounts(E, 'tuxedo'), [2, 3, 4, 5, 6]);
  assert.deepEqual(P.eligibleCounts(E, 'mulle'), [2, 3, 4, 5, 6]);
  assert.deepEqual(P.eligibleCounts(E, 'callabra'), [2, 3]);
  assert.deepEqual(P.eligibleCounts(E, 'zwicker'), [4]);
  assert.deepEqual(P.eligibleCounts(E, 'draw'), [2]);
  assert.equal(P.findEntry(E, 'classic', 6), null);
  assert.equal(P.findEntry(E, 'zwicker', 3), null);
});

test('exact count labels preserve gaps and distinguish team arrangements', () => {
  assert.equal(P.formatCounts([6, 2, 4, 3, 2]), '2–4, 6');
  assert.equal(P.formatCounts([2, 4]), '2, 4');
  assert.equal(P.formatCounts([4]), '4');
  assert.deepEqual(P.eligibleCounts(E, 'snitchems'), [2, 4]);
  assert.equal(P.rulesFor(E, variantAt('snitchems', 3).id).initialTableSize, 7);
  assert.deepEqual(P.eligibleCounts(E, 'cauRobat'), [2, 3, 4, 6]);
  assert.equal(P.rulesFor(E, variantAt('cauRobat', 5).id).initialTableSize, 5);
  assert.equal(P.rulesFor(E, variantAt('zandari', 6, 'triples').id).teamMode, 'triples');
  assert.equal(P.rulesFor(E, variantAt('pisti', 4).id, { playerCount: 4 }).teamMode, 'freeForAll');
  assert.equal(P.rulesFor(E, 'pisti').teamMode, 'pairs');
  assert.notEqual(variantAt('escoba', 4).id, variantAt('escoba', 4, 'pairs').id);
});

test('player-specific opening quantities, scoring protocols and match lengths stay separate', () => {
  for (const base of ['african', 'southAfrican', 'pasur', 'mitaines', 'chineseTen', 'redFrog']) {
    assert.equal(new Set([2, 3, 4].map(count => P.findEntry(E, base, count).id)).size, 3, base);
  }
  assert.equal(P.rulesFor(E, P.findEntry(E, 'african', 2).id).dealMode, 'batch');
  assert.equal(P.rulesFor(E, P.findEntry(E, 'african', 3).id).handSize, 16);
  assert.equal(P.rulesFor(E, P.findEntry(E, 'southAfrican', 3).id).initialTableSize, 1);
  assert.equal(P.rulesFor(E, P.findEntry(E, 'mitaines', 3).id).handSize, 8);
  assert.deepEqual([2, 3, 4].map(count => P.rulesFor(E, P.findEntry(E, 'chineseTen', count).id).handSize), [12, 8, 6]);
  const merah = P.rulesFor(E, P.findEntry(E, 'mainMerah', 3).id);
  assert.deepEqual([merah.handSize, merah.initialTableSize], [7, 10]);
  assert.deepEqual([3, 4].map(count => P.rulesFor(E, P.findEntry(E, 'papillon', count).id).matchDeals), [3, 4]);
  assert.equal(variants('california').length, 4);
  assert.deepEqual(variants('california').map(entry => {
    const rules = P.rulesFor(E, entry.id);
    return rules.dealsPerPlayer * rules.playerCount;
  }), [4, 6, 8, 12]);
});

test('Krypkasino exposes each documented initial deal and separate partnership formats', () => {
  const expected = [[2, 6, 4], [3, 5, 5], [4, 5, 4], [5, 4, 4], [6, 5, 2]];
  for (const [count, hand, table] of expected) {
    const entry = variantAt('krypkasino', count), rules = P.rulesFor(E, entry.id);
    assert.deepEqual(entry.players, [count]);
    assert.deepEqual([rules.handSize, rules.initialTableSize, rules.matchDeals], [hand, table, count]);
  }
  assert.ok(variantAt('krypkasino', 4, 'pairs'));
  assert.ok(variantAt('krypkasino', 6, 'pairs'));
  assert.ok(variantAt('krypkasino', 6, 'triples'));
});

test('Seep protocols and existing named two-player accounts remain independently selectable', () => {
  assert.deepEqual(P.eligibleCounts(E, 'seep'), [4]);
  assert.deepEqual(P.eligibleCounts(E, 'seepTwoPlayer'), [2]);
  assert.deepEqual(P.eligibleCounts(E, 'seepThirty'), [4]);
  assert.equal(P.rulesFor(E, 'seepThirty').seepVariant, 'thirty');
  for (const id of ['haitian', 'spathi', 'hungarian', 'tablanette', 'elewenjewe', 'elewenjeweYoruba']) {
    assert.deepEqual(P.eligibleCounts(E, id), [2]);
  }
});

test('search combines words with OR player filters, retaining alphabetical order', () => {
  const all = P.catalog(E), compare = new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare;
  for (let i = 1; i < all.length; i++) assert.ok(compare(all[i - 1].name, all[i].name) <= 0);
  assert.ok(P.filter(E, { query: 'pasur' }).every(entry => entry.baseId === 'pasur'));
  assert.ok(P.filter(E, { query: 'pasur' }).length > 0);
  assert.ok(P.filter(E, { query: 'mulle glimne' }).every(entry => entry.baseId === 'mulleGlimne'));
  const result = P.filter(E, { players: [2, 6] });
  assert.deepEqual(result, all.filter(entry => entry.players.includes(2) || entry.players.includes(6)));
  assert.deepEqual(P.filter(E, { players: [] }), []);
  assert.deepEqual(P.filter(E), all);
  const filtered = P.filter(E, { query: 'tuxedo', players: [6] });
  assert.equal(filtered.length, 1);
  assert.equal(P.rulesFor(E, filtered[0].id).playerCount, 2, 'A filter must not select the player count');
});

test('legacy lookup can resolve variants but explicit ruleset requests never switch silently', () => {
  const swaziTwo = P.findEntry(E, 'african', 2);
  assert.notEqual(swaziTwo.id, 'african');
  assert.equal(P.basePresetId(E, swaziTwo.id), 'african');
  assert.equal(P.findEntry(E, swaziTwo.id, 4), null);
  assert.throws(() => P.rulesFor(E, swaziTwo.id, { playerCount: 4 }), RangeError);
  assert.throws(() => P.rulesFor(E, 'classic', { playerCount: 5 }), RangeError);
  assert.throws(() => P.rulesFor(E, 'missing'), RangeError);
  assert.equal(P.findEntry(E, 'missing'), null);
  assert.equal(P.basePresetId(E, 'missing'), null);
  assert.deepEqual(P.eligibleCounts(E, 'missing'), []);
  assert.equal(P.rulesFor(E, 'classic', { playerCount: 3, difficulty: 'expert' }).difficulty, 'expert');
});

test('memoization is per engine and returned rules do not mutate catalog entries or input', () => {
  let calls = 0;
  const wrapper = { ...E, rulesFor(...args) { calls++; return E.rulesFor(...args); } };
  const first = P.catalog(wrapper), firstCalls = calls;
  assert.strictEqual(P.catalog(wrapper), first);
  P.filter(wrapper, { query: 'cassino' });
  assert.equal(calls, firstCalls);
  assert.notStrictEqual(first, P.catalog(E));
  assert.ok(Object.isFrozen(first));
  const entry = P.findEntry(E, 'mainMerah', 3);
  assert.ok(Object.isFrozen(entry.overrides));
  assert.ok(Object.isFrozen(entry.players));
  const overrides = { difficulty: 'hard' }, before = JSON.stringify(overrides);
  const rules = P.rulesFor(E, entry.id, overrides);
  rules.handSize = 99;
  assert.equal(JSON.stringify(overrides), before);
  assert.equal(P.rulesFor(E, entry.id).handSize, 7);
});

test('browser UMD export works without require and exposes the same catalog', () => {
  const context = { CassinoEngine: E };
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/preset-options.js'), 'utf8'), context);
  assert.ok(context.FishingPresetOptions);
  assert.equal(context.FishingPresetOptions.catalog().length, P.catalog(E).length);
  assert.equal(context.FishingPresetOptions.rulesFor(E, 'classic').playerCount, 2);
});
