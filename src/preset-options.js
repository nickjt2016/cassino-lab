(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.FishingPresetOptions = factory(root.CassinoEngine);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (defaultEngine) {
  'use strict';

  // Eligibility is a source-backed list, not a test of whether a deck happens
  // to divide evenly. Keep engine preset IDs intact for existing saved games.
  const cache = new WeakMap();
  const PLAYER_COUNTS = Object.freeze([2, 3, 4, 5, 6]);
  const pagat = page => 'https://www.pagat.com/fishing/' + page + '.html';
  const SOURCES = Object.freeze({
    cassino: pagat('casino'), royal: pagat('royal_casino'), nordic: pagat('nordic_casino'),
    african: pagat('african_casino'), scopa: pagat('scopa'), krypkasino: pagat('krypkasino'),
    parlett: 'https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf',
    catsCassino: 'https://www.catsatcards.com/Games/Cassino.html',
    mulle: 'https://vingel8.neocities.org/mulle',
    papillon: 'https://salondesjeux.fr/papillon.htm',
    tabinet: 'https://games.stancu.me/tabinet/'
  });

  function scenario(players, overrides = {}, options = {}) {
    return { players, overrides, ...options };
  }
  function pairs(overrides = {}, options = {}) {
    return scenario([4], { teamMode: 'pairs', ...overrides }, { qualifier: 'partnerships', ...options });
  }
  function triples(overrides = {}, options = {}) {
    return scenario([6], { teamMode: 'triples', ...overrides }, { qualifier: 'two teams of three', ...options });
  }
  function evidence(scenarios, sources, note, scope = 'verified') {
    return { scenarios, sources: Array.isArray(sources) ? sources : [sources], note, scope };
  }

  function specifications() {
    const specs = Object.create(null);
    const add = (ids, spec) => ids.forEach(id => { specs[id] = spec; });
    add(['classic', 'spade', 'wippen', 'cassinoSweep', 'cassinoFifty', 'cassinoTrail', 'cassinoBuildSums', 'cassinoNortheast'],
      evidence([scenario([2, 3, 4])], SOURCES.cassino, null, 'inherited'));
    specs.classic = evidence([scenario([2, 3, 4])], SOURCES.cassino,
      'Standard individual Cassino. Four-card hands and four table cards; Partnership Cassino is a separate preset.');
    add(['royal', 'royalSpade', 'draw'], evidence([scenario([2])], SOURCES.parlett));
    specs.diamond = evidence([scenario([2, 3, 4])], SOURCES.parlett);
    specs.partnership = evidence([scenario([4])], SOURCES.cassino);
    specs.dominican = evidence([scenario([2, 3]), pairs()], SOURCES.royal);
    specs.diloti = evidence([scenario([2]), pairs({ turnDirection: -1 })], pagat('diloti'));
    specs.zwicker = evidence([scenario([4])], pagat('zwicker'));
    specs.african = evidence([scenario([2, 3, 4])], SOURCES.african);
    // The second batch in the two-player game changes the drifting rule.
    // That is a real protocol difference, even though 2 and 4 share H=10/T=0.
    specs.southAfrican = evidence([2, 3, 4].map(p => scenario([p], {}, { semantic: 'south-african-' + p })), SOURCES.african);
    add(['nordic', 'swedishOver'], evidence([scenario([2, 3, 4])], SOURCES.nordic));
    specs.mulle = evidence([scenario([2, 3, 4, 5, 6])], [SOURCES.mulle, SOURCES.nordic]);
    specs.mulleGlimne = evidence([scenario([2]), pairs()], SOURCES.nordic);
    specs.krypkasino = evidence([
      scenario([2, 3, 4, 5, 6]), pairs(),
      scenario([6], { teamMode: 'pairs' }, { qualifier: 'three partnerships' }), triples()
    ], SOURCES.krypkasino);
    // Keep the legacy two-seat direction unchanged. The source explicitly
    // requires anticlockwise play when expanding Tablic beyond two players.
    specs.tablic = evidence([scenario([2]), scenario([3], { turnDirection: -1 }), pairs({ turnDirection: -1 })], pagat('tablic'));
    specs.tabinet = evidence([scenario([2, 3]), pairs()], SOURCES.tabinet);
    specs.kontsina = evidence([scenario([2])], pagat('kontsina'));

    const scopa = [scenario([2]), scenario([3], { turnDirection: -1 }), pairs({ turnDirection: -1 }), triples({ turnDirection: -1 })];
    add(['scopa', 'scopa21'], evidence(scopa, SOURCES.scopa));
    add(['scopaReBello', 'scopaNapola', 'scopaScalette', 'assoPigliatutto', 'scopaDassi', 'scopaQuindici'],
      evidence([scenario([2, 3]), pairs(), triples()], SOURCES.scopa, null, 'inherited'));
    add(['scopone', 'scoponeScientifico'], evidence([scenario([4])], pagat('scopone')));
    specs.chkobba = evidence([scenario([2]), pairs()], SOURCES.scopa + '#chkobba');
    specs.cicera = evidence([scenario([4])], pagat('cicera'));
    specs.cirulla = evidence([scenario([2, 3]), pairs()], pagat('cirulla'));
    specs.cirullone = evidence([scenario([4])], pagat('cirulla'));
    specs.hurrikan = evidence([scenario([2])], SOURCES.scopa + '#hurrikan');
    specs.escoba = evidence([scenario([2, 3, 4]), pairs()], pagat('escoba'));
    add(['chorizo', 'baciga'], evidence([scenario([2, 3, 4]), pairs()], pagat('chorizo')));
    specs.basra = evidence([scenario([2]), pairs()], pagat('basra'));
    specs.zandari = evidence([scenario([2, 3]), pairs(), triples()], pagat('zandari'));
    // Three-player club scoring is a different rule, not merely a different
    // number of opponents. The engine's Pasur profile dispatches it by count.
    specs.pasur = evidence([scenario([2]), scenario([3], {}, { semantic: 'three-player-clubs' }), pairs()], pagat('pasur'));
    specs.ronda = evidence([scenario([2, 3]), pairs()], pagat('ronda'));
    specs.cuarenta = evidence([scenario([2]), pairs()], pagat('cuarenta'));
    specs.porrazo = evidence([scenario([2, 3, 4, 5]), pairs()], pagat('porrazo'));
    specs.bellaDonna = evidence([scenario([2]), pairs()], 'https://www.pagat.com/national/malta.html');
    // These extra counts are part of Pagat's explicitly labelled reconstruction.
    specs.snitchems = evidence([scenario([2, 4]), scenario([3], { initialTableSize: 7 })], pagat('snitchems'));
    specs.casitaRobada = evidence([scenario([2, 3, 4])], pagat('bundle'));
    specs.shllaat = evidence([scenario([3, 4, 5])], pagat('shllaat'));
    // Cau says any number may play. Only five changes the four-card table;
    // the other hand sizes follow from the same full-stock allocation rule.
    specs.cauRobat = evidence([scenario([2, 3, 4, 6]), scenario([5], { initialTableSize: 5 })], pagat('cau'));
    specs.pisti = evidence([
      scenario([4], {}, { qualifier: 'partnerships' }),
      scenario([2, 3, 4], { teamMode: 'freeForAll' }, { qualifier: 'individual scores' })
    ], pagat('pishti'), 'Concealed opening, exposed bottom stock card and a target of 151 points. The selected entry fixes individual or partnership scoring.');
    specs.xeri = evidence([scenario([2])], pagat('xeri'));
    specs.mitaines = evidence([scenario([2]), scenario([3], { handSize: 8 }), pairs()], pagat('mitaines'),
      'Calls, completion obligations, steals, doubles and opening combinations; 500 points. Three players use eight-card hands; two players or partnerships use six.');
    specs.hockey = evidence([scenario([2])], pagat('hockey'));
    specs.money = evidence([scenario([2])], 'https://www.pagat.com/war/money.html');
    specs.gharat = evidence([scenario([2, 3, 4]), pairs()], pagat('gharat'));
    specs.laugh = evidence([scenario([5])], 'https://www.parlettgames.uk/histocs/laughand.html');
    add(['chineseTen', 'redFrog'], evidence([2, 3, 4].map(p => scenario([p], { handSize: 24 / p })), pagat('chinten')));
    specs.mainMerah = evidence([scenario([2]), scenario([3], { handSize: 7, initialTableSize: 10 })], pagat('chinten'));
    specs.california = evidence([scenario([2, 3, 4, 6])], SOURCES.catsCassino);
    specs.callabra = evidence([scenario([2, 3])], SOURCES.parlett);
    specs.papillon = evidence([scenario([3]), scenario([4], { initialTableSize: 4, matchDeals: 4 })], SOURCES.papillon);
    specs.tuxedo = evidence([scenario([2, 3, 4, 5, 6])], SOURCES.royal);
    add(['seep', 'seepThirty'], evidence([scenario([4])], pagat('seep')));
    specs.seepTwoPlayer = evidence([scenario([2])], pagat('seep'));
    add(['elewenjewe', 'elewenjeweYoruba'], evidence([scenario([2])], pagat('elewenjewe')));
    return specs;
  }

  const SPECS = specifications();
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
    return JSON.stringify(value);
  }
  function fingerprint(rules, semantic = '') {
    const copy = { ...rules };
    delete copy.playerCount;
    delete copy.name;
    delete copy.difficulty;
    // An effective fixed match length is user-visible even if its stored rule
    // uses dealer circuits. Do not hide that difference inside a count range.
    copy.effectiveMatchDeals = Number(rules.dealsPerPlayer) * rules.playerCount || Number(rules.matchDeals) || 0;
    return semantic + ':' + canonical(copy);
  }
  function formatCounts(counts) {
    const sorted = [...new Set(counts)].sort((a, b) => a - b), parts = [];
    for (let i = 0; i < sorted.length; i++) {
      const start = sorted[i];
      while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i++;
      const end = sorted[i];
      parts.push(start === end ? String(start) : start + '–' + end);
    }
    return parts.join(', ');
  }
  function engineOrDefault(E) {
    E = E || defaultEngine;
    if (!E || !Array.isArray(E.PRESET_CATALOG) || typeof E.rulesFor !== 'function') throw new TypeError('A Fishing Lab engine is required.');
    return E;
  }

  function dataFor(E) {
    E = engineOrDefault(E);
    if (cache.has(E)) return cache.get(E);
    const entries = [], byId = new Map(), byBase = new Map();
    for (const base of E.PRESET_CATALOG) {
      const original = E.rulesFor(base.id), originalKey = fingerprint(original);
      const spec = SPECS[base.id] || evidence([scenario([original.playerCount])], base.source ? [base.source] : [], null, 'retained');
      const groups = new Map();
      for (const variant of spec.scenarios) for (const playerCount of variant.players) {
        const overrides = clone(variant.overrides), rules = E.rulesFor(base.id, { ...overrides, playerCount });
        const key = fingerprint(rules, variant.semantic);
        if (!groups.has(key)) groups.set(key, { players: [], overrides, qualifier: variant.qualifier || '', original: false });
        const group = groups.get(key);
        group.players.push(playerCount);
        if (playerCount === original.playerCount && fingerprint(rules) === originalKey) group.original = true;
      }
      const variants = [...groups.values()];
      // Preserve a base ID even if a future profile revision changes its defaults.
      if (!variants.some(group => group.original)) variants[0].original = true;
      const originalGroup = variants.find(group => group.original);
      for (const group of variants) {
        const players = [...new Set(group.players)].sort((a, b) => a - b);
        const rules = E.rulesFor(base.id, { ...group.overrides, playerCount: players[0] });
        let id = group === originalGroup ? base.id : base.id + '@' + players.join('-');
        if (byId.has(id)) id += '-' + rules.teamMode;
        const name = base.name + (group.qualifier ? ' — ' + group.qualifier : '');
        const entry = freeze({
          id, baseId: base.id, name, label: name + ' (' + formatCounts(players) + ')', players,
          status: base.status, partial: !!base.partial, note: spec.note || base.note || '',
          overrides: clone(group.overrides), sources: [...new Set(spec.sources.filter(Boolean))],
          evidence: spec.scope, teamMode: rules.teamMode
        });
        entries.push(entry);
        byId.set(id, entry);
        if (!byBase.has(base.id)) byBase.set(base.id, []);
        byBase.get(base.id).push(entry);
      }
    }
    entries.sort((a, b) => collator.compare(a.name, b.name) || a.players[0] - b.players[0] || collator.compare(a.label, b.label) || collator.compare(a.id, b.id));
    const data = { entries: Object.freeze(entries), byId, byBase };
    cache.set(E, data);
    return data;
  }

  function catalog(E) { return dataFor(E).entries; }
  function findEntry(E, id, playerCount) {
    const data = dataFor(E), exact = data.byId.get(id);
    if (playerCount == null) return exact || null;
    const count = Number(playerCount);
    if (exact && exact.players.includes(count)) return exact;
    // Count-aware resolution is for legacy base IDs only. A variant ID is an
    // exact ruleset and must never silently resolve to a different ruleset.
    if (data.byBase.has(id)) return data.byBase.get(id).find(entry => entry.players.includes(count)) || null;
    return null;
  }
  function rulesFor(E, id, overrides = {}) {
    E = engineOrDefault(E);
    const entry = findEntry(E, id);
    if (!entry) throw new RangeError('Unknown preset option: ' + id);
    const playerCount = overrides.playerCount == null ? entry.players[0] : Number(overrides.playerCount);
    if (!entry.players.includes(playerCount)) throw new RangeError(entry.label + ' does not support ' + playerCount + ' players.');
    return E.rulesFor(entry.baseId, { ...clone(entry.overrides), ...clone(overrides), playerCount });
  }
  function basePresetId(E, id) { return findEntry(E, id)?.baseId || null; }
  function eligibleCounts(E, id) { return findEntry(E, id)?.players || Object.freeze([]); }
  function fold(text) {
    return String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
  }
  function filter(E, options = {}) {
    const tokens = fold(options.query || '').trim().split(/\s+/).filter(Boolean);
    const selected = options.players == null ? null : new Set(options.players.map(Number));
    return catalog(E).filter(entry =>
      (!selected || entry.players.some(count => selected.has(count))) &&
      tokens.every(token => fold(entry.label).includes(token)));
  }

  return Object.freeze({ catalog, findEntry, rulesFor, basePresetId, eligibleCounts, filter, formatCounts, PLAYER_COUNTS });
});
