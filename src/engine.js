/* Fishing Lab — dependency-free, deterministic rules engine.
   This file is shared by the browser and the Node.js test suite. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CassinoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SUITS = ['S', 'H', 'D', 'C'];
  const DEFAULT_RULES = Object.freeze({
    name: 'Classic Cassino', royal: false, spadeScoring: false,
    sweepPoints: 0, builds: true, multipleBuilds: true,
    allowTrailWithOwnBuild: false, drawMode: false, sweepCancel: false,
    royalAces: false, royalBigLittle: false, pirateCaptures: false,
    pirateBuilds: false, buildAnything: false, winningScore: 21, difficulty: 'thoughtful',
    playerCount: 2, teamMode:'freeForAll', turnDirection:1, deckSize: 52, deckMode:'legacy', deckCards:null, handSize: 4, initialTableSize: 4,
    customizeCardValues:false, cardValueOverrides:null,
    customizeCardPoints:false, cardPointOverrides:null,
    dealMode: 'batch', remainderMode: 'equal', faceValues: 'standard', aceValue: 1,
    jokerCount: 0, jokerValue: 15, directCapture: true, additiveCapture: true,
    captureRule:'match', captureTotal:15, cardPowers:'none', openingCapture:'none',
    captureGroups: 'unlimited', forcedCapture: 'optional', captureExtent: 'choice',
    additiveBuilds: false, multiHandCapture: false, additiveBuilding: true, subtractiveBuilds: false, negativeBuilds: false, colorArithmetic: false,
    singleCardBuild: false, raiseOwnBuild: true, raiseOpponentBuild: true,
    buildRange: 'all', buildMin: null, buildMax: null, buildLimit: 'unlimited', mergeSameValue: false, absorbMatching: false,
    tableOnlyBuild: false, pileAccess: 'none', actionsPerTurn: 'single', handCardsPerTurn: 'one', extraAfterSweep: false,
    presetBlocker:'', scoreProfile:'cassino', matchDeals:0, initialTableRule:'any', directPriority:false,
    ignoreOpeningSweep:false, ignoreFinalSweep:false, ignoreLastBatchSweep:false, sweepScoreLimit:0,
    sweepCancelMode:'net', residueOwner:'lastCapture',
    sameSuitBonus:0, largeCaptureBonus:0, largeCaptureMinimum:3, previousCardBonus:0,
    sequenceScoring:'none', sequenceSuit:'D', sequenceMax:null, completeSuitWin:false,
    seepRules:false, seepHouseLimit:0
  });
  const PRESETS = Object.freeze({
  "classic": {
    "name": "Classic Cassino"
  },
  "royal": {
    "name": "Royal Cassino",
    "royal": true
  },
  "spade": {
    "name": "Spade Cassino",
    "spadeScoring": true,
    "winningScore": 61
  },
  "royalSpade": {
    "name": "Royal Spade Cassino",
    "royal": true,
    "spadeScoring": true,
    "winningScore": 61
  },
  "draw": {
    "name": "Draw Cassino",
    "dealMode": "draw",
    "drawMode": true
  },
  "wippen": {
    "name": "Wippen",
    "scoreProfile": "wippen",
    "sweepPoints": 1
  },
  "suipi": {
    "name": "Suipi",
    "handSize": 8,
    "initialTableRule": "distinct-nonpoints",
    "forcedCapture": "direct",
    "pirateCaptures": true,
    "buildLimit": "1",
    "sweepPoints": 1,
    "matchDeals": 2
  },
  "dominican": {
    "name": "Dominican Cassino",
    "presetBlocker": "Dominican capture and endgame scoring require implementation."
  },
  "haitian": {
    "name": "Haitian Cassino",
    "presetBlocker": "Exact scoring and final collection rules require verification."
  },
  "diamond": {
    "name": "Diamond Cassino",
    "deckSize": 40,
    "handSize": 3,
    "presetBlocker": "Exact deck and scoring rules require verification."
  },
  "partnership": {
    "name": "Partnership Cassino",
    "playerCount": 4,
    "teamMode": "pairs"
  },
  "fivePlayer": {
    "name": "Five-player Cassino (unequal final deal)",
    "playerCount": 5,
    "remainderMode": "uneven"
  },
  "twentyOne": {
    "name": "Twenty-one Point Cassino",
    "winningScore": 21,
    "presetBlocker": "Mid-deal victory claims are not implemented; ordinary end-of-deal scoring is available in Classic."
  },
  "diloti": {
    "name": "Diloti",
    "handSize": 6,
    "initialTableRule": "no-three-faces",
    "forcedCapture": "faces",
    "raiseOwnBuild": false,
    "pirateCaptures": true,
    "buildLimit": "1",
    "scoreProfile": "diloti",
    "sweepPoints": 10,
    "ignoreOpeningSweep": true,
    "winningScore": 61
  },
  "zwicker": {
    "name": "Zwicker / Zwickern",
    "royal": true,
    "faceValues": "extended",
    "aceValue": 11,
    "subtractiveBuilds": true,
    "singleCardBuild": true,
    "additiveBuilds": true,
    "allowTrailWithOwnBuild": true,
    "presetBlocker": "Variable-valued jokers, fuller arithmetic on builds, special dealing and scoring remain unimplemented."
  },
  "seep": {
    "name": "Seep (100-point partnerships)",
    "seepRules": true,
    "playerCount": 4,
    "teamMode": "pairs",
    "turnDirection": -1,
    "royal": true,
    "handSize": 12,
    "dealMode": "bid",
    "buildRange": "9-13",
    "raiseOwnBuild": false,
    "mergeSameValue": true,
    "absorbMatching": true,
    "allowTrailWithOwnBuild": true,
    "pirateCaptures": true,
    "pirateBuilds": true,
    "forcedCapture": "all",
    "captureExtent": "maximal",
    "scoreProfile": "seep",
    "sweepPoints": 50,
    "ignoreFinalSweep": true,
    "winningScore": 100
  },
  "african": {
    "name": "African Casino (Swazi)",
    "royal": true,
    "aceValue": 14,
    "handSize": 12,
    "raiseOwnBuild": false,
    "mergeSameValue": true,
    "pirateCaptures": true,
    "presetBlocker": "Captured-pile stealing, table-only moves, multiple actions and phase restrictions are not implemented."
  },
  "southAfrican": {
    "name": "African Casino (South African)",
    "presetBlocker": "Pip-only 40-card deck, pile access and phase restrictions are not implemented."
  },
  "hungarian": {
    "name": "Hungarian Kaszinó",
    "royal": true,
    "builds": false,
    "multipleBuilds": false,
    "handSize": 3,
    "sweepPoints": 1,
    "extraAfterSweep": true,
    "winningScore": 11,
    "presetBlocker": "Multi-card actions, special redeal order and early victory claims are not implemented."
  },
  "pluck": {
    "name": "Pluck Cassino",
    "presetBlocker": "Pluck actions are not implemented."
  },
  "nordic": {
    "name": "Swedish Kasino",
    "builds": false,
    "multipleBuilds": false,
    "royal": true,
    "aceValue": 14,
    "scoreProfile": "swedish",
    "sweepPoints": 1,
    "winningScore": 16
  },
  "mulle": {
    "name": "Mulle",
    "presetBlocker": "Double deck and identical-card bonuses are not implemented."
  },
  "krypkasino": {
    "name": "Krypkasino",
    "presetBlocker": "Reverse objective and strategy are not implemented."
  },
  "tablic": {
    "name": "Tablić",
    "royal": true,
    "faceValues": "extended",
    "aceValue": 11,
    "builds": false,
    "multipleBuilds": false,
    "handSize": 6,
    "scoreProfile": "tablic",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "residueOwner": "dealer",
    "winningScore": 101
  },
  "tabinet": {
    "name": "Tabinet",
    "royal": true,
    "faceValues": "extended",
    "aceValue": 11,
    "builds": false,
    "multipleBuilds": false,
    "handSize": 6,
    "scoreProfile": "tablic",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "residueOwner": "dealer",
    "winningScore": 101
  },
  "tablanette": {
    "name": "Tablanette",
    "presetBlocker": "Jack sweep and regional scoring are not implemented."
  },
  "elewenjewe": {
    "name": "Eléwénjewé",
    "presetBlocker": "Exact local restrictions and scoring require verification."
  },
  "kontsina": {
    "name": "Kontsina",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "scoreProfile": "kontsina",
    "winningScore": 21
  },
  "spathi": {
    "name": "Spathi",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "presetBlocker": "Exact local capture rules and scoring require verification."
  },
  "scopa": {
    "name": "Scopa",
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11
  },
  "scopaReBello": {
    "name": "Scopa — Re Bello",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "customizeCardPoints": true,
    "cardPointOverrides": {"D13": 1},
    "winningScore": 11
  },
  "scopaNapola": {
    "name": "Scopa — Napola",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "sequenceScoring": "low",
    "sequenceMax": 9,
    "completeSuitWin": true,
    "winningScore": 21
  },
  "scopaScalette": {
    "name": "Scopa con le Scalette",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "sequenceScoring": "both",
    "sequenceMax": 9,
    "completeSuitWin": true,
    "winningScore": 21
  },
  "scopone": {
    "name": "Scopone",
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11,
    "playerCount": 4,
    "teamMode": "pairs",
    "dealMode": "full"
  },
  "scoponeScientifico": {
    "name": "Scopone Scientifico",
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11,
    "playerCount": 4,
    "teamMode": "pairs",
    "dealMode": "full",
    "initialTableSize": 0
  },
  "chkobba": {
    "name": "Chkobba",
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11,
    "presetBlocker": "Regional scoring and deal rules need verification."
  },
  "cicera": {
    "name": "Cicera",
    "turnDirection": -1,
    "playerCount": 4,
    "teamMode": "pairs",
    "handSize": 12,
    "dealMode": "full",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "scoreProfile": "cicera",
    "sweepPoints": 1,
    "sameSuitBonus": 1,
    "largeCaptureBonus": 1,
    "previousCardBonus": 1,
    "sequenceScoring": "low",
    "sequenceSuit": "S",
    "winningScore": 51
  },
  "cirulla": {
    "name": "Cirulla",
    "presetBlocker": "Opening declarations and bonus scoring are not implemented."
  },
  "hurrikan": {
    "name": "Hurrikan (single match)",
    "deckSize": 40,
    "handSize": 6,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "any",
    "scoreProfile": "hurrikan",
    "sweepPoints": 1,
    "ignoreFinalSweep": false,
    "winningScore": 16
  },
  "escoba": {
    "name": "Escoba",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureRule": "total",
    "captureTotal": 15,
    "captureGroups": "one",
    "forcedCapture": "all",
    "openingCapture": "total15",
    "scoreProfile": "escoba",
    "sweepPoints": 1,
    "winningScore": 21
  },
  "chorizo": {
    "name": "Chorizo",
    "presetBlocker": "Complementary captures and declarations are not implemented."
  },
  "baciga": {
    "name": "Báciga",
    "presetBlocker": "Complementary captures and combination scoring are not implemented."
  },
  "basra": {
    "name": "Basra",
    "turnDirection": -1,
    "builds": false,
    "multipleBuilds": false,
    "cardPowers": "basra",
    "forcedCapture": "all",
    "captureExtent": "maximal",
    "initialTableRule": "basra",
    "scoreProfile": "basra",
    "sweepPoints": 10,
    "winningScore": 101
  },
  "zandari": {
    "name": "Žandari",
    "presetBlocker": "Special jack captures and scoring are not implemented."
  },
  "pasur": {
    "name": "Pâsur",
    "turnDirection": -1,
    "builds": false,
    "multipleBuilds": false,
    "captureRule": "total",
    "captureTotal": 11,
    "captureGroups": "one",
    "cardPowers": "pasur",
    "forcedCapture": "all",
    "initialTableRule": "pasur",
    "scoreProfile": "pasur",
    "sweepPoints": 5,
    "sweepCancel": true,
    "sweepCancelMode": "immediate",
    "ignoreLastBatchSweep": true,
    "sweepScoreLimit": 50,
    "winningScore": 62
  },
  "assoPigliatutto": {
    "name": "Asso Pigliatutto",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "cardPowers": "aceSweep",
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11
  },
  "scopaDassi": {
    "name": "Scopa d’Assi",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "cardPowers": "aceNoSweep",
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11
  },
  "scopaQuindici": {
    "name": "Scopa di Quindici (total 15)",
    "turnDirection": -1,
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureRule": "total",
    "captureTotal": 15,
    "captureGroups": "one",
    "forcedCapture": "all",
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 11
  },
  "ronda": {
    "name": "Ronda",
    "presetBlocker": "Sequence captures and declarations are not implemented."
  },
  "cuarenta": {
    "name": "Cuarenta",
    "presetBlocker": "Sequence captures and immediate bonuses are not implemented."
  },
  "porrazo": {
    "name": "Porrazo",
    "presetBlocker": "Sequence captures and penalties are not implemented."
  },
  "bellaDonna": {
    "name": "Bella Donna",
    "presetBlocker": "Immediate-capture scoring is not implemented."
  },
  "snitchems": {
    "name": "Snitch’ems",
    "presetBlocker": "Special capture totals and scoring are not implemented."
  },
  "casitaRobada": {
    "name": "Casita Robada",
    "presetBlocker": "Whole-pile stealing is not implemented."
  },
  "bellaDonnaHalliel": {
    "name": "Bella Donna Ħalliel",
    "presetBlocker": "Whole-pile stealing is not implemented."
  },
  "shllaat": {
    "name": "Shlla’at",
    "presetBlocker": "Capture-pile access is not implemented."
  },
  "cauRobat": {
    "name": "Cau Robat",
    "presetBlocker": "Whole-pile stealing is not implemented."
  },
  "pisti": {
    "name": "Pişti",
    "presetBlocker": "Stack capture and special scores are not implemented."
  },
  "xeri": {
    "name": "Xeri",
    "presetBlocker": "Stack capture and Xeri scoring are not implemented."
  },
  "mitaines": {
    "name": "Mitaines",
    "presetBlocker": "Stack capture is not implemented."
  },
  "hockey": {
    "name": "Hockey",
    "presetBlocker": "Stack capture is not implemented."
  },
  "money": {
    "name": "Money",
    "presetBlocker": "Stack capture is not implemented."
  },
  "gharat": {
    "name": "Ghârat",
    "presetBlocker": "Stack capture and pile stealing are not implemented."
  },
  "laugh": {
    "name": "Laugh and Lie Down",
    "presetBlocker": "Set capture and elimination are not implemented."
  },
  "chineseTen": {
    "name": "Chinese Ten",
    "presetBlocker": "Extra stock actions and complementary captures are not implemented."
  },
  "redFrog": {
    "name": "Red Frog Black Frog",
    "presetBlocker": "Extra stock actions and local scoring are not implemented."
  },
  "mainMerah": {
    "name": "Main Merah",
    "presetBlocker": "Extra stock actions and local scoring are not implemented."
  },
  "california": {
    "name": "California Cassino",
    "presetBlocker": "Exact historical rules require further research."
  },
  "skwitz": {
    "name": "Skwitz",
    "presetBlocker": "Exact historical rules require further research."
  },
  "callabra": {
    "name": "Callabra",
    "presetBlocker": "Exact historical rules require further research."
  },
  "papillon": {
    "name": "Papillon",
    "presetBlocker": "Exact historical rules require further research."
  },
  "tuxedo": {
    "name": "Tuxedo",
    "presetBlocker": "Special Rook deck and exact rules are not implemented."
  },
  "cassinoSweep": {
    "name": "Cassino with sweeps",
    "sweepPoints": 1
  },
  "cassinoFifty": {
    "name": "50-point Cassino",
    "winningScore": 50
  },
  "cassinoTrail": {
    "name": "Cassino (relaxed trailing)",
    "allowTrailWithOwnBuild": true
  },
  "cassinoBuildSums": {
    "name": "Cassino (single-build sums)",
    "additiveBuilds": true
  },
  "cassinoNortheast": {
    "name": "Connecticut / New York Cassino",
    "scoreProfile": "northeast"
  },
  "scopa21": {
    "name": "Scopa (21 points)",
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "no-three-kings",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 21
  },
  "swedishOver": {
    "name": "Swedish Kasino (Överspader)",
    "builds": false,
    "multipleBuilds": false,
    "royal": true,
    "aceValue": 14,
    "scoreProfile": "overspader",
    "sweepPoints": 1,
    "winningScore": 21
  }
});
  const PRESET_CATALOG = Object.freeze([
  {
    "id": "classic",
    "name": "Classic Cassino",
    "group": "Cassino",
    "note": "Standard two-player Cassino.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "royal",
    "name": "Royal Cassino",
    "group": "Cassino",
    "note": "House-rule Royal Cassino: numerical face cards. Full Puerto Rican Royal endgame and all-match rules are not yet supported.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "spade",
    "name": "Spade Cassino",
    "group": "Cassino",
    "note": "Each spade scores.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "royalSpade",
    "name": "Royal Spade Cassino",
    "group": "Cassino",
    "note": "Royal values and spade scoring.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "draw",
    "name": "Draw Cassino",
    "group": "Small variations",
    "note": "Draw a replacement after every play.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "wippen",
    "name": "Wippen",
    "group": "Small variations",
    "note": "Belgian Cassino: 2 points each for card and spade majorities; 1 per sweep.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "suipi",
    "name": "Suipi",
    "group": "Small variations",
    "note": "Eight-card, two-deal Samoan house-rule implementation; compulsory direct matches and restricted opening. Regional build protection rules vary.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "dominican",
    "name": "Dominican Cassino",
    "group": "Small variations",
    "note": "Regional capture and scoring.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "haitian",
    "name": "Haitian Cassino",
    "group": "Small variations",
    "note": "Regional scoring and collection.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "diamond",
    "name": "Diamond Cassino",
    "group": "Small variations",
    "note": "Reduced deck and short hands.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "partnership",
    "name": "Partnership Cassino",
    "group": "Small variations",
    "note": "Four-player Cassino, partners opposite, combined captures and scores; builds remain individually owned.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "fivePlayer",
    "name": "Five-player Cassino (unequal final deal)",
    "group": "Small variations",
    "note": "Five individual players using Classic rules and a smaller unequal final deal.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "twentyOne",
    "name": "Twenty-one Point Cassino",
    "group": "Small variations",
    "note": "21-point target and optional early victory claim.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "diloti",
    "name": "Diloti",
    "group": "Major variations",
    "note": "Two-player six-card declarations, compulsory face matches, and 10-point sweeps. Uses the app's one-independent-build rule.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "zwicker",
    "name": "Zwicker / Zwickern",
    "group": "Major variations",
    "note": "Subtractive arithmetic and mutable builds.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "seep",
    "name": "Seep (100-point partnerships)",
    "group": "Major variations",
    "note": "Four-player partnership Seep: opening bid, shared houses, compulsory captures and one 100-point baazi.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "african",
    "name": "African Casino (Swazi)",
    "group": "Major variations",
    "note": "Reuse opponents’ captured cards in builds.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "southAfrican",
    "name": "African Casino (South African)",
    "group": "Major variations",
    "note": "Capture from exposed winnings.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "hungarian",
    "name": "Hungarian Kaszinó",
    "group": "Major variations",
    "note": "Play several cards from hand in one capture.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "pluck",
    "name": "Pluck Cassino",
    "group": "Major variations",
    "note": "Special table-card removals.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "nordic",
    "name": "Swedish Kasino",
    "group": "Major variations",
    "note": "Swedish Kasino without building, with dual-value aces and a last-capture point. Uses the documented replay-on-tie variant.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "mulle",
    "name": "Mulle",
    "group": "Major variations",
    "note": "Double-deck fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "krypkasino",
    "name": "Krypkasino",
    "group": "Major variations",
    "note": "Avoid capturing points.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "tablic",
    "name": "Tablić",
    "group": "Major variations",
    "note": "Serbian end-of-deal version; ceremonial cut and exposed bottom card omitted.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "tabinet",
    "name": "Tabinet",
    "group": "Major variations",
    "note": "Romanian end-of-deal version; optional hand rejection and ceremonial cut omitted.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "tablanette",
    "name": "Tablanette",
    "group": "Major variations",
    "note": "Special jack clears.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "elewenjewe",
    "name": "Eléwénjewé",
    "group": "Major variations",
    "note": "Restricted capture combinations.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "kontsina",
    "name": "Kontsina",
    "group": "Major variations",
    "note": "Greek single-group fishing, cumulative-score variant.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "spathi",
    "name": "Spathi",
    "group": "Major variations",
    "note": "Albanian relative of Kontsina.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "scopa",
    "name": "Scopa",
    "group": "Major variations",
    "note": "Two-player French-suited Scopa with matching priority and primiera scoring.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopaReBello",
    "name": "Scopa — Re Bello",
    "group": "Major variations",
    "note": "Standard Scopa with one extra point for the king of diamonds.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopaNapola",
    "name": "Scopa — Napola",
    "group": "Major variations",
    "note": "Scopa to 21 with an ace-up diamond sequence worth 3–9 points. Collecting every diamond wins the game (Napoleone).",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopaScalette",
    "name": "Scopa con le Scalette",
    "group": "Major variations",
    "note": "Scopa to 21 with low and high diamond sequences; collecting every diamond wins the game (Scala).",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopone",
    "name": "Scopone",
    "group": "Major variations",
    "note": "Four players in pairs, nine cards each and four on the table; Scopa scoring.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scoponeScientifico",
    "name": "Scopone Scientifico",
    "group": "Major variations",
    "note": "Four players in pairs, ten cards each, empty opening table; no final sweep points.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "chkobba",
    "name": "Chkobba",
    "group": "Major variations",
    "note": "North African Scopa family.",
    "status": "preview",
    "partial": true
  },
  {
    "id": "cicera",
    "name": "Cicera",
    "group": "Major variations",
    "note": "Four-player partnership game with 12-card hands, optional single-group captures, spade Napula, and Scùa, Picada, Simili and Quadriglia bonuses. French suits represent swords/spades, coins/diamonds and cups/hearts. Play to 51.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cirulla",
    "name": "Cirulla",
    "group": "Major variations",
    "note": "Declarations and capture variants.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "hurrikan",
    "name": "Hurrikan (single match)",
    "group": "Major variations",
    "note": "Two-player German Scopa variant: six-card hands, heart bonuses, adjusted prime values. Uses a single match; final sweeps count. Double-game settlement is not modeled.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "escoba",
    "name": "Escoba",
    "group": "Major variations",
    "note": "Played card plus one chosen set totals 15; opening 15/30 sweeps, lexicographic four-suit Setenta, target 21.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "chorizo",
    "name": "Chorizo",
    "group": "Major variations",
    "note": "Escoba with declarations.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "baciga",
    "name": "Báciga",
    "group": "Major variations",
    "note": "Escoba with extra combination scoring.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "basra",
    "name": "Basra",
    "group": "Major variations",
    "note": "Egyptian-style 101-point game: jacks and 7♦ clear the floor, conditional basras, 30-point card majority carried on ties.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "zandari",
    "name": "Žandari",
    "group": "Major variations",
    "note": "Jack sweeps.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "pasur",
    "name": "Pâsur",
    "group": "Major variations",
    "note": "Make 11; jacks leave queens and kings. Chronological sur cancellation, last-batch/50-point exclusions, 62-point claims; 2, 3 or 4 partnered players.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "assoPigliatutto",
    "name": "Asso Pigliatutto",
    "group": "Major variations",
    "note": "Scopa with ace clearing when no ace is on the table; otherwise pair one ace. Ace clears score a sweep; an ace on an empty table stays.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopaDassi",
    "name": "Scopa d’Assi",
    "group": "Major variations",
    "note": "Ace clearing without an ace-sweep bonus; ordinary Scopa scores, no Napola or ace-on-empty self-capture option.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopaQuindici",
    "name": "Scopa di Quindici (total 15)",
    "group": "Major variations",
    "note": "Pagat’s first version: only played-plus-table totals of 15 capture; ordinary Scopa scoring and final-sweep exclusion.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "ronda",
    "name": "Ronda",
    "group": "Major variations",
    "note": "Consecutive sequence captures.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "cuarenta",
    "name": "Cuarenta",
    "group": "Major variations",
    "note": "Sequences and bonuses.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "porrazo",
    "name": "Porrazo",
    "group": "Major variations",
    "note": "Sequences and penalties.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "bellaDonna",
    "name": "Bella Donna",
    "group": "Major variations",
    "note": "Immediate capture bonuses.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "snitchems",
    "name": "Snitch’ems",
    "group": "Major variations",
    "note": "Special capture totals.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "casitaRobada",
    "name": "Casita Robada",
    "group": "Other fishing games",
    "note": "Steal entire capture piles.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "bellaDonnaHalliel",
    "name": "Bella Donna Ħalliel",
    "group": "Other fishing games",
    "note": "Match opponents’ capture-pile top card.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "shllaat",
    "name": "Shlla’at",
    "group": "Other fishing games",
    "note": "Capturing opponents’ winnings.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "cauRobat",
    "name": "Cau Robat",
    "group": "Other fishing games",
    "note": "Simplified pile stealing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "pisti",
    "name": "Pişti",
    "group": "Other fishing games",
    "note": "Central stack fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "xeri",
    "name": "Xeri",
    "group": "Other fishing games",
    "note": "Central stack fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "mitaines",
    "name": "Mitaines",
    "group": "Other fishing games",
    "note": "Central stack fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "hockey",
    "name": "Hockey",
    "group": "Other fishing games",
    "note": "Canadian stack fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "money",
    "name": "Money",
    "group": "Other fishing games",
    "note": "Simple stack fishing.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "gharat",
    "name": "Ghârat",
    "group": "Other fishing games",
    "note": "Capture play and winnings piles.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "laugh",
    "name": "Laugh and Lie Down",
    "group": "Other fishing games",
    "note": "Matching sets and dropping out.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "chineseTen",
    "name": "Chinese Ten",
    "group": "Other fishing games",
    "note": "Extra stock card each turn.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "redFrog",
    "name": "Red Frog Black Frog",
    "group": "Other fishing games",
    "note": "Chinese Ten relative.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "mainMerah",
    "name": "Main Merah",
    "group": "Other fishing games",
    "note": "Indonesian Chinese Ten relative.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "california",
    "name": "California Cassino",
    "group": "Historical research",
    "note": "Peripheral or historical fishing-game research.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "skwitz",
    "name": "Skwitz",
    "group": "Historical research",
    "note": "Peripheral or historical fishing-game research.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "callabra",
    "name": "Callabra",
    "group": "Historical research",
    "note": "Peripheral or historical fishing-game research.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "papillon",
    "name": "Papillon",
    "group": "Historical research",
    "note": "Peripheral or historical fishing-game research.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "tuxedo",
    "name": "Tuxedo",
    "group": "Historical research",
    "note": "Peripheral or historical fishing-game research.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "cassinoSweep",
    "name": "Cassino with sweeps",
    "group": "Small variations",
    "note": "Classic rules with a point for every table clear.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cassinoFifty",
    "name": "50-point Cassino",
    "group": "Small variations",
    "note": "Documented longer target-score variant.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cassinoTrail",
    "name": "Cassino (relaxed trailing)",
    "group": "Small variations",
    "note": "May trail while owning a build, provided its capture card is retained.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cassinoBuildSums",
    "name": "Cassino (single-build sums)",
    "group": "Small variations",
    "note": "Single builds can contribute their announced value to a capture sum.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cassinoNortheast",
    "name": "Connecticut / New York Cassino",
    "group": "Small variations",
    "note": "Regional scoring: most cards 1, 10♦ 3, 2♠ 2; other Cassino points unchanged.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "scopa21",
    "name": "Scopa (21 points)",
    "group": "Major variations",
    "note": "Documented longer Scopa match.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "swedishOver",
    "name": "Swedish Kasino (Överspader)",
    "group": "Major variations",
    "note": "Swedish Kasino with one point for each spade beyond six; replay tied targets.",
    "status": "playable",
    "partial": false
  }
]);
  const DIFFICULTY_INFO = Object.freeze([
  [
    "casual",
    "Easy",
    "Chooses randomly from legal moves, favoring captures about 78% of the time when captures exist. Does not plan ahead."
  ],
  [
    "thoughtful",
    "Medium",
    "Scores available moves by immediate capture size, valuable cards, builds and sweeps; usually chooses the highest-scoring move, with slight randomness. No opponent lookahead."
  ],
  [
    "hard",
    "Hard",
    "Samples plausible hidden hands from public card information and searches possible opponent responses, normally up to two plies. Uses a limited search budget."
  ],
  [
    "expert",
    "Expert",
    "Samples more possible hidden hands and searches several turns ahead, normally up to four plies. Can solve small, fully inferable endgames when the search budget allows."
  ]
]);

  function rulesFor(preset = 'classic', overrides = {}) {
    const profile=PRESETS[preset]||PRESETS.classic;
    return normalizeRules({...DEFAULT_RULES,...profile,...overrides,dealMode:overrides.dealMode??(Object.hasOwn(overrides,'drawMode')?(overrides.drawMode?'draw':'batch'):(profile.dealMode??(profile.drawMode?'draw':'batch')))});
  }
  // Seating is a rules-level model shared by setup, validation and any
  // future multiplayer implementation. Seat zero is the human (south);
  // alternating team membership puts partners as far apart as possible.
  function teamModesFor(count){
    if(![2,3,4,5,6].includes(count))return [];
    return ['freeForAll',...(count>=4&&count%2===0?['pairs']:[]),...(count===6?['triples']:[])];
  }
  function seatAssignments(count,mode='freeForAll'){
    if(!teamModesFor(count).includes(mode))return [];
    const teamSize=mode==='pairs'?2:mode==='triples'?3:1;
    const teams=count/teamSize;
    return Array.from({length:count},(_,seat)=>({seat,human:seat===0,team:mode==='freeForAll'?null:seat%teams}));
  }
  // Scores belong to sides: one side per player in free-for-all, or one
  // side per alternating partnership/triple. Each seat's score mirrors
  // its side score for saved-state and legacy two-player compatibility.
  function sideFor(rules,seat){
    const n=rules.playerCount||2,mode=rules.teamMode||'freeForAll';
    return mode==='freeForAll'?seat:seat%(n/(mode==='pairs'?2:3));
  }
  function scoringSides(state){
    const n=state.players.length,mode=state.rules.teamMode||'freeForAll';
    const count=mode==='freeForAll'?n:n/(mode==='pairs'?2:3);
    return Array.from({length:count},(_,id)=>{
      const members=state.players.map((_,i)=>i).filter(i=>sideFor(state.rules,i)===id);
      return {id,members,name:mode==='freeForAll'?state.players[members[0]].name:id===0?'Your team':'Team '+(id+1),
        score:state.players[members[0]].score||0,
        captured:members.flatMap(i=>state.players[i].captured),
        captureBonuses:Object.fromEntries(['sameSuit','largeCapture','previousCard'].map(key=>[key,members.reduce((sum,i)=>sum+(state.players[i].captureBonuses?.[key]||0),0)])),
        sweeps:members.reduce((sum,i)=>sum+state.players[i].sweeps,0)};
    });
  }
  function sameSide(rules,a,b){return sideFor(rules,a)===sideFor(rules,b);}
  function normalizeRules(input={}) {
    const r={...DEFAULT_RULES,...input};
    // Migrate legacy partnership presets without changing the number of seats.
    if(r.playerCount==='4team'){r.playerCount=4;r.teamMode='pairs';}
    // Old saves use drawMode and royalAces; retain those flags as aliases.
    if(!Object.hasOwn(input,'dealMode')) r.dealMode=r.drawMode?'draw':'batch';
    if(r.dealMode==='batch'&&r.drawMode) r.dealMode='draw';
    r.drawMode=r.dealMode==='draw';
    // Preserve the composition of existing Italian 40-card presets and saves.
    // New deckMode='40' means A–10, not the old Italian pack.
    if(r.deckMode==='legacy'||r.deckMode==null){
      if(r.deckSize===40&&[0,1,2].includes(r.jokerCount)){
        r.deckMode='custom';
        r.deckCards=allCards().filter(c=>c.suit==='X'?Number(c.id.slice(1))<=r.jokerCount:c.rank<8||c.rank>10).map(c=>c.id);
      }else if((r.deckSize===52||r.deckSize===54)&&[0,1,2].includes(r.jokerCount)){
        if(r.deckSize===54||r.jokerCount===2)r.deckMode='54';
        else if(r.jokerCount===1){r.deckMode='custom';r.deckCards=allCards().filter(c=>c.id!=='X2').map(c=>c.id);}
        else r.deckMode='52';
      }
    }
    if(['40','52','54','custom'].includes(r.deckMode)){
      const deck=makeDeck(r);
      r.deckSize=deck.length;r.jokerCount=deck.filter(c=>c.suit==='X').length;
    }
    if(r.customizeCardValues&&r.cardValueOverrides==null)r.cardValueOverrides=initialCardValues(r);
    if(r.customizeCardPoints&&r.cardPointOverrides==null)r.cardPointOverrides=initialCardPoints(r);
    if(r.buildRange==='custom'&&(r.buildMin==null||r.buildMax==null)){
      const values=availableValues(r);if(r.buildMin==null)r.buildMin=values[0]??null;if(r.buildMax==null)r.buildMax=values[values.length-1]??null;
    }
    return r;
  }
  function availableValues(rules) {
    return [...new Set(makeDeck(rules).flatMap(c=>cardValues(c,rules)))].sort((a,b)=>a-b);
  }
  function buildTargets(rules) {
    const values=availableValues(rules);
    return rules.buildRange==='9-13'?values.filter(v=>v>=9&&v<=13):
      rules.buildRange==='10-13'?values.filter(v=>v>=10&&v<=13):
      rules.buildRange==='custom'?values.filter(v=>v>=rules.buildMin&&v<=rules.buildMax):values;
  }
  function ruleActivity(input={}){
    const r=normalizeRules(input),deck=makeDeck(r),numeric=availableValues(r).length>0;
    const building=r.builds,arithmetic=r.additiveBuilding!==false||r.subtractiveBuilds;
    const noBuild=!building||!numeric;
    const canCreate=arithmetic||r.multipleBuilds||r.singleCardBuild;
    const faces=deck.some(c=>c.rank>=11&&c.rank<=13);
    const matching=r.captureRule!=='total',complementary=r.captureRule!=='match',powered=r.cardPowers!=='none';
    const capturableFaces=deck.some(c=>c.rank>=11&&c.rank<=13&&(powered||complementary&&cardValues(c,r).length||matching&&(r.directCapture||r.additiveCapture&&cardValues(c,r).length)));
    const disabled={
      faceMode:r.customizeCardValues||!faces,
      aceMode:r.customizeCardValues||!deck.some(c=>c.rank===1),
      royalBigLittle:r.customizeCardValues||!deck.some(c=>c.id==='S2'||c.id==='D10'),
      jokerValue:r.customizeCardValues||!r.jokerCount,
      teamMode:teamModesFor(r.playerCount).length<2,
      handSize:r.dealMode==='full'||deck.length<r.playerCount,
      remainderMode:r.dealMode==='draw',
      initialTableRule:r.initialTableSize===0,
      directCapture:!matching,additiveCapture:!matching,captureTotal:!complementary,captureGroups:r.captureRule==='total',
      directPriority:!matching||!r.directCapture||(!r.additiveCapture&&!r.builds&&r.captureGroups==='one'&&!complementary),
      additiveBuilds:noBuild||!canCreate||!r.additiveCapture,
      additiveBuilding:noBuild,subtractiveBuilds:noBuild,multipleBuilds:noBuild,singleCardBuild:noBuild,
      negativeBuilds:noBuild||!r.subtractiveBuilds,
      colorArithmetic:noBuild||!arithmetic,
      buildRange:noBuild||!canCreate,
      raiseOwnBuild:noBuild||!arithmetic,raiseOpponentBuild:noBuild||!arithmetic,
      mergeSameValue:noBuild||!r.multipleBuilds,absorbMatching:noBuild||!r.multipleBuilds,
      buildObligation:noBuild||!canCreate,independentBuilds:noBuild||!canCreate,
      pirateCaptures:noBuild||!canCreate,allowTrailWithOwnBuild:noBuild||!canCreate,
      winningScore:!!r.matchDeals,
      largeCaptureMinimum:!r.largeCaptureBonus,
      sequenceSuit:r.sequenceScoring==='none'&&!r.completeSuitWin,
      sequenceMax:r.sequenceScoring==='none',
      sweepCancel:!r.sweepPoints,ignoreOpeningSweep:!r.sweepPoints,ignoreFinalSweep:!r.sweepPoints,
      ignoreLastBatchSweep:!r.sweepPoints,sweepScoreLimit:!r.sweepPoints,sweepCancelMode:!r.sweepPoints||!r.sweepCancel
    };
    const forcedOptions=['optional',...(capturableFaces?['faces']:[]),...(matching&&r.directCapture?['direct']:[]),...(complementary||powered||r.directCapture||r.additiveCapture?['all']:[])];
    return {disabled,forcedOptions};
  }
  function activeRules(input={}){
    const r=normalizeRules(input),{disabled,forcedOptions}=ruleActivity(r);
    for(const key of ['additiveBuilding','subtractiveBuilds','multipleBuilds','singleCardBuild','negativeBuilds','colorArithmetic','raiseOwnBuild','raiseOpponentBuild','mergeSameValue','absorbMatching','pirateCaptures','allowTrailWithOwnBuild','additiveBuilds','directPriority','sweepCancel','ignoreOpeningSweep','ignoreFinalSweep','ignoreLastBatchSweep']){
      if(disabled[key])r[key]=false;
    }
    if(!r.builds){
      r.buildAnything=false;r.pirateBuilds=false;r.tableOnlyBuild=false;
      if(r.pileAccess==='build')r.pileAccess='none';
      if(r.pileAccess==='both')r.pileAccess='capture';
    }
    if(disabled.buildRange){r.buildRange='all';r.buildMin=null;r.buildMax=null;}
    if(disabled.sweepScoreLimit)r.sweepScoreLimit=0;
    if(disabled.buildObligation)r.buildAnything=false;
    if(disabled.independentBuilds)r.pirateBuilds=false;
    if(!r.pirateBuilds)r.buildLimit='1';
    if(!forcedOptions.includes(r.forcedCapture))r.forcedCapture='optional';
    if(r.scoreProfile!=='cassino')r.spadeScoring=false;
    return r;
  }
  // Conservative proof that a capture-only game cannot ever make a
  // capture. A matching pair or a matching sum anywhere in the entire
  // deck is enough to leave the configuration available.
  function potentialTableCapture(deck,rules){
    if(rules.captureRule!=='match'||rules.cardPowers!=='none'){
      // Search only reachable bounded sums, rather than arbitrary table subsets.
      for(const played of deck){
        const rest=deck.filter(c=>c.id!==played.id),table=rest.map(c=>({id:c.id,type:'loose',card:c}));
        const power=powerCaptureOptions(table,played,rules);
        if(power!==null&&power.some(ids=>ids.length))return true;
        if(power!==null)continue;
        if(rules.captureRule!=='total'&&potentialTableCapture(deck,{...rules,captureRule:'match',cardPowers:'none'}))return true;
        if(rules.captureRule==='match')continue;
        const targets=cardValues(played,rules).map(v=>rules.captureTotal-v).filter(v=>v>0);
        const sums=new Set([0]),max=Math.max(0,...targets);
        for(const c of rest){const before=[...sums];for(const v of cardValues(c,rules))for(const n of before)if(n+v<=max)sums.add(n+v);}
        if(targets.some(v=>sums.has(v)))return true;
      }
      return false;
    }
    for(const played of deck){
      const values=cardValues(played,rules);
      const remaining=deck.filter(c=>c.id!==played.id);
      if(rules.directCapture&&remaining.some(c=>values.length?cardValues(c,rules).some(v=>values.includes(v)):rankMatch(c,played,rules)))return true;
      if(!rules.additiveCapture||!values.length)continue;
      let one=0,many=0;
      for(const c of remaining){
        const vals=cardValues(c,rules),oldOne=one,oldMany=many;
        for(const v of vals){one|=1<<v;many|=(oldOne|oldMany)<<v;}
        one&=0x7fffffff;many&=0x7fffffff;
      }
      if(values.some(v=>many&(1<<v)))return true;
    }
    return false;
  }
  function validateRules(input={}) {
    const r=normalizeRules(input),errors=[],warnings=[],unavailable=[];
    const allowed={playerCount:[2,3,4,5,6],teamMode:['freeForAll','pairs','triples'],turnDirection:[1,-1],deckMode:['40','52','54','custom'],initialTableSize:[0,3,4,8],
      dealMode:['batch','draw','full','bid'],remainderMode:['equal','uneven','strict'],
      faceValues:['standard','extended','italian'],aceValue:[1,11,14],jokerCount:[0,1,2],jokerValue:Array.from({length:30},(_,i)=>i+1),
      captureRule:['match','total','matchOrTotal'],captureTotal:Array.from({length:30},(_,i)=>i+1),
      cardPowers:['none','basra','pasur','aceSweep','aceNoSweep'],openingCapture:['none','total15'],
      captureGroups:['one','unlimited'],forcedCapture:['optional','faces','direct','all'],captureExtent:['choice','maximal','maximum'],sweepCancelMode:['net','immediate'],
      buildRange:['all','9-13','10-13','custom'],buildLimit:['1','2','unlimited'],pileAccess:['none','build','capture','both'],
      actionsPerTurn:['single','multiple'],handCardsPerTurn:['one','multiple'],scoreProfile:['cassino','wippen','diloti','kontsina','tablic','scopa','northeast','swedish','overspader','hurrikan','cicera','seep','escoba','basra','pasur'],matchDeals:[0,1,2,3,4,6],initialTableRule:['any','distinct-nonpoints','no-three-faces','no-three-kings','basra','pasur'],residueOwner:['lastCapture','dealer'],
      sequenceScoring:['none','low','both'],sequenceSuit:SUITS,seepHouseLimit:[0,2]};
    for(const [k,options] of Object.entries(allowed))if(!options.includes(r[k]))errors.push('Invalid setting: '+k+'.');
    for(const [k,v] of Object.entries(DEFAULT_RULES))if(typeof v==='boolean'&&typeof r[k]!=='boolean')errors.push('Invalid switch: '+k+'.');
    if(!Number.isInteger(r.winningScore)||r.winningScore<1||!Number.isInteger(r.sweepPoints)||r.sweepPoints<0)errors.push('Score settings must be nonnegative whole numbers, with a positive winning score.');
    if(['sameSuitBonus','largeCaptureBonus','previousCardBonus'].some(key=>!Number.isSafeInteger(r[key])||r[key]<0))errors.push('Capture bonuses must be nonnegative whole numbers.');
    if(!Number.isInteger(r.largeCaptureMinimum)||r.largeCaptureMinimum<1||r.largeCaptureMinimum>53)errors.push('The large-capture minimum must be 1–53 table cards.');
    if(r.sequenceMax!==null&&(!Number.isInteger(r.sequenceMax)||r.sequenceMax<3||r.sequenceMax>13))errors.push('The sequence cap must be 3–13 cards, or no cap.');
    if(!Number.isInteger(r.sweepScoreLimit)||r.sweepScoreLimit<0)errors.push('The sweep score limit must be a nonnegative whole number; zero means no limit.');
    const validPlayerCount=[2,3,4,5,6].includes(r.playerCount);
    if(validPlayerCount&&!teamModesFor(r.playerCount).includes(r.teamMode))errors.push('The selected team arrangement is not available for this player count.');
    if(r.scoreProfile==='basra'&&!(r.playerCount===2||r.playerCount===4&&r.teamMode==='pairs'))errors.push('Basra scoring is verified for two players or four players in pairs.');
    if(r.scoreProfile==='pasur'&&!(r.playerCount===2||r.playerCount===3||r.playerCount===4&&r.teamMode==='pairs'))errors.push('Pâsur scoring is verified for two or three players, or four players in pairs.');
    if(r.scoreProfile==='escoba'&&r.playerCount>4)errors.push('Escoba is verified for two to four players.');
    const deck=makeDeck(r),players=validPlayerCount?r.playerCount:2,count=deck.length-r.initialTableSize;
    const maxHand=Math.floor(deck.length/players);
    if(r.deckMode==='custom'){
      const valid=new Set(allCards().map(c=>c.id));
      if(!Array.isArray(r.deckCards)||r.deckCards.some(id=>!valid.has(id))||new Set(r.deckCards).size!==r.deckCards.length)errors.push('Custom deck contains invalid or duplicate card IDs.');
    }
    if(r.customizeCardValues){
      const keys=new Set(allCards().filter(c=>c.suit!=='X').map(c=>c.id).concat('Joker'));
      const values=r.cardValueOverrides;
      if(!values||typeof values!=='object'||Array.isArray(values)||Object.entries(values).some(([key,v])=>!keys.has(key)||!Array.isArray(v)||v.length>2||new Set(v).size!==v.length||v.some(n=>!Number.isInteger(n)||n<1||n>30)))errors.push('Custom card values must be one or two distinct integers from 1–30, or rank matching only.');
    }
    if(r.customizeCardPoints){
      const keys=new Set(allCards().map(cardKey)),points=r.cardPointOverrides;
      if(!points||typeof points!=='object'||Array.isArray(points)||Object.entries(points).some(([key,value])=>!keys.has(key)||!Number.isInteger(value)||value< -100||value>100))errors.push('Custom card points must be whole numbers from −100 to 100 for valid cards.');
    }
    if(deck.length<players||count<players)errors.push('The deck must leave at least one hand card per player after the starting table.');
    if(!Number.isInteger(r.handSize)||r.handSize<1||(r.dealMode!=='full'&&r.handSize>maxHand))errors.push('Cards per hand must be between 1 and '+maxHand+' for this deck.');
    if(r.dealMode!=='full'&&count<players*r.handSize)errors.push('Not enough cards for all starting hands after placing the starting table.');
    if(r.dealMode==='batch'&&r.remainderMode==='strict'&&count%(players*r.handSize)!==0)errors.push('The stock cannot be exhausted in complete batches.');
    if(r.dealMode!=='draw'&&r.remainderMode!=='uneven'&&count%players!==0)errors.push('The remaining deck cannot be divided equally. Allow unequal hands or change table size.');
    if(!r.directCapture&&!r.additiveCapture&&r.captureRule==='match'&&r.cardPowers==='none')errors.push('Enable at least one table-card capture method.');
    if(r.builds&&(r.captureRule!=='match'||r.cardPowers!=='none'))errors.push('Complementary captures and special card powers require building to be disabled.');
    if(r.openingCapture!=='none'&&r.initialTableSize!==4)errors.push('Opening total-15 captures require a four-card starting table.');
    if(r.multiHandCapture&&r.handCardsPerTurn==='one')errors.push('Multi-card captures require spending more than one hand card per turn.');
    if(r.builds&&r.tableOnlyBuild&&r.actionsPerTurn==='single')errors.push('Table-only building requires multiple actions per turn.');
    if(r.builds&&(r.mergeSameValue||r.absorbMatching)&&!r.multipleBuilds)errors.push('Mandatory merging and absorption require multiple builds.');
    if(r.builds&&r.buildRange!=='all'){
      const values=availableValues(r),targets=buildTargets(r);
      if(r.buildRange==='custom'&&(!Number.isInteger(r.buildMin)||!Number.isInteger(r.buildMax)||r.buildMin>r.buildMax||!values.includes(r.buildMin)||!values.includes(r.buildMax)))
        errors.push('Custom build minimum and maximum must be available card values, with minimum no greater than maximum.');
      else if(!targets.length)errors.push('No cards can capture a build in the selected range.');
      else {
        const min=r.buildRange==='custom'?r.buildMin:r.buildRange==='9-13'?9:10,max=r.buildRange==='custom'?r.buildMax:13;
        if(targets.length<max-min+1)warnings.push('Only these build values are available: '+targets.join(', ')+'.');
      }
    }
    if(r.builds&&r.additiveBuilding===false&&!r.subtractiveBuilds&&!r.multipleBuilds&&!r.singleCardBuild)
      warnings.push('No method of creating a build is enabled. Enable at least one construction option.');
    if(!r.builds&&(r.tableOnlyBuild||r.subtractiveBuilds||r.additiveBuilds||r.mergeSameValue||r.absorbMatching))warnings.push('Build-specific rules are inactive while building is off.');
    if(r.builds&&r.buildAnything)warnings.push('Unbacked builds are experimental; a stranded build may be collected at hand end.');
    if(r.forcedCapture==='direct'&&!r.directCapture)warnings.push('Compulsory direct matching has no effect on table cards when direct matching is off.');
    if(r.forcedCapture!=='optional'&&r.builds&&!r.buildAnything)warnings.push('Build obligations take precedence; only otherwise legal captures can be compulsory.');
    if(r.presetBlocker)unavailable.push(String(r.presetBlocker));
    if(!r.customizeCardValues&&r.royal&&r.faceValues==='italian'&&deck.some(c=>c.suit!=='X'&&c.rank>=8&&c.rank<=10)&&deck.some(c=>c.suit!=='X'&&c.rank>=11))errors.push('Italian face values require removing 8–10 when face cards are included; use a custom deck.');
    if(r.initialTableSize>openingCapacity(deck,r.initialTableRule))errors.push('The selected deck cannot satisfy the starting table restrictions.');
    if((r.sequenceScoring!=='none'||r.completeSuitWin)&&!deck.some(c=>c.suit===r.sequenceSuit))warnings.push('The selected deck has no cards in the sequence-scoring suit.');
    if(r.builds&&!availableValues(r).length)warnings.push('There are no numerical card values; building is unavailable in this deck.');
    if(!r.directCapture&&!availableValues(r).length&&r.cardPowers==='none')errors.push('Rank-only cards cannot make additive captures when direct matching is off.');
    const activeConstruction=r.builds&&availableValues(r).length&&(r.additiveBuilding!==false||r.subtractiveBuilds||r.multipleBuilds||r.singleCardBuild);
    if(!activeConstruction&&!potentialTableCapture(deck,r)){
      const message='This deck and capture configuration cannot make any capture.';
      if(!r.matchDeals&&r.residueOwner==='lastCapture')errors.push(message+' A target-score match cannot finish.');
      else warnings.push(message+' Check the residue and match-length rules.');
    }
    if(r.deckMode==='custom'||r.deckMode==='40'){
      const spec=scoreSpec(r),missing=[];
      if(!r.customizeCardPoints){
        if(spec.bigPoints&&!deck.some(c=>c.id===spec.big))missing.push(bonusLabel(spec.big));
        if(spec.littlePoints&&!deck.some(c=>c.id===spec.little))missing.push(bonusLabel(spec.little));
        if(spec.ace&&!deck.some(c=>c.rank===1))missing.push('aces');
        if(spec.jack&&!deck.some(c=>c.rank===11))missing.push('jacks');
        for(const id of Object.keys(spec.extra||{}))if(!deck.some(c=>c.id===id))missing.push(bonusLabel(id));
      }
      if((spec.suitPoints&&!spec.perSpade||spec.perSpade&&!r.customizeCardPoints)&&!deck.some(c=>c.suit===spec.suit))missing.push('the scoring suit');
      if(spec.overSpades&&deck.filter(c=>c.suit==='S').length<=spec.overSpades)missing.push('excess spades');
      if(spec.prime&&!SUITS.every(suit=>deck.some(c=>c.suit===suit)))missing.push('primiera');
      if(missing.length)warnings.push('Some scoring categories are unavailable with this deck: '+missing.join(', ')+'.');
    }
    if(r.seepRules){
      // This named ruleset is deliberately one documented version, not an
      // approximation assembled from incompatible regional options.
      const fixed={playerCount:4,teamMode:'pairs',turnDirection:-1,royal:true,spadeScoring:false,faceValues:'standard',aceValue:1,
        royalAces:false,royalBigLittle:false,customizeCardValues:false,initialTableSize:4,
        initialTableRule:'any',handSize:12,dealMode:'bid',builds:true,multipleBuilds:true,
        additiveBuilding:true,subtractiveBuilds:false,negativeBuilds:false,colorArithmetic:false,
        singleCardBuild:false,raiseOwnBuild:false,raiseOpponentBuild:true,buildAnything:false,
        buildRange:'9-13',buildLimit:'unlimited',mergeSameValue:true,absorbMatching:true,
        allowTrailWithOwnBuild:true,pirateCaptures:true,pirateBuilds:true,directCapture:true,
        additiveCapture:true,additiveBuilds:false,directPriority:false,captureGroups:'unlimited',
        forcedCapture:'all',captureExtent:'maximal',scoreProfile:'seep',sweepPoints:50,
        sweepCancel:false,ignoreOpeningSweep:false,ignoreFinalSweep:true,extraAfterSweep:false,
        winningScore:100,matchDeals:0,residueOwner:'lastCapture'};
      const changed=Object.keys(fixed).filter(key=>r[key]!==fixed[key]);
      // These optional general extensions may be supplied by newer clients.
      // A named Seep profile must not silently ignore a requested rule edit.
      const extensionDefaults={customizeCardPoints:false,sameSuitBonus:0,largeCaptureBonus:0,previousCardBonus:0,
        sequenceScoring:'none',completeSuitWin:false,captureRule:'match',cardPowers:'none',openingCapture:'none',
        ignoreLastBatchSweep:false,sweepScoreLimit:0};
      for(const [key,value] of Object.entries(extensionDefaults))if(Object.hasOwn(r,key)&&r[key]!==value)changed.push(key);
      if(changed.length)errors.push('The implemented Seep version is four-player partnership 100-point Seep. Restore these settings: '+changed.join(', ')+'.');
      if(deck.length!==52||deck.some(c=>c.suit==='X'))errors.push('This Seep version requires the ordinary 52-card pack without jokers.');
    }else if(r.scoreProfile==='seep')errors.push('Seep scoring requires the complete Seep ruleset.');
    if(r.dealMode==='bid'&&!r.seepRules)unavailable.push('Opening bidding is currently implemented only for four-player 100-point Seep.');
    if(r.multiHandCapture||r.handCardsPerTurn==='multiple')unavailable.push('Multi-card hand actions are not implemented.');
    if(r.actionsPerTurn==='multiple'||(r.builds&&r.tableOnlyBuild))unavailable.push('Multi-action turns and table-only building are not implemented.');
    if(r.pileAccess==='capture'||r.pileAccess==='both'||(r.builds&&r.pileAccess==='build'))unavailable.push('Stealing from captured piles is not implemented.');
    return {rules:r,errors,warnings,unavailable,playable:!errors.length&&!unavailable.length};
  }
  function allCards(){
    return SUITS.flatMap(suit=>Array.from({length:13},(_,i)=>({id:suit+(i+1),suit,rank:i+1})))
      .concat([{id:'X1',suit:'X',rank:14},{id:'X2',suit:'X',rank:14}]);
  }
  function cardKey(card){return card.suit==='X'?'Joker':card.id;}
  function cardName(card) {
    if(card.suit==='X')return 'Joker';
    return String(({1:'A',11:'J',12:'Q',13:'K'})[card.rank]||card.rank)+({S:'♠',H:'♥',D:'♦',C:'♣'})[card.suit];
  }
  function standardCardValues(card,rules){
    if(card.suit==='X')return [Number(rules.jokerValue)||15];
    const base=card.rank<=10?card.rank:rules.royal?card.rank+(rules.faceValues==='extended'?1:rules.faceValues==='italian'?-3:0):null;
    if(base===null)return [];
    const values=[base];
    if(card.rank===1&&(rules.royalAces||Number(rules.aceValue)>1))values.push(rules.royalAces?14:Number(rules.aceValue));
    if(rules.royalBigLittle&&card.id==='S2')values.push(15);
    if(rules.royalBigLittle&&card.id==='D10')values.push(16);
    return values;
  }
  function initialCardValues(rules){
    const result={};
    for(const c of allCards())result[cardKey(c)]=standardCardValues(c,rules);
    return result;
  }
  // Individual capture points are independent of majority, sequence and
  // event bonuses. A missing override retains the chosen profile's value.
  function initialCardPoints(rules){
    const spec=scoreSpec(rules),result={};
    for(const card of allCards())result[cardKey(card)]=rules.scoreProfile==='seep'?seepCardPoints(card):specialPoints(card,spec);
    return result;
  }
  function cardPoints(card,rules){
    const key=cardKey(card),map=rules.cardPointOverrides;
    if(rules.customizeCardPoints&&map&&Object.hasOwn(map,key))return map[key];
    return rules.scoreProfile==='seep'?seepCardPoints(card):specialPoints(card,scoreSpec(rules));
  }
  function cardValues(card,rules){
    const key=cardKey(card),map=rules.cardValueOverrides;
    if(rules.customizeCardValues&&map&&Object.hasOwn(map,key)){
      const vals=map[key];
      return Array.isArray(vals)?vals.filter(v=>Number.isInteger(v)&&v>=1&&v<=30):[];
    }
    return standardCardValues(card,rules);
  }
  function cardValue(card,rules){return cardValues(card,rules)[0]??null;}
  function maxBuildValue(rules){
    if(!rules.customizeCardValues&&(rules.deckMode==='52'||rules.deckMode===undefined&&rules.deckSize!==40)&&!rules.jokerCount)
      return Math.max(rules.royalBigLittle?16:0,rules.royalAces?14:Number(rules.aceValue)||1,rules.royal?(rules.faceValues==='extended'?14:rules.faceValues==='italian'?10:13):10);
    return Math.max(0,...availableValues(rules));
  }
  function rankMatch(a,b,rules){
    return a.rank===b.rank&&!cardValues(a,rules).length&&!cardValues(b,rules).length;
  }
  function openingCapacity(deck,rule){
    if(rule==='basra')return deck.filter(c=>c.rank!==11&&c.id!=='D7').length;
    if(rule==='pasur'){
      const eligible=deck.filter(c=>c.rank!==11),faces=[12,13];
      return eligible.filter(c=>!faces.includes(c.rank)).length+faces.reduce((n,rank)=>n+Math.min(2,eligible.filter(c=>c.rank===rank).length),0);
    }
    if(rule==='distinct-nonpoints')return new Set(deck.filter(c=>c.rank!==1&&c.id!=='D10'&&c.id!=='S2').map(c=>c.rank)).size;
    if(rule==='no-three-faces'||rule==='no-three-kings'){
      const counts=new Map();for(const c of deck)counts.set(c.rank,(counts.get(c.rank)||0)+1);
      return [...counts].reduce((n,[rank,count])=>n+((rule==='no-three-faces'&&rank>=11&&rank<=13||rule==='no-three-kings'&&rank===13)?Math.min(2,count):count),0);
    }
    return deck.length;
  }
  function hasValue(hand, value, rules) {
    return hand.some(c => cardValues(c, rules).includes(value));
  }
  function findValuePartition(cards, target, desired, rules) {
    if (!cards.length || !Number.isInteger(target) || target < 1) return null;
    const possible = cards.map(x => cardValues(x.card, rules).filter(v => v <= target));
    if (possible.some(vals => !vals.length)) return null;
    // The common case has exactly one value for every card. No recursive
    // assignment or array copies are necessary before partitioning.
    if (possible.every(vals => vals.length === 1)) {
      return findPartition(cards.map((x,i) => ({card:x.card,v:possible[i][0]})), target, desired);
    }
    // For alternate values, prune branches whose remaining values cannot
    // make a total divisible by the target. Original value order is retained.
    const residues=Array(cards.length+1);
    residues[cards.length]=new Set([0]);
    for(let i=cards.length-1;i>=0;i--){
      const next=new Set();
      for(const value of possible[i])for(const rest of residues[i+1])next.add((value+rest)%target);
      residues[i]=next;
    }
    const chosen=[];
    const choose = (i,total) => {
      if(!residues[i].has((target-total%target)%target))return null;
      if (i === cards.length) return findPartition(chosen, target, desired);
      for (const v of possible[i]) {
        if(desired==='single'&&total+v>target)continue;
        chosen.push({card:cards[i].card,v});
        const result=choose(i+1,total+v);
        chosen.pop();
        if(result)return result;
      }
      return null;
    };
    return choose(0,0);
  }
  function makeDeck(rules=DEFAULT_RULES){
    const mode=rules.deckMode,cards=allCards();
    if(mode==='40')return cards.filter(c=>c.suit!=='X'&&c.rank<=10);
    if(mode==='52')return cards.filter(c=>c.suit!=='X');
    if(mode==='54')return cards;
    if(mode==='custom'){const ids=new Set(Array.isArray(rules.deckCards)?rules.deckCards:[]);return cards.filter(c=>ids.has(c.id));}
    // Compatibility for callers using the old deckSize/jokerCount API.
    return cards.filter(c=>c.suit==='X'?Number(c.id.slice(1))<=(rules.jokerCount||0):rules.deckSize!==40||c.rank<8||c.rank>10);
  }
  function shuffle(array, random = Math.random) {
    const deck = [...array];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }
  // Main four-player, 100-point Seep, as documented at
  // https://www.pagat.com/fishing/seep.html (not the 30-point/two-player variants).
  const seepNextSeat=seat=>(seat+3)%4;
  function seatAfter(rules,seat,steps=1){
    const count=rules.playerCount||2;
    return ((seat+(rules.turnDirection===-1?-1:1)*steps)%count+count)%count;
  }
  function buildOwners(element){
    return [...new Set(Array.isArray(element.owners)?element.owners:[element.owner])]
      .filter(owner=>Number.isInteger(owner)&&owner>=0);
  }
  function seepCardPoints(card){
    return card.suit==='S'?card.rank:card.rank===1?1:card.id==='D10'?6:0;
  }
  function beginSeepOpening(state,random){
    const bidder=seepNextSeat(state.dealer);
    let deck=state.stock;
    // Reject the whole opening when the bidder has no 9–K, as in the rules.
    // Reshuffle the preceding pack so deterministic test RNGs also advance.
    for(let attempt=0;attempt<1024;attempt++){
      const hand=deck.slice(-4).reverse();
      if(hand.some(c=>c.rank>=9&&c.rank<=13)){
        state.stock=deck.slice(0,-8);
        state.players[bidder].hand=hand;
        state.hiddenTable=deck.slice(-8,-4).reverse().map(card=>({id:`t${state.nextId++}`,type:'loose',card}));
        state.opening={stage:'bid',bidder,bid:null,hiddenTableCount:4};
        state.turn=bidder;
        state.lastAction='Opening four cards dealt. Bid 9–13 before the floor is revealed.';
        return;
      }
      deck=shuffle(deck,random);
    }
    throw new Error('The supplied shuffle could not produce a legal Seep opening.');
  }
  function completeSeepDeal(state){
    const bidder=state.opening.bidder;
    // Complete the first circuit, then two more four-card circuits.
    let seat=seepNextSeat(bidder);
    while(state.stock.length){
      const target=seat===bidder?11:12;
      const count=Math.min(4,target-state.players[seat].hand.length,state.stock.length);
      for(let i=0;i<count;i++)state.players[seat].hand.push(state.stock.pop());
      seat=seepNextSeat(seat);
    }
    state.opening=null;
    state.lastAction+=' Remaining cards dealt.';
  }
  function legalSeepBids(state){
    if(!state.rules.seepRules||state.opening?.stage!=='bid')return [];
    return [...new Set(state.players[state.turn].hand.filter(c=>c.rank>=9&&c.rank<=13).map(c=>c.rank))]
      .sort((a,b)=>a-b).map(value=>({kind:'bid',value,targetIds:[]}));
  }
  function makeState(rules = rulesFor(), dealer = null, scores = [], round = 1, random = Math.random) {
    rules=normalizeRules(rules);
    const validation=validateRules(rules);
    if(!validation.playable)throw new Error([...validation.errors,...validation.unavailable].join(' '));
    const n=rules.playerCount;
    dealer=dealer==null?(rules.turnDirection===-1?1:n-1):((dealer%n)+n)%n;
    const state = {
      rules: { ...rules }, players: Array.from({length:n},(_,i)=>({
        name:i===0?'You':n===2?'Computer':'CPU '+i,
        hand:[],captured:[],sweeps:0,captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0},score:scores[i]||0,...(rules.seepRules?{sweepPoints:0}:{})
      })), table: [], stock: shuffle(makeDeck(rules), random),
      dealer, turn: seatAfter(rules,dealer), lastCapture: null, nextId: 1, extraTurnFor: null, lastActor: null, unclaimed: [],
      previousPlay:null, scoreCarry:{cards:0},
      round, phase: 'playing', result: null, lastAction: 'New hand dealt.',
      log: [], moveNumber: 0
    };
    if(rules.seepRules){
      state.seepLead=(scores[0]||0)-(scores[1]||0);
      beginSeepOpening(state,random);
    }else drawCards(state, true, random);
    if(!rules.seepRules&&rules.openingCapture==='total15'){
      const cards=state.table.map(e=>e.card);let sums=new Set([0]);
      for(const card of cards){const next=new Set();for(const n of sums)for(const v of cardValues(card,rules))if(n+v<=30)next.add(n+v);sums=next;}
      const sweeps=sums.has(30)?2:sums.has(15)?1:0;
      if(sweeps){
        state.players[dealer].captured.push(...cards);state.players[dealer].sweeps+=sweeps;state.table=[];state.lastCapture=dealer;
        state.lastAction=state.players[dealer].name+' captured the opening table for '+sweeps+' sweep'+(sweeps===1?'':'s')+'.';
        state.log.push(state.lastAction);
      }
    }
    return state;
  }
  function newMatch(rules = rulesFor(), random = Math.random) {
    return makeState(rules, null, [], 1, random);
  }
  function specialOpeningDeal(state,random){
    const rules=state.rules,tableSize=rules.initialTableSize??4,n=state.players.length;
    for(let attempt=0;attempt<256;attempt++){
      if(attempt)state.stock=shuffle(makeDeck(rules),random);
      state.table=[];for(const player of state.players)player.hand=[];
      const count=rules.dealMode==='full'?state.stock.length-tableSize:Math.min(state.stock.length-tableSize,n*(rules.handSize||4));
      for(let i=0;i<count;i++)state.players[((state.dealer+(i+1)*(rules.turnDirection||1))%n+n)%n].hand.push(state.stock.pop());
      const layout=Array.from({length:tableSize},()=>state.stock.pop()),deferred=[];
      const counts=rank=>layout.filter(c=>c&&c.rank===rank).length;
      if(rules.initialTableRule==='pasur'&&(counts(11)>1||counts(12)>2||counts(13)>2))continue;
      let invalid=false;
      for(let i=0;i<layout.length;i++){
        while(layout[i]&&(layout[i].rank===11||rules.initialTableRule==='basra'&&layout[i].id==='D7')){
          deferred.push(layout[i]);layout[i]=state.stock.pop();
          // A second exposed jack causes a fresh Pasur deal, not a chain
          // of buried jacks. It also keeps the final opening layout legal.
          if(rules.initialTableRule==='pasur'&&layout[i]?.rank===11){invalid=true;break;}
        }
        if(!layout[i]||invalid){invalid=true;break;}
      }
      if(invalid||rules.initialTableRule==='pasur'&&(counts(12)>2||counts(13)>2))continue;
      state.stock.unshift(...deferred);
      state.table=layout.map(card=>({id:`t${state.nextId++}`,type:'loose',card}));
      return;
    }
    throw Error('Unable to deal a legal starting table after reshuffling.');
  }
  function drawCards(state, initial = false, random=Math.random) {
    if(initial&&['basra','pasur'].includes(state.rules.initialTableRule)){
      specialOpeningDeal(state,random);return;
    }
    if (initial) {
      const rule=state.rules.initialTableRule||'any',deferred=[];
      for(let i=0;i<(state.rules.initialTableSize??4);i++){
        let card;
        while(state.stock.length){
          const c=state.stock.pop(),same=state.table.filter(e=>e.card.rank===c.rank).length;
          const bad=rule==='distinct-nonpoints'?(same>0||c.rank===1||c.id==='D10'||c.id==='S2'):
            rule==='no-three-faces'?(c.rank>=11&&c.rank<=13&&same>=2):rule==='no-three-kings'?(c.rank===13&&same>=2):false;
          if(bad){deferred.push(c);continue;}card=c;break;
        }
        if(!card)throw Error('Unable to deal a legal starting table.');
        state.table.push({id:`t${state.nextId++}`,type:'loose',card});
      }
      state.stock.unshift(...deferred);
    }
    const count=state.rules.dealMode==='full'?state.stock.length:Math.min(state.stock.length,state.players.length*(state.rules.handSize||4));
    // Alternate from the nondealer, including a legal smaller/unequal final batch.
    for(let i=0;i<count;i++)state.players[seatAfter(state.rules,state.dealer,1+i)].hand.push(state.stock.pop());
  }
  function cardsInElement(element) {
    return element.type === 'loose' ? [element.card] : element.groups.flat();
  }
  function findPartition(cards, target, desired = 'any') {
    if (!cards.length || !Number.isInteger(target) || target < 1) return null;
    const values = cards.map(c => c.v);
    if (values.some(v => !Number.isInteger(v) || v < 1 || v > target)) return null;
    const total=values.reduce((sum,v)=>sum+v,0);
    if(total%target || (desired==='single'&&total!==target) ||
      (desired==='multiple'&&total<2*target))return null;
    // The unique single-group partition is always in original card order.
    if(total===target)return [cards.map(x=>x.card)];
    const failed=new Set();
    // First unchecked card always starts the next group, so each partition is found once.
    const walk = (remaining, groups) => {
      if (!remaining.length) {
        if (desired === 'single' && groups.length !== 1) return null;
        if (desired === 'multiple' && groups.length < 2) return null;
        return groups;
      }
      // Only impossible subproblems are memoized. A successful branch
      // still returns the original card identities in the original order.
      const key=remaining.map(x=>x.v).join(',');
      if(failed.has(key))return null;
      const [first, ...rest] = remaining;
      const choose = (offset, need, selected, leftovers) => {
        if (need === 0) {
          const result = walk(leftovers.concat(rest.slice(offset)), [...groups, [first, ...selected]]);
          if (result) return result;
          return null;
        }
        for (let i = offset; i < rest.length; i++) {
          if (rest[i].v > need) continue;
          const skipped = leftovers.concat(rest.slice(offset, i));
          const result = choose(i + 1, need - rest[i].v, [...selected, rest[i]], skipped);
          if (result) return result;
        }
        return null;
      };
      const result=choose(0, target - first.v, [], []);
      if(!result&&failed.size<4096)failed.add(key);
      return result;
    };
    const partition = walk(cards.map((card, i) => ({ ...card, v: values[i] })), []);
    return partition && partition.map(group => group.map(x => x.card));
  }
  function ownBuildObligation(state, table, hand, player) {
    if (state.rules.buildAnything) return null;
    // A multiple build occupies one table element, regardless of its number
    // of equal-valued groups. Each independent owned element needs a distinct
    // physical card in the remaining hand, even if the values are identical.
    const own = table.filter(element => element.type === 'build' && buildOwners(element).includes(player));
    const values = hand.map(card => cardValues(card, state.rules));
    const obligations = own.map(element => ({
      value: element.value,
      choices: values.flatMap((possible, index) => possible.includes(element.value) ? [index] : [])
    })).sort((a,b) => a.choices.length - b.choices.length);
    for (const obligation of obligations) {
      if (!obligation.choices.length) return `You must retain a ${obligation.value} to capture your existing build.`;
    }
    // Solve the small assignment problem, rather than counting ranks
    // independently. A Royal Ace, for example, cannot reserve both a 1
    // and a 14 build, but can reserve either if a different card covers the
    // other. Backtracking avoids rejecting valid overlapping value choices.
    const used = new Set();
    function reserve(index) {
      if (index === obligations.length) return true;
      for (const choice of obligations[index].choices) {
        if (used.has(choice)) continue;
        used.add(choice);
        if (reserve(index + 1)) return true;
        used.delete(choice);
      }
      return false;
    }
    if (own.length > hand.length || !reserve(0)) {
      return 'Each independent build needs its own matching capture card in your hand.';
    }
    return null;
  }
  // A non-null result replaces ordinary arithmetic for this physical card.
  // Each alternative is a complete selection, so a jack cannot take only
  // part of its eligible floor and an ace cannot evade an existing ace.
  function powerCaptureOptions(table,card,rules){
    const power=rules.cardPowers||'none',loose=table.filter(e=>e.type==='loose');
    if(power==='basra'){
      if(card.rank===11||card.id==='D7')return table.length?[table.map(e=>e.id)]:[];
      if(card.rank===12||card.rank===13){
        const ids=loose.filter(e=>e.card.rank===card.rank).map(e=>e.id);
        return ids.length?[ids]:[];
      }
    }
    if(power==='pasur'){
      if(card.rank===11){
        const ids=loose.filter(e=>e.card.suit!=='X'&&e.card.rank<=11).map(e=>e.id);
        return ids.length?[ids]:[];
      }
      if(card.rank===12||card.rank===13)return loose.filter(e=>e.card.rank===card.rank).map(e=>[e.id]);
    }
    if((power==='aceSweep'||power==='aceNoSweep')&&card.rank===1){
      const aces=loose.filter(e=>e.card.rank===1);
      return aces.length?aces.map(e=>[e.id]):table.length?[table.map(e=>e.id)]:[];
    }
    return null;
  }
  function describeComplementaryCapture(selection,card,rules){
    if(selection.some(e=>e.type!=='loose'))return {ok:false,reason:'Complementary captures use unbuilt table cards.'};
    const targets=cardValues(card,rules).map(v=>rules.captureTotal-v).filter(v=>v>0);
    const maximum=Math.max(0,...targets);
    let sums=new Set([0]);
    for(const item of selection){
      const next=new Set();
      for(const value of cardValues(item.card,rules))for(const sum of sums)if(sum+value<=maximum)next.add(sum+value);
      sums=next;if(!sums.size)break;
    }
    const value=targets.find(target=>sums.has(target));
    return value===undefined?{ok:false,reason:'The played card and selected table cards must total '+rules.captureTotal+'.'}:{ok:true,value,captureRule:'total'};
  }
  function describeCapture(selection,card,rules,table=selection){
    if(!selection.length)return {ok:false,reason:'Select at least one table card to capture.'};
    const powers=powerCaptureOptions(table,card,rules);
    if(powers!==null){
      const ids=new Set(selection.map(e=>e.id));
      return powers.some(option=>option.length===ids.size&&option.every(id=>ids.has(id)))
        ?{ok:true,power:true}:{ok:false,reason:'Select the complete capture required by this card’s special power.'};
    }
    if(rules.captureRule==='total')return describeComplementaryCapture(selection,card,rules);
    const match=describeMatchingCapture(selection,card,rules);
    if(match.ok||rules.captureRule!=='matchOrTotal')return match;
    return describeComplementaryCapture(selection,card,rules);
  }
  function describeMatchingCapture(selection, card, rules) {
    if (!selection.length) return { ok:false, reason:'Select at least one table card to capture.' };
    if(rules.directCapture===false||rules.additiveCapture===false||rules.captureGroups==='one'||rules.additiveBuilds){
      return describeCustomCapture(selection,card,rules);
    }
    const playedValues = cardValues(card, rules);
    if (!playedValues.length) {
      if (selection.length !== 1 || selection[0].type !== 'loose' || !rankMatch(selection[0].card,card,rules)) {
        return { ok:false, reason:'A non-numerical face card or rank-only card captures one equal-rank card that is also rank-only.' };
      }
      return {ok:true};
    }
    const loose = selection.filter(e => e.type === 'loose').map(e => ({card:e.card}));
    const builds = selection.filter(e => e.type === 'build');
    for (const value of playedValues) {
      if (builds.some(e => e.value !== value)) continue;
      if (loose.length && !findValuePartition(loose, value, 'any', rules)) continue;
      if (builds.length || loose.length) return {ok:true, value};
    }
    return {ok:false, reason:'Selected cards must form matching groups at one legal value (builds must match exactly).'};
  }
  function describeCustomCapture(selection,card,rules){
    const direct=rules.directCapture!==false,sum=rules.additiveCapture!==false;
    const played=cardValues(card,rules);
    if(!played.length)return direct&&selection.length===1&&selection[0].type==='loose'&&rankMatch(selection[0].card,card,rules)
      ?{ok:true}:{ok:false,reason:'Non-numerical face cards require a direct rank match.'};
    for(const target of played){
      const fixed=selection.filter(e=>e.type==='build'&&(!rules.additiveBuilds||e.groups.length!==1));
      if(fixed.some(e=>e.value!==target))continue;
      const entries=selection.filter(e=>!fixed.includes(e));
      const choices=entries.map(e=>{
        const vals=e.type==='build'?[e.value]:cardValues(e.card,rules);
        return vals.filter(v=>v<=target&&(e.type==='build'||direct||v!==target)&&(sum||v===target));
      });
      if(choices.some(x=>!x.length))continue;
      const chosen=[];
      function walk(i,total){
        if(i===entries.length){
          if(!chosen.length)return fixed.length>0&&(rules.captureGroups!=='one'||fixed.length===1);
          const groups=findPartition(chosen,target,rules.captureGroups==='one'?'single':'any');
          return !!groups&&(rules.captureGroups!=='one'||groups.length+fixed.length===1);
        }
        for(const v of choices[i]){
          if(rules.captureGroups==='one'&&total+v>target)continue;
          chosen.push({card:entries[i],v});const ok=walk(i+1,total+v);chosen.pop();if(ok)return true;
        }
        return false;
      }
      if(walk(0,0))return {ok:true,value:target};
    }
    return {ok:false,reason:'The selected cards do not satisfy the enabled capture methods or group limit.'};
  }
  // Exact complementary sums use bounded suffix reachability (at most 30
  // values per suffix). Unlike modulo matching, larger multiples are never
  // generated and rejected, even on a crowded table.
  function* exactSumSelections(entries,target,stop=()=>false){
    if(target<1)return;
    const suffix=Array(entries.length+1);suffix[entries.length]=new Set([0]);
    for(let i=entries.length-1;i>=0;i--){
      suffix[i]=new Set(suffix[i+1]);
      for(const v of entries[i].values)for(const n of suffix[i+1])if(n+v<=target)suffix[i].add(n+v);
    }
    if(!suffix[0].has(target))return;
    function* walk(start,sums,ids){
      if(stop())return;
      if(ids.length&&sums.has(target))yield ids;
      for(let i=start;i<entries.length&&!stop();i++){
        const next=new Set();
        for(const n of sums)for(const v of entries[i].values)if(n+v<=target&&suffix[i+1].has(target-n-v))next.add(n+v);
        if(next.size)yield* walk(i+1,next,[...ids,entries[i].id]);
      }
    }
    yield* walk(0,new Set([0]),[]);
  }
  function* rawCaptureMoves(state,card,stop=()=>false){
    const captureRule=state.rules.captureRule||'match';
    const powers=powerCaptureOptions(state.table,card,state.rules);
    if(powers!==null){
      for(const ids of powers){if(stop())return;yield {kind:'capture',cardId:card.id,targetIds:ids};}
      return;
    }
    const seen=new Set();
    if(captureRule!=='match'){
      for(const value of cardValues(card,state.rules)){
        const target=state.rules.captureTotal-value;
        const entries=state.table.filter(e=>e.type==='loose').map(e=>({id:e.id,values:cardValues(e.card,state.rules).filter(v=>v<=target)})).filter(e=>e.values.length);
        for(const ids of exactSumSelections(entries,target,stop)){
          const key=ids.slice().sort().join(',');if(seen.has(key))continue;seen.add(key);
          yield {kind:'capture',cardId:card.id,targetIds:ids};
        }
      }
      if(captureRule==='total')return;
    }
    const vals=cardValues(card,state.rules);
    if(!vals.length){
      for(const item of state.table)if(item.type==='loose'&&rankMatch(item.card,card,state.rules))yield {kind:'capture',cardId:card.id,targetIds:[item.id]};
      return;
    }
    for(const target of vals){
      const entries=[...state.table.filter(x=>x.type==='build'&&(x.value===target||state.rules.additiveBuilds&&x.groups.length===1&&x.value<target)).map(x=>({id:x.id,values:[x.value]})),
        ...state.table.filter(x=>x.type==='loose').map(x=>({id:x.id,values:cardValues(x.card,state.rules).filter(v=>v<=target)})).filter(x=>x.values.length)];
      for(const ids of hintSubsets(entries,target,[0],false,stop)){
        const key=ids.slice().sort().join(',');if(seen.has(key))continue;seen.add(key);
        yield {kind:'capture',cardId:card.id,targetIds:ids};
      }
    }
  }
  function capturePolicy(state,action,card,selected){
    const rules=state.rules;
    if(action.kind==='trail'&&rules.forcedCapture&&rules.forcedCapture!=='optional'&&(rules.forcedCapture!=='faces'||card.rank>=11&&card.rank<=13)){
      const candidates=rules.forcedCapture==='direct'?state.table.filter(e=>e.type==='loose').map(e=>({kind:'capture',cardId:card.id,targetIds:[e.id]})):rawCaptureMoves(state,card);
      for(const move of candidates){
        if(validateAction(state,move,true).ok)return 'This card has a compulsory legal capture.';
      }
    }
    if(action.kind==='capture'&&rules.captureExtent&&rules.captureExtent!=='choice'){
      const ids=new Set(action.targetIds),size=selected.reduce((n,e)=>n+cardsInElement(e).length,0);
      for(const move of rawCaptureMoves(state,card)){
        if(rules.captureExtent==='maximal'&&!(move.targetIds.length>ids.size&&[...ids].every(id=>move.targetIds.includes(id))))continue;
        const candidateSize=state.table.filter(e=>move.targetIds.includes(e.id)).reduce((n,e)=>n+cardsInElement(e).length,0);
        if(rules.captureExtent==='maximum'&&candidateSize<=size)continue;
        if(validateAction(state,move,true).ok)return rules.captureExtent==='maximal'?'Include the remaining eligible capture group.':'Choose a legal capture taking the most cards.';
      }
    }
    return null;
  }
  // A build always stores a positive capture value. A negative calculation
  // can additionally record its signed result for display and history.
  // Once declared, its announced magnitude is used for matching, building,
  // reservations and further modifications.
  function redSuit(card){return card.suit==='H'||card.suit==='D';}
  function constructionValues(card,rules){
    const sign=rules.colorArithmetic&&redSuit(card)?-1:1;
    return cardValues(card,rules).map(v=>v*sign);
  }
  function signedTotals(cards,rules){
    let totals=new Set([0]);
    for(const {card} of cards){
      const vals=constructionValues(card,rules);
      if(!vals.length)return new Set();
      const next=new Set();
      for(const total of totals)for(const v of vals)next.add(total+v);
      totals=next;
    }
    return totals;
  }
  // Single-card matching groups need no arithmetic and retain their
  // magnitude. For groups involving arithmetic, color determines the sign.
  function coloredGroupValue(cards,target,rules){
    if(cards.length===1)return cardValues(cards[0].card,rules).includes(target)?target:null;
    if(!cards.length)return null;
    const red=cards.filter(x=>redSuit(x.card)).length,black=cards.length-red;
    if(red&&!rules.subtractiveBuilds||black>1&&rules.additiveBuilding===false)return null;
    const totals=signedTotals(cards,rules);
    return totals.has(target)?target:rules.negativeBuilds&&rules.subtractiveBuilds&&totals.has(-target)?-target:null;
  }
  function coloredPartition(cards,target,desired,rules){
    if(!cards.length||cards.some(x=>!cardValues(x.card,rules).length))return null;
    // Fast paths for monochrome groups; the ordinary partition solver
    // is valid for these when the corresponding arithmetic is enabled.
    const red=cards.filter(x=>redSuit(x.card)).length;
    if(red===0&&rules.additiveBuilding!==false||red===cards.length&&rules.subtractiveBuilds&&rules.negativeBuilds)
      return findValuePartition(cards,target,desired,rules);
    if(desired==='single')return coloredGroupValue(cards,target,rules)!==null?[cards.map(x=>x.card)]:null;
    const failed=new Set();
    function split(remaining,needMultiple){
      if(!remaining.length)return needMultiple?null:[];
      const key=remaining.map(x=>x.card.id).join(',')+':'+needMultiple;
      if(failed.has(key))return null;
      if(!needMultiple&&coloredGroupValue(remaining,target,rules)!==null)return [remaining.map(x=>x.card)];
      // Every successful group contributes a multiple of the magnitude,
      // even when its signed value is negative.
      if(![...signedTotals(remaining,rules)].some(v=>v%target===0)){failed.add(key);return null;}
      const [first,...rest]=remaining;
      function choose(index,group,left){
        if(coloredGroupValue(group,target,rules)!==null){
          const others=left.concat(rest.slice(index));
          if(!needMultiple||others.length){
            const tail=split(others,false);
            if(tail)return [group.map(x=>x.card),...tail];
          }
        }
        for(let i=index;i<rest.length;i++){
          const next=choose(i+1,group.concat(rest[i]),left.concat(rest.slice(index,i)));
          if(next)return next;
        }
        return null;
      }
      const result=choose(0,[first],[]);
      if(!result&&failed.size<4096)failed.add(key);
      return result;
    }
    return split(cards,desired==='multiple');
  }
  function subtractionValue(played,table,target,rules){
    if(!rules.subtractiveBuilds||rules.colorArithmetic)return null;
    const differences=played.flatMap(v=>table.map(w=>w-v));
    if(differences.includes(target))return target;
    if(differences.includes(-target))return rules.negativeBuilds?-target:target;
    return null;
  }
  function modificationValues(oldValue,card,rules){
    const vals=cardValues(card,rules),red=redSuit(card);
    const results=vals.flatMap(v=>[
      ...(rules.additiveBuilding!==false&&(!rules.colorArithmetic||!red)?[oldValue+v]:[]),
      ...(rules.subtractiveBuilds&&(!rules.colorArithmetic||red)?[oldValue-v]:[])
    ]);
    return [...new Set(results.filter(v=>v!==0&&(v>0||rules.negativeBuilds)))];
  }
  function modificationValue(oldValue,card,newValue,rules){
    const possible=modificationValues(oldValue,card,rules);
    return possible.includes(newValue)?newValue:possible.includes(-newValue)?-newValue:null;
  }
  function signedBuildResult(value,groups,operation,signed=value){
    return {ok:true,build:{value,groups,kind:groups.length===1?'single':'multiple',operation,
      ...(groups.length===1&&signed<0?{signedValue:signed}:{})}};
  }
  // When addition is disabled, a same-value card can still form its
  // own group in a multiple build, or be declared alone.
  function constructionPartition(cards,target,desired,rules){
    if(rules.colorArithmetic)return coloredPartition(cards,target,desired,rules);
    if(rules.additiveBuilding!==false)return findValuePartition(cards,target,desired,rules);
    if(!cards.length||cards.some(x=>!cardValues(x.card,rules).includes(target)))return null;
    if(desired==='single'&&cards.length!==1||desired==='multiple'&&cards.length<2)return null;
    return cards.map(x=>[x.card]);
  }
  function canModifyValue(oldValue,card,newValue,rules){
    return modificationValue(oldValue,card,newValue,rules)!==null;
  }
  function describeBuild(selection, card, remainingHand, rules, requestedValue, requestedMode) {
    if (!rules.builds) return { ok:false, reason:'Building is disabled.' };
    const playedValues = cardValues(card, rules);
    if (!playedValues.length) return {ok:false,reason:'This card has no numerical build value.'};
    if (!Number.isInteger(requestedValue) || requestedValue < 1 || requestedValue > maxBuildValue(rules)) {
      return {ok:false, reason:'Choose a valid build value.'};
    }
    if((rules.buildRange&&rules.buildRange!=='all'||rules.buildAnything)&&!buildTargets(rules).includes(requestedValue))return {ok:false,reason:'That build value is outside the permitted range.'};
    if (!rules.buildAnything && !hasValue(remainingHand, requestedValue, rules)) {
      return {ok:false,reason:`Keep a ${requestedValue} in hand to capture your build (or turn Build Obligation off).`};
    }
    const builds = selection.filter(e => e.type === 'build');
    const loose = selection.filter(e => e.type === 'loose').map(e => ({card:e.card}));
    if (loose.some(x => !cardValues(x.card, rules).length)) {
      return {ok:false,reason:'Face cards need numerical Royal values to form builds.'};
    }
    if (builds.length > 1) {
      // One contributed hand card must raise exactly one single build.
      // Other selected builds may join only at their unchanged value.
      if(requestedMode!=='merge'||!rules.multipleBuilds)
        return {ok:false,reason:'A raise-and-merge requires Multiple Builds.'};
      const lower=builds.filter(b=>b.value!==requestedValue);
      const matching=builds.filter(b=>b.value===requestedValue);
      if(!lower.length&&rules.mergeSameValue){
        const extra=constructionPartition([{card},...loose],requestedValue,'any',rules);
        if(extra)return {ok:true,build:{value:requestedValue,groups:matching.flatMap(b=>b.groups).concat(extra),kind:'multiple',operation:'merge'}};
      }
      if(lower.length!==1||!matching.length||lower[0].groups.length!==1||
        !canModifyValue(lower[0].value,card,requestedValue,rules))
        return {ok:false,reason:'Raise or lower one single build and combine only same-value builds.'};
      const extra=loose.length?constructionPartition(loose,requestedValue,'any',rules):[];
      if(!extra)return {ok:false,reason:'Table cards must form complete matching groups.'};
      const groups=[...matching.flatMap(b=>b.groups),lower[0].groups[0].concat(card),...extra];
      return {ok:true,build:{value:requestedValue,groups,kind:'multiple',operation:'merge'}};
    }
    if(requestedMode==='merge')return {ok:false,reason:'Select a single build to raise and a matching build to merge.'};
    if (!builds.length) {
      if (!loose.length && !rules.singleCardBuild) return {ok:false,reason:'Select at least one table card to build.'};
      let groups = constructionPartition([{card}, ...loose], requestedValue,
        requestedMode === 'single' ? 'single' : requestedMode === 'multiple' ? 'multiple' : 'any', rules);
      let signed=requestedValue;
      if(groups&&groups.length===1&&rules.colorArithmetic)signed=coloredGroupValue(groups[0].map(card=>({card})),requestedValue,rules)??requestedValue;
      if(!groups&&loose.length===1&&requestedMode!=='multiple'){
        const difference=subtractionValue(playedValues,cardValues(loose[0].card,rules),requestedValue,rules);
        if(difference!==null){groups=[[card,loose[0].card]];signed=difference;}
      }
      if (!groups) return {ok:false,reason:'Selected cards do not form the requested build.'};
      if (groups.length > 1 && !rules.multipleBuilds) return {ok:false,reason:'Multiple builds are disabled.'};
      return signedBuildResult(requestedValue,groups,'create',signed);
    }
    const current = builds[0];
    if (requestedValue === current.value && requestedMode !== 'raise') {
      if (!rules.multipleBuilds) return {ok:false,reason:'Multiple builds are disabled.'};
      const groups = constructionPartition([{card}, ...loose], current.value, 'any', rules);
      if (!groups) return {ok:false,reason:'The additional group must equal the build value.'};
      return {ok:true,build:{value:current.value,groups:current.groups.concat(groups),kind:'multiple',operation:'extend'}};
    }
    if (requestedMode === 'extend') return {ok:false,reason:'Extending preserves the build value.'};
    if (current.groups.length > 1) return {ok:false,reason:'A multiple build cannot be raised or lowered.'};
    const signed=modificationValue(current.value,card,requestedValue,rules);
    if (signed===null) {
      return {ok:false,reason:'The played card must change this build to its new value.'};
    }
    const extraGroups = loose.length ? constructionPartition(loose, requestedValue, 'any', rules) : [];
    if (!extraGroups) return {ok:false,reason:'Table cards must form extra complete groups when raising.'};
    if (extraGroups.length && !rules.multipleBuilds) return {ok:false,reason:'Multiple builds are disabled.'};
    return signedBuildResult(requestedValue,[current.groups[0].concat(card),...extraGroups],signed<current.value?'lower':'raise',signed);
  }
  function seepLooseGroup(elements,value){
    const found=Array(value+1).fill(null);found[0]=[];
    for(const e of elements){
      if(e.type!=='loose'||e.card.rank>value)continue;
      for(let total=value;total>=e.card.rank;total--)
        if(found[total]===null&&found[total-e.card.rank]!==null)
          found[total]=[...found[total-e.card.rank],e.id];
    }
    return found[value];
  }
  function describeSeepBuild(state,selection,card,remainingHand,value){
    if(!Number.isInteger(value)||value<9||value>13)return {ok:false,reason:'Seep houses must have a value from 9 to 13.'};
    if(!selection.length)return {ok:false,reason:'A Seep house needs at least one floor card.'};
    const player=state.turn,rules=state.rules;
    const matching=selection.filter(e=>e.type==='build'&&e.value===value);
    const changed=selection.filter(e=>e.type==='build'&&e.value!==value);
    const loose=selection.filter(e=>e.type==='loose').map(e=>({card:e.card}));
    let groups,operation;
    if(changed.length){
      if(changed.length!==1||changed[0].groups.length!==1)
        return {ok:false,reason:'Only one ordinary house can be broken; cemented houses cannot change value.'};
      const house=changed[0];
      if(buildOwners(house).includes(player))return {ok:false,reason:'You cannot break your own house.'};
      if(house.value+card.rank!==value)return {ok:false,reason:'Break a house using only the card played from hand.'};
      const extra=loose.length?findValuePartition(loose,value,'any',rules):[];
      if(!extra)return {ok:false,reason:'Additional floor cards must form complete groups of the new house value.'};
      groups=[...matching.flatMap(b=>b.groups),house.groups[0].concat(card),...extra];
      operation=matching.length?'merge':'raise';
    }else{
      const extra=findValuePartition([{card},...loose],value,'any',rules);
      if(!extra)return {ok:false,reason:'The played card and selected loose cards must make complete groups of the house value.'};
      groups=[...matching.flatMap(b=>b.groups),...extra];
      operation=matching.length?'extend':'create';
    }
    // Cementing preserves an existing owner's promise. An opposing player
    // joins the owners; a partner can add on the strength of that promise.
    const owners=[...new Set(matching.flatMap(buildOwners))];
    const partnerBacking=owners.some(owner=>sameSide(rules,owner,player));
    if(!partnerBacking){
      if(!hasValue(remainingHand,value,rules))return {ok:false,reason:`Keep a ${value} in hand to own this house.`};
      owners.push(player);
    }
    const ids=new Set(selection.map(e=>e.id)),remaining=state.table.filter(e=>!ids.has(e.id));
    if(remaining.some(e=>e.type==='build'&&e.value===value))
      return {ok:false,reason:'Combine every house of the same value.'};
    if(seepLooseGroup(remaining,value))
      return {ok:false,reason:'Cement all remaining matching floor cards and complete sum groups into this house.'};
    if(rules.seepHouseLimit&&remaining.filter(e=>e.type==='build').length+1>rules.seepHouseLimit)
      return {ok:false,reason:'The table-wide Seep house limit has been reached.'};
    return {ok:true,build:{value,groups,kind:groups.length>1?'multiple':'single',operation,owner:owners[0],owners}};
  }
  function seepBuildOptions(state,cardId,targetIds){
    const hand=state.players[state.turn].hand,card=hand.find(c=>c.id===cardId);
    if(!card)return [];
    const options=[];
    for(let value=9;value<=13;value++){
      const ids=[...new Set(targetIds||[])];
      if(ids.some(id=>!state.table.some(e=>e.id===id)))continue;
      // Every consumed group is explicit in the returned action, so the
      // renderer and undo snapshot see the same cards as the rules engine.
      for(const b of state.table)if(b.type==='build'&&b.value===value&&!ids.includes(b.id))ids.push(b.id);
      let group;
      while((group=seepLooseGroup(state.table.filter(e=>!ids.includes(e.id)),value)))ids.push(...group);
      const action={kind:'build',cardId,targetIds:ids,value,mode:'seep'};
      const check=validateAction(state,action);
      if(check.ok)options.push({...action,label:buildActionLabel(card,value,check.build,state.rules),detail:check.build.kind});
    }
    return options;
  }
  // A claim uses only captured points. In the three-sided game, a
  // provisional club lead is not secure while uncaptured clubs could
  // still change the winner or trigger the unusual tied-pair exception.
  function claimStatus(state,playerIndex=state?.turn){
    if(!state||state.phase!=='playing'||state.rules.scoreProfile!=='pasur')return {ok:false,reason:'A mid-hand claim is available only in a playing Pâsur hand.'};
    if(!Number.isInteger(playerIndex)||!state.players[playerIndex])return {ok:false,reason:'Choose a valid claimant.'};
    const sides=scoringSides(state),target=state.rules.winningScore,previous=sides.map(s=>s.score),bestPrevious=Math.max(...previous);
    if(bestPrevious>=target&&previous.filter(s=>s===bestPrevious).length>1)return {ok:false,reason:'Tied target scores must be resolved at the end of this hand.'};
    const points=scoreHand(state).map(p=>({...p}));
    if(sides.length===3){
      const counts=sides.map(s=>s.captured.filter(c=>c.suit==='C').length);
      const remaining=Math.max(0,makeDeck(state.rules).filter(c=>c.suit==='C').length-counts.reduce((a,b)=>a+b,0));
      const winners=new Set();
      for(let a=0;a<=remaining;a++)for(let b=0;b<=remaining-a;b++)winners.add(pasurClubWinner([counts[0]+a,counts[1]+b,counts[2]+remaining-a-b]));
      const certain=winners.size===1?[...winners][0]:null;
      for(let i=0;i<points.length;i++){
        const clubs=i===certain?7:0;
        points[i].total+=clubs-points[i].spades;points[i].spades=clubs;
      }
    }
    const scores=sides.map((side,i)=>side.score+points[i].total),best=Math.max(...scores);
    const leaders=scores.flatMap((score,i)=>score===best?[i]:[]),claimant=sideFor(state.rules,playerIndex);
    if(scores[claimant]<target)return {ok:false,reason:'Your captured points have not yet reached '+target+'.'};
    if(leaders.length!==1||leaders[0]!==claimant)return {ok:false,reason:'A claim needs a unique lead at the target score.'};
    return {ok:true,points,scores,winner:claimant,playerIndex};
  }
  function validateAction(state, action, skipPolicies = false) {
    if (!state || state.phase !== 'playing') return { ok: false, reason: 'This hand has ended.' };
    if(state.rules.seepRules&&state.opening?.stage==='bid'){
      if(state.turn!==state.opening.bidder||action?.kind!=='bid'||!legalSeepBids(state).some(b=>b.value===action.value))
        return {ok:false,reason:'Bid the value of a 9, 10, jack, queen or king in your opening hand.'};
      return {ok:true};
    }
    if(action?.kind==='claim')return claimStatus(state,action.playerIndex??state.turn);
    if (!action || !['capture', 'trail', 'build'].includes(action.kind)) return { ok: false, reason: 'Unknown move.' };
    const player = state.turn;
    const hand = state.players[player].hand;
    const card = hand.find(c => c.id === action.cardId);
    if (!card) return { ok: false, reason: 'Choose a card from your hand.' };
    const selectedIds = action.targetIds || [];
    if (new Set(selectedIds).size !== selectedIds.length) return { ok: false, reason: 'Duplicate table selection.' };
    const selected = selectedIds.map(id => state.table.find(e => e.id === id));
    if (selected.some(x => !x)) return { ok: false, reason: 'That table selection is no longer available.' };
    const remainingHand = hand.filter(c => c.id !== card.id);
    // An owner without a matching card under Build To Anything must not be trapped.
    const own = state.table.filter(e => e.type === 'build' && buildOwners(e).includes(player) &&
      (!state.rules.buildAnything || hasValue(hand, e.value, state.rules)));
    const remainingTable = state.table.filter(e => !selectedIds.includes(e.id));
    let outcome;
    if (action.kind === 'trail') {
      if (selected.length) return { ok: false, reason: 'Deselect table cards before trailing.' };
      if (!state.rules.allowTrailWithOwnBuild && own.length) {
        return { ok: false, reason: 'You cannot trail while owning an active build.' };
      }
      outcome = { ok: true };
    } else if (action.kind === 'capture') {
      // The reference app calls these relaxed restrictions Pirate Captures.
      if (own.length && !state.rules.pirateCaptures && !own.some(e => selectedIds.includes(e.id))) {
        return {ok:false,reason:'Capture your own build first, or enable Pirate Captures.'};
      }
      outcome = describeCapture(selected, card, state.rules, state.table);
    } else {
      if (own.length && !state.rules.pirateBuilds && !own.some(e => selectedIds.includes(e.id))) {
        return {ok:false,reason:'Finish your current build first, or enable Pirate Builds.'};
      }
      outcome = state.rules.seepRules?describeSeepBuild(state,selected,card,remainingHand,action.value)
        :describeBuild(selected, card, remainingHand, state.rules, action.value, action.mode);
      if(outcome.ok&&!state.rules.seepRules){
        const changed=selected.filter(e=>e.type==='build'&&(e.value!==outcome.build.value||selected.filter(x=>x.type==='build').length===1&&['raise','lower'].includes(outcome.build.operation)));
        if(changed.some(e=>e.owner===player?state.rules.raiseOwnBuild===false:state.rules.raiseOpponentBuild===false))
          return {ok:false,reason:'Raising or lowering the selected single build is disabled.'};
        if(state.rules.mergeSameValue&&remainingTable.some(e=>e.type==='build'&&e.value===outcome.build.value))
          return {ok:false,reason:'Combine all same-value builds in this move.'};
        if(state.rules.absorbMatching&&remainingTable.some(e=>e.type==='loose'&&cardValues(e.card,state.rules).includes(outcome.build.value)))
          return {ok:false,reason:'Combine all individual table cards with the same value as the build.'};
        if(state.rules.buildLimit&&state.rules.buildLimit!=='unlimited'&&remainingTable.filter(e=>e.type==='build'&&e.owner===player).length+1>Number(state.rules.buildLimit))
          return {ok:false,reason:'The independent build limit has been reached.'};
      }
    }
    if (!outcome.ok) return outcome;
    if(state.rules.seepRules&&state.opening?.stage==='play'){
      if(action.kind==='build'?action.value!==state.opening.bid:card.rank!==state.opening.bid)
        return {ok:false,reason:`The opening play must build ${state.opening.bid}, or play a card of that value.`};
    }
    if(action.kind==='capture'&&!outcome.power&&state.rules.captureRule!=='total'&&state.rules.directPriority&&state.rules.directCapture!==false){
      const vals=cardValues(card,state.rules);
      const matching=state.table.filter(x=>x.type==='loose'&&(vals.length?cardValues(x.card,state.rules).some(v=>vals.includes(v)):rankMatch(x.card,card,state.rules)));
      const legalMatching=matching.filter(x=>(!own.length||state.rules.pirateCaptures)&&
        !ownBuildObligation(state,state.table.filter(e=>e.id!==x.id),remainingHand,player));
      if(legalMatching.length&&(selected.length!==1||!legalMatching.some(x=>x.id===selected[0].id)))return {ok:false,reason:'A legal direct matching card takes priority over sums.'};
    }
    const resultTable = action.kind === 'trail'
      ? [...state.table, { id: 'preview', type: 'loose', card }]
      : action.kind === 'capture' ? remainingTable
      : [...remainingTable, { id: 'preview', type: 'build', value: outcome.build.value, groups: outcome.build.groups, owner: outcome.build.owner??player,
        ...(outcome.build.owners?{owners:outcome.build.owners}:{}),...(outcome.build.signedValue<0?{signedValue:outcome.build.signedValue}:{}) }];
    const obligation = ownBuildObligation(state, resultTable, remainingHand, player);
    if (obligation) return { ok: false, reason: obligation };
    if(!skipPolicies){const policy=capturePolicy(state,action,card,selected);if(policy)return {ok:false,reason:policy};}
    return { ...outcome, card, selected, remainingTable };
  }
  // Label the resulting stack, never the rank of the card being played.
  // All currently legal builds have numerical targets. If a future rule
  // supports non-numerical face-rank builds, their target can be J, Q or K.
  function buildActionLabel(_card, value, build, _rules) {
    const title = build.operation === 'lower' ? 'Lower to' : build.operation === 'raise' ? 'Raise to'
      : build.kind === 'multiple' ? 'Multiple Build' : 'Build';
    return `${title} ${build.signedValue??value}`;
  }
  function legalBuildOptions(state, cardId, targetIds) {
    if (!state.rules.builds || !cardId) return [];
    if(state.rules.seepRules)return state.opening?.stage==='bid'?[]:seepBuildOptions(state,cardId,targetIds);
    const hand = state.players[state.turn].hand;
    const values = state.rules.buildAnything ? buildTargets(state.rules) : [...new Set(hand.filter(c => c.id !== cardId).flatMap(c => cardValues(c, state.rules)))];
    const selection = (targetIds || []).map(id => state.table.find(e => e.id === id));
    const buildCount=selection.filter(e=>e&&e.type==='build').length;
    const possibilities = [];
    for (const value of values) {
      for (const mode of buildCount>1 ? ['merge'] : buildCount ? ['extend', 'raise'] : ['single', 'multiple']) {
        const action = { kind: 'build', cardId, targetIds: targetIds || [], value, mode };
        const check = validateAction(state, action);
        if (check.ok) {
          const label = buildActionLabel(hand.find(c => c.id === cardId), value, check.build, state.rules);
          possibilities.push({...action,label,detail:check.build.kind});
        }
      }
    }
    return possibilities;
  }
  // The contextual menu may offer a merge with the player's existing
  // equal-valued build even when only the smaller build is selected.
  // The actual action always includes every consumed stack explicitly.
  function contextualBuildOptions(state,cardId,targetIds){
    const options=legalBuildOptions(state,cardId,targetIds);
    if(state.rules.seepRules)return options;
    if(!state.rules.builds||!state.rules.multipleBuilds)return options;
    const ids=targetIds||[];
    const selected=state.table.filter(b=>b.type==='build'&&ids.includes(b.id));
    if(selected.length!==1||selected[0].groups.length!==1)return options;
    const card=state.players[state.turn].hand.find(c=>c.id===cardId);
    if(!card)return options;
    for(const value of new Set(modificationValues(selected[0].value,card,state.rules).map(Math.abs))){
      const matching=state.table.filter(b=>b.type==='build'&&b.owner===state.turn&&b.value===value&&!ids.includes(b.id));
      // Prefer the existing matching stack as the visual base.
      if(matching.length)options.push(...legalBuildOptions(state,cardId,[...matching.map(b=>b.id),...ids])
        .filter(move=>move.mode==='merge'&&move.value===value));
    }
    return options;
  }
  function sweepEligible(state,card,selection){
    const rules=state.rules,player=state.players[state.turn];
    const handCards=state.players.reduce((n,p)=>n+p.hand.length,0)-(player.hand.some(c=>c.id===card.id)?1:0);
    if(rules.ignoreOpeningSweep&&state.moveNumber===0||rules.ignoreFinalSweep&&!state.stock.length&&handCards===0||rules.ignoreLastBatchSweep&&!state.stock.length)return false;
    if(rules.sweepScoreLimit&&player.score>=rules.sweepScoreLimit)return false;
    if(rules.cardPowers==='pasur'&&card.rank===11||rules.cardPowers==='aceNoSweep'&&card.rank===1)return false;
    if(rules.cardPowers==='basra'){
      if(card.rank===11)return false;
      if(card.id==='D7'){
        const cards=selection.flatMap(cardsInElement);
        if(cards.some(c=>c.suit==='X'||c.rank>10||!cardValues(c,rules).length))return false;
        return cards.reduce((n,c)=>n+Math.min(...cardValues(c,rules)),0)<=10;
      }
    }
    return true;
  }
  function recordSweep(state,playerIndex){
    if(state.rules.sweepCancel&&state.rules.sweepCancelMode==='immediate'){
      const opponent=state.players.find((p,i)=>!sameSide(state.rules,i,playerIndex)&&p.sweeps>0);
      if(opponent){opponent.sweeps--;return;}
    }
    state.players[playerIndex].sweeps++;
  }
  function captureBonusPoints(state,played,selected){
    if(!state.rules.sameSuitBonus&&!state.rules.largeCaptureBonus&&!state.rules.previousCardBonus)return {sameSuit:0,largeCapture:0,previousCard:0};
    const cards=selected.flatMap(cardsInElement),rules=state.rules,previous=state.previousPlay;
    return {
      sameSuit:cards.length&&cards.every(c=>c.suit===played.suit)?rules.sameSuitBonus||0:0,
      largeCapture:cards.length>=(rules.largeCaptureMinimum??3)?rules.largeCaptureBonus||0:0,
      previousCard:previous?.kind==='trail'&&previous.playerIndex!==state.turn&&previous.rank===played.rank&&cards.some(c=>c.id===previous.cardId)?rules.previousCardBonus||0:0
    };
  }
  function applyAction(state, action) {
    const checked = validateAction(state, action);
    if (!checked.ok) return { ok: false, reason: checked.reason };
    if(action.kind==='claim'){
      const sides=scoringSides(state),description=state.players[checked.playerIndex].name+' claimed the game with '+checked.scores[checked.winner]+' points.';
      for(let i=0;i<state.players.length;i++)state.players[i].score=checked.scores[sideFor(state.rules,i)];
      state.phase='gameOver';state.lastActor=checked.playerIndex;state.lastAction=description;state.log.push(description);
      state.result={points:checked.points,scores:checked.scores,winner:checked.winner,finishedRound:state.round,categories:scoreCategories(state.rules),claimed:true,
        ...(state.players.length>2?{sides:sides.map(({id,members,name})=>({id,members,name}))}:{})};
      return {ok:true,description,claimed:true};
    }
    const playerIndex = state.turn;
    const player = state.players[playerIndex];
    const count=state.players.length;
    if(state.rules.seepRules&&action.kind==='bid'){
      state.table=state.hiddenTable||[];
      state.hiddenTable=[];
      state.opening={...state.opening,stage:'play',bid:action.value,hiddenTableCount:0};
      state.lastActor=playerIndex;
      state.lastAction=`${player.name} bid ${action.value}. The floor is revealed.`;
      state.log.push(state.lastAction);
      return {ok:true,description:state.lastAction};
    }
    player.hand = player.hand.filter(c => c.id !== action.cardId);
    const played = checked.card;
    let description, swept=false;
    if (action.kind === 'trail') {
      state.table.push({ id: `t${state.nextId++}`, type: 'loose', card: played });
      description = `${player.name} trailed ${cardName(played)}.`;
    } else if (action.kind === 'capture') {
      state.table = checked.remainingTable;
      const won = [played, ...checked.selected.flatMap(cardsInElement)];
      player.captured.push(...won);
      const bonuses=captureBonusPoints(state,played,checked.selected);
      player.captureBonuses={...player.captureBonuses};
      for(const [key,points] of Object.entries(bonuses))player.captureBonuses[key]=(player.captureBonuses[key]||0)+points;
      state.lastCapture = playerIndex;
      swept = state.table.length === 0;
      const scoredSweep=swept&&sweepEligible(state,played,checked.selected);
      if (scoredSweep) recordSweep(state,playerIndex);
      if(state.rules.seepRules&&scoredSweep)
        player.sweepPoints=(player.sweepPoints||0)+(state.moveNumber===0?25:50);
      description = `${player.name} captured ${won.length - 1} table card${won.length === 2 ? '' : 's'} with ${cardName(played)}${scoredSweep ? ' — sweep!' : '.'}`;
    } else {
      state.table = checked.remainingTable;
      state.table.push({ id: `t${state.nextId++}`, type: 'build', value: checked.build.value, groups: checked.build.groups, owner: checked.build.owner??playerIndex,
        ...(checked.build.owners?{owners:checked.build.owners}:{}),...(checked.build.signedValue<0?{signedValue:checked.build.signedValue}:{}) });
      const op = { create: 'built', lower: 'lowered a build to', raise: 'raised a build to', extend: 'extended a build of', merge: 'merged builds of' }[checked.build.operation];
      description = `${player.name} ${op} ${checked.build.signedValue??checked.build.value} (${checked.build.kind}).`;
    }
    state.previousPlay={playerIndex,cardId:played.id,rank:played.rank,kind:action.kind};
    state.moveNumber++;
    state.lastAction = description;
    state.log.push(description);
    if (state.log.length > 35) state.log.shift();
    state.lastActor=playerIndex;
    state.turn = seatAfter(state.rules,playerIndex);
    if(state.rules.seepRules&&state.opening?.stage==='play')completeSeepDeal(state);
    const repeat=state.rules.extraAfterSweep&&!swept&&state.extraTurnFor===playerIndex;
    if(repeat)state.extraTurnFor=null;
    else if(state.extraTurnFor===playerIndex)state.extraTurnFor=null;
    // Draw Cassino: the player who just played immediately replenishes their hand.
    // Ordinary Cassino waits until both four-card hands have been played.
    if ((state.rules.drawMode || state.rules.dealMode==='draw') && state.stock.length && player.hand.length < (state.rules.handSize||4)) {
      player.hand.push(state.stock.pop());
      state.lastAction += ' Replacement card drawn.';
    }

    if (state.players.every(p=>!p.hand.length)) {
      if (state.stock.length) {
        drawCards(state);
        state.lastAction += ' New cards dealt.';
      } else {
        finishHand(state);
      }
    }
    if(state.phase==='playing'){
      if(repeat&&player.hand.length)state.turn=playerIndex;
      for(let i=0;i<count&&!state.players[state.turn].hand.length;i++)
        state.turn=seatAfter(state.rules,state.turn);
      if(state.rules.extraAfterSweep&&swept)state.extraTurnFor=state.turn;
      if(state.extraTurnFor!=null&&!state.players[state.extraTurnFor].hand.length)state.extraTurnFor=null;
    }
    return { ok: true, description };
  }
  function scoreSpec(rules){
    const base={cards:3,suit:'S',suitPoints:1,suitMinimum:0,perSpade:!!rules.spadeScoring,big:'D10',bigPoints:2,little:'S2',littlePoints:1,ace:1,face:0,jack:0,tens:0,extra:null,prime:0,primeMode:'sum',last:0,overSpades:0,primeFaces:null,carryCards:false};
    const schemes={
      wippen:{cards:2,suitPoints:2,perSpade:false},
      northeast:{cards:1,bigPoints:3,littlePoints:2,perSpade:false},
      swedish:{cards:1,suitPoints:2,perSpade:false,last:1},
      overspader:{cards:1,suitPoints:0,perSpade:false,last:1,overSpades:6},
      hurrikan:{cards:1,suit:'H',suitPoints:1,perSpade:false,big:'H7',bigPoints:1,littlePoints:0,ace:0,prime:1,primeFaces:{11:8,12:9,13:10}},
      diloti:{cards:4,suitPoints:0,perSpade:false,little:'C2'},
      kontsina:{cards:2,suit:'C',suitPoints:1,perSpade:false,bigPoints:1,little:'C2',ace:0},
      tablic:{suitPoints:0,perSpade:false,little:'C2',face:1,tens:1},
      scopa:{cards:1,suit:'D',suitPoints:1,perSpade:false,big:'D7',bigPoints:1,littlePoints:0,ace:0,prime:1},
      cicera:{cards:2,suit:'S',suitPoints:1,perSpade:false,bigPoints:1,ace:0,extra:{H11:1}},
      escoba:{cards:1,suit:'D',suitPoints:1,perSpade:false,big:'D7',bigPoints:1,littlePoints:0,ace:0,prime:1,primeMode:'lexicographic'},
      basra:{cards:30,carryCards:true,suitPoints:0,perSpade:false,big:'D10',bigPoints:3,little:'C2',littlePoints:2,ace:1,jack:1},
      pasur:{cards:0,suit:'C',suitPoints:7,suitMinimum:7,pasurClubs:true,perSpade:false,big:'D10',bigPoints:3,little:'C2',littlePoints:2,ace:1,jack:1}
    };
    return {...base,...(schemes[rules.scoreProfile]||{})};
  }
  const symbol=s=>({S:'♠',H:'♥',C:'♣',D:'♦'})[s]||s;
  const bonusLabel=id=>id.slice(1)+symbol(id[0]);
  function scoreCategories(rules){
    if(rules.seepRules)return [['cardPoints','Card points'],['sweeps','Sweep points'],['total','This hand (total)']];
    const s=scoreSpec(rules),rows=[];
    if(s.cards)rows.push(['cards','Most cards ('+s.cards+(s.carryCards?', ties carry':'')+')']);
    if(rules.customizeCardPoints)rows.push(['cardPoints','Card points']);
    if(s.perSpade&&!rules.customizeCardPoints)rows.push(['spades','Spades (1 each; J♠ bonus)']);
    else if(s.overSpades)rows.push(['spades','Spades beyond '+s.overSpades+' (1 each)']);
    else if(s.suitPoints&&!s.perSpade)rows.push(['spades',(s.suitMinimum?s.suitMinimum+' or more ':'Most ')+({S:'spades',C:'clubs',D:'diamonds',H:'hearts'})[s.suit]+' ('+s.suitPoints+')']);
    if(!rules.customizeCardPoints){
      if(s.bigPoints)rows.push(['big',bonusLabel(s.big)+' ('+s.bigPoints+')']);
      if(s.littlePoints)rows.push(['little',bonusLabel(s.little)+' ('+s.littlePoints+')']);
      if(s.ace)rows.push(['aces','Aces ('+s.ace+' each)']);
      if(s.face)rows.push(['faces','Face cards ('+s.face+' each)']);
      if(s.jack)rows.push(['jacks','Jacks ('+s.jack+' each)']);
      if(s.tens)rows.push(['tens','Other tens ('+s.tens+' each)']);
      if(s.extra)rows.push(['extra',Object.entries(s.extra).map(([id,n])=>cardName({id,suit:id[0],rank:Number(id.slice(1))})+' ('+n+')').join(', ')]);
    }
    if(s.prime)rows.push(['prime',(s.primeMode==='lexicographic'?'Setenta':'Primiera')+' ('+s.prime+')']);
    if(s.last)rows.push(['last','Last capture ('+s.last+')']);
    if(rules.sequenceScoring&&rules.sequenceScoring!=='none')rows.push(['sequenceLow','Low '+symbol(rules.sequenceSuit)+' sequence']);
    if(rules.sequenceScoring==='both')rows.push(['sequenceHigh','High '+symbol(rules.sequenceSuit)+' sequence']);
    for(const [key,setting,label] of [['sameSuit','sameSuitBonus','Same-suit captures'],['largeCapture','largeCaptureBonus','Large captures'],['previousCard','previousCardBonus','Previous-card captures']])if(rules[setting])rows.push([key,label+' ('+rules[setting]+' each)']);
    rows.push(['sweeps','Sweeps ('+(rules.sweepPoints||0)+(rules.sweepCancel?', net':'')+')'],['total','This hand (total)']);
    return rows;
  }
  function scoreHelp(rules){
    if(rules.seepRules)return [['Spades','Their face value: A=1, J=11, Q=12, K=13.'],
      ['Other aces','1 point each.'],['10♦','6 points.'],['Sweep','50 points; 25 on the opening play; none on the final play.'],
      ['Baazi','Win with a cumulative lead of 100, or when the other team scores fewer than 9 in a deal.']];
    const s=scoreSpec(rules),suitNames={S:'spades',H:'hearts',C:'clubs',D:'diamonds'};
    const points=n=>n+' point'+(n===1?'':'s');
    const lines=[];
    if(s.cards)lines.push(['Most cards',points(s.cards)+(s.carryCards?'; tied points carry to the next hand.':'')]);
    if(rules.customizeCardPoints){
      const scoring=makeDeck(rules).map(c=>[cardName(c),cardPoints(c,rules)]).filter(([,n])=>n);
      lines.push(['Card points',scoring.length?scoring.map(([name,n])=>name+': '+points(n)).join('; ')+'.':'No individual card points.']);
    }
    if(s.perSpade&&!rules.customizeCardPoints){lines.push(['Each spade','1 point'],['Jack of spades (J♠)','1 extra point']);}
    else if(s.overSpades)lines.push(['Spades beyond '+s.overSpades,'1 point per additional spade.']);
    else if(s.suitPoints&&!s.perSpade)lines.push([(s.suitMinimum?'At least '+s.suitMinimum+' ':'Most ')+suitNames[s.suit],points(s.suitPoints)]);
    if(!rules.customizeCardPoints){
      if(s.bigPoints)lines.push([bonusLabel(s.big),points(s.bigPoints)]);
      if(s.littlePoints)lines.push([bonusLabel(s.little),points(s.littlePoints)]);
      if(s.ace)lines.push(['Each ace',points(s.ace)]);
      if(s.face)lines.push(['Each face card',points(s.face)]);
      if(s.jack)lines.push(['Each jack',points(s.jack)]);
      if(s.tens)lines.push(['Each other ten',points(s.tens)]);
      for(const [id,n] of Object.entries(s.extra||{}))lines.push([cardName({id,suit:id[0],rank:Number(id.slice(1))}),points(n)]);
    }
    if(s.prime)lines.push(s.primeMode==='lexicographic'?['Setenta',points(s.prime)+' for the best card in each suit, comparing sevens first, then sixes, aces, fives, fours, threes, twos and courts. All four suits are required; ties score nothing.']:['Primiera',points(s.prime)+' for the best four-suit combination (7=21, 6=18, A=16, 5=15, 4=14, 3=13, 2=12, '+(s.primeFaces?'J=8, Q=9, K=10':'faces=10')+').']);
    if(s.last)lines.push(['Last capture',points(s.last)]);
    if(s.pasurClubs)lines.push(['Three-player club award','With three scoring sides, most clubs scores 7; if two sides tie, the third side scores 7 even when it has fewer clubs.']);
    if(rules.sequenceScoring&&rules.sequenceScoring!=='none')lines.push(['Low '+suitNames[rules.sequenceSuit]+' sequence','Collect at least three consecutive cards from the lowest rank in this suit: 1 point per card'+(rules.sequenceMax?' (maximum '+rules.sequenceMax+' cards)':'')+'.']);
    if(rules.sequenceScoring==='both')lines.push(['High '+suitNames[rules.sequenceSuit]+' sequence','Collect at least three consecutive cards from the highest rank: 5 points for three, plus 1 per additional card'+(rules.sequenceMax?' (maximum '+rules.sequenceMax+' cards)':'')+'.']);
    if(rules.completeSuitWin)lines.push(['Complete '+suitNames[rules.sequenceSuit]+' suit','Collect every card of this suit in the chosen deck to win the game at the end of the hand, regardless of the cumulative scores.']);
    if(rules.sameSuitBonus)lines.push(['Same-suit capture',points(rules.sameSuitBonus)+' when the played card and every captured table card have the same suit.']);
    if(rules.largeCaptureBonus)lines.push(['Large capture',points(rules.largeCaptureBonus)+' for taking at least '+rules.largeCaptureMinimum+' table cards (excluding the played card).']);
    if(rules.previousCardBonus)lines.push(['Previous-card capture',points(rules.previousCardBonus)+' for capturing the previous player’s just-trailed card with a card of the same rank.']);
    return lines;
  }
  function primeValue(pile,spec={}){
    if(spec.primeMode==='lexicographic'){
      const order={7:7,6:6,1:5,5:4,4:3,3:2,2:1};
      const best=SUITS.map(suit=>pile.filter(c=>c.suit===suit).reduce((n,c)=>Math.max(n,order[c.rank]??0),-1));
      // At most four cards contribute: base five gives a strict
      // lexicographic comparison, not the usual Primiera sum.
      return best.every(n=>n>=0)?best.reduce((sum,n)=>sum+5**n,0):0;
    }
    const value={1:16,2:12,3:13,4:14,5:15,6:18,7:21,11:10,12:10,13:10,...spec.primeFaces};
    const best=SUITS.map(s=>Math.max(0,...pile.filter(c=>c.suit===s).map(c=>value[c.rank]||10)));
    return best.every(Boolean)?best.reduce((a,b)=>a+b,0):0;
  }
  function specialPoints(card,s){
    return (card.id===s.big?s.bigPoints:0)+(card.id===s.little?s.littlePoints:0)+(card.rank===1?s.ace:card.rank>=11&&card.rank<=13?s.face:card.rank===10&&card.id!==s.big?s.tens:0)+(card.rank===11?s.jack||0:0)+(s.extra?.[card.id]||0)+(s.perSpade&&card.suit==='S'?(card.rank===11?2:1):0);
  }
  function scoreSequences(pile,rules){
    if((!rules.sequenceScoring||rules.sequenceScoring==='none')&&!rules.completeSuitWin)return {low:0,high:0,total:0,completeSuit:false};
    // The selected pack supplies the order: A–7,J,Q,K for the Italian
    // pack, A–K for Cicera. Capture-value overrides do not change it.
    const order=makeDeck(rules).filter(c=>c.suit===rules.sequenceSuit).sort((a,b)=>a.rank-b.rank);
    const held=new Set(pile.map(c=>c.id)),cap=Math.min(order.length,rules.sequenceMax??order.length);
    const run=cards=>{let length=0;for(const card of cards){if(!held.has(card.id)||length===cap)break;length++;}return length;};
    const lowLength=run(order),highLength=run(order.slice().reverse());
    const low=rules.sequenceScoring&&rules.sequenceScoring!=='none'&&lowLength>=3?lowLength:0;
    const high=rules.sequenceScoring==='both'&&highLength>=3?highLength+2:0;
    return {low,high,total:low+high,completeSuit:order.length>0&&order.every(c=>held.has(c.id))};
  }
  function pasurClubWinner(counts){
    if(counts.length===3){
      for(let i=0;i<3;i++){
        const others=counts.filter((_,j)=>j!==i);
        if(others[0]===others[1]&&counts[i]!==others[0])return i;
      }
      if(new Set(counts).size!==3)return null;
      return counts.indexOf(Math.max(...counts));
    }
    const winners=counts.flatMap((count,i)=>count>=7?[i]:[]);
    return winners.length===1?winners[0]:null;
  }
  function scoreHand(state){
    if(state.rules.seepRules)return scoringSides(state).map(side=>{
      const cardPoints=side.captured.reduce((sum,card)=>sum+seepCardPoints(card),0);
      const sweeps=side.members.reduce((sum,seat)=>sum+(state.players[seat].sweepPoints||0),0);
      return {cardPoints,sweeps,total:cardPoints+sweeps,cardCount:side.captured.length,sweepCount:side.sweeps};
    });
    const s=scoreSpec(state.rules),sides=scoringSides(state),piles=sides.map(p=>p.captured);
    const counts=piles.map(p=>p.length),spades=piles.map(p=>p.filter(c=>c.suit==='S').length);
    const suitCounts=piles.map(p=>p.filter(c=>c.suit===s.suit).length),primes=piles.map(p=>primeValue(p,s));
    const leads=(values,i)=>values.every((v,j)=>j===i||values[i]>v);
    return sides.map((side,i)=>{
      const p=piles[i];
      const custom=state.rules.customizeCardPoints;
      const cards=leads(counts,i)?s.cards+(s.carryCards?state.scoreCarry?.cards||0:0):0;
      const suitWinner=s.pasurClubs?pasurClubWinner(suitCounts)===i:
        s.suitMinimum?suitCounts[i]>=s.suitMinimum:leads(suitCounts,i);
      const spadesPoints=s.perSpade?(custom?0:spades[i]+(p.some(c=>c.id==='S11')?1:0)):s.overSpades?Math.max(0,spades[i]-s.overSpades):suitWinner?s.suitPoints:0;
      const big=!custom&&p.some(c=>c.id===s.big)?s.bigPoints:0,little=!custom&&p.some(c=>c.id===s.little)?s.littlePoints:0;
      const aces=custom?0:p.filter(c=>c.rank===1).length*s.ace,faces=custom?0:p.filter(c=>c.rank>=11&&c.rank<=13).length*s.face;
      const tens=custom?0:p.filter(c=>c.rank===10&&c.id!==s.big).length*s.tens,jacks=custom?0:p.filter(c=>c.rank===11).length*s.jack;
      const extra=custom?0:p.reduce((sum,c)=>sum+(s.extra?.[c.id]||0),0),individual=custom?p.reduce((sum,c)=>sum+cardPoints(c,state.rules),0):0;
      const prime=leads(primes,i)?s.prime:0,last=state.lastCapture!==null&&sideFor(state.rules,state.lastCapture)===i?s.last:0;
      const net=state.rules.sweepCancel?Math.max(0,side.sweeps-sides.reduce((n,p,j)=>n+(j===i?0:p.sweeps),0)):side.sweeps;
      const sweeps=net*state.rules.sweepPoints;
      const sequence=scoreSequences(p,state.rules),bonuses=side.captureBonuses;
      return {cards,spades:spadesPoints,big,little,aces,sweeps,total:cards+spadesPoints+big+little+aces+sweeps+faces+tens+jacks+extra+individual+prime+last+sequence.total+bonuses.sameSuit+bonuses.largeCapture+bonuses.previousCard,
        cardCount:counts[i],spadeCount:spades[i],sweepCount:side.sweeps,
        ...(custom?{cardPoints:individual}:{}),...(s.face?{faces}:{}),...(s.tens?{tens}:{}),...(s.jack?{jacks}:{}),...(s.extra?{extra}:{}),...(s.prime?{prime}:{}),...(s.last?{last}:{}),
        ...(state.rules.sequenceScoring&&state.rules.sequenceScoring!=='none'?{sequenceLow:sequence.low}:{}),...(state.rules.sequenceScoring==='both'?{sequenceHigh:sequence.high}:{}),
        ...(state.rules.completeSuitWin?{completeSuit:sequence.completeSuit}:{}),
        ...(state.rules.sameSuitBonus||bonuses.sameSuit?{sameSuit:bonuses.sameSuit}:{}),...(state.rules.largeCaptureBonus||bonuses.largeCapture?{largeCapture:bonuses.largeCapture}:{}),...(state.rules.previousCardBonus||bonuses.previousCard?{previousCard:bonuses.previousCard}:{})};
    });
  }
  function finishHand(state){
    const recipient=state.rules.residueOwner==='dealer'?state.dealer:state.lastCapture;
    if(state.table.length&&recipient!==null){
      state.players[recipient].captured.push(...state.table.flatMap(cardsInElement));
      state.lastAction+=' Remaining table cards awarded to '+state.players[recipient].name+'.';
    }else if(state.table.length){
      state.unclaimed=state.table.flatMap(cardsInElement);
      state.lastAction+=' No player captured; table residue is unclaimed.';
    }
    state.table=[];
    if(state.rules.seepRules){
      const totals=scoreHand(state),sides=scoringSides(state);
      const previousLead=state.seepLead??((state.players[0].score||0)-(state.players[1].score||0));
      const dealDifference=totals[0].total-totals[1].total,lead=previousLead+dealDifference;
      const minimumLoser=totals.findIndex(p=>p.total<9);
      const winner=minimumLoser>=0?1-minimumLoser:Math.abs(lead)>=100?(lead>0?0:1):null;
      const scores=[Math.max(0,lead),Math.max(0,-lead)];
      state.seepLead=lead;
      for(let seat=0;seat<4;seat++)state.players[seat].score=scores[sideFor(state.rules,seat)];
      const dealerWinning=lead!==0&&sideFor(state.rules,state.dealer)===(lead>0?0:1);
      let nextDealer=dealerWinning?seepNextSeat(state.dealer):state.dealer;
      if(winner!==null)nextDealer=(nextDealer+2)%4;
      state.phase=winner===null?'roundOver':'gameOver';
      state.result={points:totals,scores,winner,finishedRound:state.round,categories:scoreCategories(state.rules),
        sides:sides.map(({id,members,name})=>({id,members,name})),
        seep:{previousLead,dealDifference,lead,baaziWinner:winner,reason:winner===null?null:minimumLoser>=0?'minimum':'lead',nextDealer}};
      return;
    }
    const totals=scoreHand(state),sides=scoringSides(state),spec=scoreSpec(state.rules);
    if(spec.carryCards)state.scoreCarry={...state.scoreCarry,cards:totals.some(p=>p.cards)?0:(state.scoreCarry?.cards||0)+spec.cards};
    const scores=sides.map((side,i)=>side.score+totals[i].total),fixed=Number(state.rules.matchDeals)||0;
    for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(state.rules,i)];
    const complete=state.rules.completeSuitWin?totals.findIndex(p=>p.completeSuit):-1;
    const reached=complete>=0||(fixed?state.round>=fixed:scores.some(s=>s>=state.rules.winningScore));
    const best=Math.max(...scores),leaders=scores.flatMap((v,i)=>v===best?[i]:[]);
    const winner=complete>=0?complete:reached&&leaders.length===1?leaders[0]:null;
    state.phase=reached&&(fixed||winner!==null)?'gameOver':'roundOver';
    state.result={points:totals,scores,winner,finishedRound:state.round,categories:scoreCategories(state.rules),
      ...(complete>=0?{winReason:'completeSuit',winningSuit:state.rules.sequenceSuit}:{}),
      ...(state.players.length>2?{sides:sides.map(({id,members,name})=>({id,members,name}))}:{})};
  }
  function nextHand(state, random = Math.random) {
    if (state.phase !== 'roundOver') return null;
    const next=makeState(state.rules,state.rules.seepRules?state.result.seep.nextDealer:seatAfter(state.rules,state.dealer),
      state.players.map(p => p.score), state.round + 1, random);
    next.scoreCarry={...state.scoreCarry,cards:state.scoreCarry?.cards||0};
    return next;
  }
  // All table-card subsets whose sum is value. Pruned by positive card values.
  function valueGroups(state, target, max = 160) {
    const matching = state.table.filter(e => e.type === 'build' && e.value === target).map(e => [e.id]);
    const loose = state.table.filter(e => e.type === 'loose' && cardValues(e.card,state.rules).length || state.rules.additiveBuilds&&e.type==='build'&&e.groups.length===1&&e.value<target)
      .map(e => ({id:e.id, vals:e.type==='build'?[e.value]:cardValues(e.card,state.rules)}));
    const seen = new Set(matching.map(group=>group.join(',')));
    const go = (start,total,chosen) => {
      if (matching.length >= max) return;
      if (total === target) {
        const key = chosen.join(',');
        if (!seen.has(key)) {seen.add(key); matching.push([...chosen]);}
        return;
      }
      for (let i = start; i < loose.length; i++) {
        for (const v of loose[i].vals) {
          if (total + v > target) continue;
          go(i+1,total+v,[...chosen,loose[i].id]);
          if (matching.length >= max) return;
        }
      }
    };
    go(0,0,[]);
    return matching;
  }
  function captureChoices(state, card, limit = 110) {
    if((state.rules.captureRule||'match')!=='match'||(state.rules.cardPowers||'none')!=='none'){
      const moves=[],seen=new Set();
      const add=move=>{
        const key=move.targetIds.slice().sort().join(',');
        if(seen.has(key)||!validateAction(state,move).ok)return;
        seen.add(key);moves.push(move);
      };
      // Preserve a legal clear even when the bounded AI list fills up with
      // smaller alternatives first. The exhaustive generator has no cap.
      if(state.table.length)add({kind:'capture',cardId:card.id,targetIds:state.table.map(e=>e.id)});
      for(const move of rawCaptureMoves(state,card)){
        if(moves.length>=limit)break;
        add(move);
      }
      return moves;
    }
    const values = cardValues(card, state.rules);
    if (!values.length) {
      return state.table.filter(e => e.type === 'loose' && rankMatch(e.card,card,state.rules)).map(e => ({ kind: 'capture', cardId: card.id, targetIds: [e.id] }));
    }
    const moves = [];
    const visited = new Set();
    const add = picked => {
      const ids = [...picked].sort();
      const key = ids.join(',');
      if (!visited.has(key) && moves.length < limit) {
        visited.add(key);
        moves.push({ kind: 'capture', cardId: card.id, targetIds: ids });
      }
    };
    // Keep alternate numerical values separate: mixed-value groups are illegal.
    const groupSets = values.map(v => valueGroups(state, v));
    for (const groups of groupSets) {
      const builds = groups.filter(g => g.length === 1 && state.table.some(e => e.id === g[0] && e.type === 'build'));
      if (builds.length) add(builds.flat());
      if (groups.length) add(groups[0]);
    }
    for (const groups of groupSets) {
      const combine = (start, picked) => {
        if (moves.length >= limit) return;
        if (picked.length) add(picked);
        for (let i = start; i < groups.length; i++) {
          if (groups[i].some(id => picked.includes(id))) continue;
          combine(i + 1, picked.concat(groups[i]));
          if (moves.length >= limit) break;
        }
      };
      combine(0, []);
    }
    return moves;
  }
  function buildChoices(state, card, max = 55) {
    if (!state.rules.builds || cardValue(card, state.rules) === null) return [];
    const relevant = state.table.filter(e => e.type === 'loose' && cardValue(e.card, state.rules) !== null);
    const builds = state.table.filter(e => e.type === 'build');
    const targetSets = [];
    const collect = (start, picked, bound) => {
      if (picked.length) targetSets.push([...picked]);
      if (picked.length >= bound || targetSets.length >= 120) return;
      for (let i = start; i < relevant.length; i++) collect(i + 1, [...picked, relevant[i].id], bound);
    };
    collect(0, [], 3);
    if(state.rules.singleCardBuild)targetSets.push([]);
    for (const b of builds) {
      targetSets.push([b.id]);
      for (const l of relevant) targetSets.push([b.id, l.id]);
      if(b.groups.length===1&&state.rules.multipleBuilds)for(const other of builds){
        if(other===b||!canModifyValue(b.value,card,other.value,state.rules))continue;
        targetSets.push([other.id,b.id]);
        for(const l of relevant)targetSets.push([other.id,b.id,l.id]);
      }
    }
    const moves = [];
    const keys = new Set();
    for (const ids of targetSets) {
      for (const option of legalBuildOptions(state, card.id, ids)) {
        const key = [option.value, option.mode, ...option.targetIds].join('/');
        if (!keys.has(key)) { keys.add(key); moves.push(option); }
        if (moves.length >= max) return moves;
      }
    }
    return moves;
  }
  // Temporary CPU testing restrictions filter candidates, not the game
  // rules. In particular, multi-build means the resulting groups, not
  // merely an action's mode string (extend/merge can create multi-builds).
  function cpuPlaytestAllowed(state,move,limits={}){
    if(!move)return false;
    if(move.kind==='capture'&&limits.noCapture)return false;
    if(move.kind==='build'){
      if(limits.noBuild)return false;
      if(limits.noMultiBuild){
        const check=validateAction(state,move);
        return !!check.ok&&check.build.groups.length===1;
      }
    }
    return true;
  }
  function allComputerMoves(state, limit = 500, limits = {}) {
    if(state.rules.seepRules&&state.opening?.stage==='bid')return legalSeepBids(state);
    const moves = [];
    if(claimStatus(state).ok)moves.push({kind:'claim',playerIndex:state.turn});
    for (const card of state.players[state.turn].hand) {
      const trail = { kind: 'trail', cardId: card.id, targetIds: [] };
      if (validateAction(state, trail).ok) moves.push(trail);
      if(!limits.noCapture)for (const move of captureChoices(state, card)) if (validateAction(state, move).ok) moves.push(move);
      if(!limits.noBuild)for (const move of buildChoices(state, card))if(cpuPlaytestAllowed(state,move,limits))moves.push(move);
      if (moves.length >= limit) break;
    }
    return moves;
  }
  function choosePlaytestMove(state,limits={},random=Math.random){
    const options=allComputerMoves(state,500,limits);
    if(!options.length){
      const fallback=legalActions(state,()=>false,false,limits).next();
      if(!fallback.done)return fallback.value;
      throw new Error('CPU playtest restrictions leave no legal move. Change the temporary restrictions in Settings to continue.');
    }
    let best=options[0],bestScore=-Infinity;
    for(const move of options){
      const score=moveScore(state,move)+random()*.6;
      if(score>bestScore){best=move;bestScore=score;}
    }
    return best;
  }
  function quickPlaytestMove(state,limits={}){
    if(state.rules.seepRules&&state.opening?.stage==='bid')return quickLegalMove(state);
    if(claimStatus(state).ok)return {kind:'claim',playerIndex:state.turn};
    let best=null,bestScore=-Infinity;
    for(const card of state.players[state.turn].hand){
      const offer=move=>{
        if(!cpuPlaytestAllowed(state,move,limits)||!validateAction(state,move).ok)return;
        const score=moveScore(state,move);
        if(score>bestScore){best=move;bestScore=score;}
      };
      offer({kind:'trail',cardId:card.id,targetIds:[]});
      if(!limits.noCapture)for(const item of state.table)offer({kind:'capture',cardId:card.id,targetIds:[item.id]});
    }
    return best||choosePlaytestMove(state,limits);
  }
  function moveScore(state, move) {
    if(move.kind==='bid')return state.players[state.turn].hand.filter(c=>c.rank===move.value).length*2+move.value*.08;
    if(move.kind==='claim')return 100000;
    const card = state.players[state.turn].hand.find(c => c.id === move.cardId);
    if(state.rules.seepRules){
      if(move.kind==='capture'){
        const selection=state.table.filter(e=>move.targetIds.includes(e.id));
        const value=[card,...selection.flatMap(cardsInElement)].reduce((sum,c)=>sum+seepCardPoints(c),0);
        const final=!state.stock.length&&state.players.every((p,i)=>p.hand.length===(i===state.turn?1:0));
        return value+(selection.length===state.table.length&&!final?(state.moveNumber===0?25:50):0)+selection.length*.1;
      }
      if(move.kind==='build'){
        const check=validateAction(state,move),cards=state.table.filter(e=>move.targetIds.includes(e.id)).flatMap(cardsInElement);
        return 1+cards.reduce((sum,c)=>sum+seepCardPoints(c),0)*.18+(check.ok&&check.build.groups.length>1?1:0);
      }
      return -.1-seepCardPoints(card)*.7-card.rank*.03;
    }
    if (move.kind === 'capture') {
      const selection = state.table.filter(e => move.targetIds.includes(e.id));
      const cards = [card, ...selection.flatMap(cardsInElement)];
      const swept = selection.length === state.table.length;
      const spec=scoreSpec(state.rules);
      const specials=state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino'?cards.reduce((n,c)=>n+2*cardPoints(c,state.rules)+(c.suit===spec.suit&&!spec.perSpade?spec.suitPoints*.55:0)+(spec.prime&&c.rank===7?1.5:0),0):cards.reduce((s, c) => s + (c.id === 'D10' ? 4.1 : 0) + (c.id === 'S2' ? 2.7 : 0) + (c.rank === 1 ? 1.8 : 0) + (c.suit === 'S' ? state.rules.spadeScoring ? 1.2 : 0.55 : 0), 0);
      const bonuses=Object.values(captureBonusPoints(state,card,selection)).reduce((sum,n)=>sum+n,0);
      let sequenceGain=0;
      if(state.rules.sequenceScoring&&state.rules.sequenceScoring!=='none'||state.rules.completeSuitWin){
        const own=scoringSides(state)[sideFor(state.rules,state.turn)].captured;
        const before=scoreSequences(own,state.rules),after=scoreSequences([...own,...cards],state.rules);
        sequenceGain=after.total-before.total+(state.rules.completeSuitWin&&after.completeSuit&&!before.completeSuit?100:0);
      }
      return 3 + (cards.length - 1) * 1.3 + specials + 2*(bonuses+sequenceGain) + (swept ? 3.2 + (sweepEligible(state,card,selection)?state.rules.sweepPoints*2:0) : 0) + selection.filter(e => e.type === 'build').length * 1.1;
    }
    if (move.kind === 'build') {
      const chosen = state.table.filter(e => move.targetIds.includes(e.id));
      const consumed = chosen.flatMap(cardsInElement);
      const risk = 1.2 + Math.max(0,...state.players.filter((p,i)=>!sameSide(state.rules,i,state.turn)).map(p=>p.hand.length-2)) * 0.3;
      const valuable=state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino'?consumed.reduce((sum,c)=>sum+cardPoints(c,state.rules)*.75,0):(consumed.some(c=>c.id==='D10')?1.5:0);
      return 1.5 + consumed.length * 0.6 + valuable - risk;
    }
    const v = cardValue(card, state.rules) || 11;
    if(state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino')return -.1-2*cardPoints(card,state.rules)-(v>=8?.35:0);
    return -0.1 - (card.id === 'D10' ? 4 : 0) - (card.id === 'S2' ? 2 : 0) - (card.rank === 1 ? 1.1 : 0) - (v >= 8 ? 0.35 : 0);
  }
  function chooseComputerMove(state, random = Math.random) {
    if(claimStatus(state).ok)return {kind:'claim',playerIndex:state.turn};
    if(state.rules.difficulty==='hard'||state.rules.difficulty==='expert')
      return analyzeComputerMove(publicPosition(state),{random}).move;
    const options = allComputerMoves(state);
    if (!options.length) {const fallback=legalActions(state).next();if(!fallback.done)return fallback.value;throw new Error('No legal moves for computer.');}
    if (state.rules.difficulty === 'casual') {
      // Casual computer mostly captures, but not necessarily the best combination.
      const captures = options.filter(m => m.kind === 'capture');
      if (captures.length && random() < 0.78) return captures[Math.floor(random() * captures.length)];
      return options[Math.floor(random() * options.length)];
    }
    // Stable maximum: identical scoring, random calls and tie order as
    // the former sort, without allocating and sorting a second move list.
    let best=options[0],bestScore=-Infinity;
    for(const move of options){
      const score=moveScore(state,move)+random()*.6;
      if(score>bestScore){best=move;bestScore=score;}
    }
    return best;
  }
  // Yield candidate subsets whose possible numerical sum is a multiple of
  // the target. The suffix residue masks prune impossible branches, without
  // limiting the number of cards or the number of legal results.
  function* hintSubsets(entries, target, initialValues, allowEmpty = false, stop=()=>false) {
    const mod=n=>((n%target)+target)%target;
    const suffix=Array(entries.length+1);
    suffix[entries.length]=new Set([0]);
    for(let i=entries.length-1;i>=0;i--){
      const after=suffix[i+1];
      suffix[i]=new Set(after);
      for(const value of entries[i].values) for(const residue of after)
        suffix[i].add(mod(value+residue));
    }
    function* walk(start, residues, ids){
      if(stop())return;
      if((ids.length||allowEmpty)&&residues.has(0)) yield ids;
      for(let i=start;i<entries.length&&!stop();i++){
        const next=new Set();
        for(const residue of residues) for(const value of entries[i].values)
          next.add(mod(residue+value));
        if(![...next].some(r=>suffix[i+1].has((target-r)%target)))continue;
        yield* walk(i+1,next,[...ids,entries[i].id]);
      }
    }
    yield* walk(0,new Set(initialValues.map(mod)),[]);
  }

  // Exhaustive legal action generation shares the same validator as manual
  // play. Optional interruption bounds search in pathological positions.
  // Hints collapse identical visible selections, AI keeps distinct actions.
  function* legalActions(state,stop=()=>false,visibleOnly=false,limits={}) {
    if(!state||state.phase!=='playing')return;
    if(state.rules.seepRules&&state.opening?.stage==='bid'){yield* legalSeepBids(state);return;}
    if(!visibleOnly&&claimStatus(state).ok)yield {kind:'claim',playerIndex:state.turn};
    const hand=state.players[state.turn].hand;
    const rules=state.rules;
    const loose=state.table.filter(x=>x.type==='loose');
    const builds=state.table.filter(x=>x.type==='build');
    const seen=new Set();
    const key=(cardId,ids)=>JSON.stringify([cardId,[...ids].sort()]);
    function unique(move){
      if(!cpuPlaytestAllowed(state,move,limits))return false;
      const selection=key(move.cardId,move.targetIds||[]);
      const k=visibleOnly?selection:JSON.stringify([selection,move.kind,move.value,move.mode]);
      if(seen.has(k))return false;
      seen.add(k);return true;
    }
    const numericEntries=target=>loose.map(x=>({id:x.id,
      values:cardValues(x.card,rules).filter(v=>v<=target)})).filter(x=>x.values.length);
    if(!limits.noCapture)for(const card of hand){
      if(stop())return;
      for(const move of rawCaptureMoves(state,card,stop))if(validateAction(state,move).ok&&unique(move))yield move;
    }
    if(rules.builds&&!limits.noBuild)for(const card of hand){
      if(stop())return;
      const played=cardValues(card,rules);
      if(!played.length)continue;
      const targets=rules.seepRules?[9,10,11,12,13]:rules.buildAnything
        ? buildTargets(rules)
        : [...new Set(hand.filter(c=>c.id!==card.id).flatMap(c=>cardValues(c,rules)))];
      function* options(ids,target){
        if(stop()||(visibleOnly&&seen.has(key(card.id,ids))))return;
        for(const move of legalBuildOptions(state,card.id,ids)){
          if(move.value===target&&unique(move))yield move;
        }
      }
      for(const target of targets){
        if(stop())return;
        const entries=rules.colorArithmetic?loose.map(x=>({id:x.id,values:constructionValues(x.card,rules)})).filter(x=>x.values.length):numericEntries(target);
        const values=rules.colorArithmetic?constructionValues(card,rules):played.filter(v=>v<=target);
        if(rules.singleCardBuild)yield* options([],target);
        if(rules.subtractiveBuilds)for(const item of loose)yield* options([item.id],target);
        if(!values.length&&!rules.subtractiveBuilds)continue;
        for(const ids of hintSubsets(entries,target,values,false,stop))yield* options(ids,target);
        for(const build of builds){
          if(stop())return;
          const extend=rules.multipleBuilds&&build.value===target;
          const raise=build.groups.length===1&&canModifyValue(build.value,card,target,rules);
          if(!extend&&!raise)continue;
          const initial=extend?values:[target];
          // When raising, matching existing builds can be included as
          // intact groups. They never contribute to the increase in value.
          const matching=raise&&rules.multipleBuilds?builds.filter(b=>b!==build&&b.value===target)
            .map(b=>({id:b.id,values:[target]})):[];
          // Extension and modification may both be legal at the same
          // magnitude. Enumerate each residue pattern independently.
          if(extend)for(const extra of hintSubsets(entries,target,initial.map(v=>v+build.value),true,stop))
            yield* options([build.id,...extra],target);
          if(raise)for(const extra of hintSubsets(entries,target,[target],true,stop))
            yield* options([build.id,...extra],target);
          if(matching.length){
            for(const extra of hintSubsets([...matching,...entries],target,[0],false,stop)){
              if(!matching.some(b=>extra.includes(b.id)))continue;
              yield* options([...extra.filter(id=>matching.some(b=>b.id===id)),build.id,...extra.filter(id=>!matching.some(b=>b.id===id))],target);
            }
          }
        }
      }
    }
    for(const card of hand){
      if(stop())return;
      const move={kind:'trail',cardId:card.id,targetIds:[]};
      if(validateAction(state,move).ok&&unique(move))yield move;
    }
  }
  function* hintSelections(state){yield* legalActions(state,()=>false,true);}

  // Strong opponents receive a detached, public-information-only view.
  // The other hand and stock are represented by counts, never actual IDs.
  function publicPosition(state){
    const root=state.turn;
    const players=state.players.map((p,i)=>({
      name:p.name,score:p.score,sweeps:p.sweeps,captured:p.captured,captureBonuses:p.captureBonuses,...(state.rules.seepRules?{sweepPoints:p.sweepPoints||0}:{}),
      handCount:p.hand.length,...(i===root?{hand:p.hand}:{})
    }));
    return JSON.parse(JSON.stringify({rules:state.rules,players,table:state.table,
      stockCount:state.stock.length,turn:root,lastCapture:state.lastCapture,extraTurnFor:state.extraTurnFor,lastActor:state.lastActor,previousPlay:state.previousPlay,scoreCarry:state.scoreCarry,
      nextId:state.nextId,moveNumber:state.moveNumber,dealer:state.dealer,
      round:state.round,phase:state.phase,...(state.rules.seepRules?{opening:state.opening||null,
        hiddenTableCount:(state.hiddenTable||[]).length,seepLead:state.seepLead||0}:{})}));
  }
  // Draw a plausible hidden world from the unseen deck. Public build
  // obligations constrain the opponent's hand; reserve distinct cards.
  // With an exhausted stock the remaining unseen cards determine the hand.
  function samplePublicPosition(view,random=Math.random){
    const root=view.turn,n=view.players.length;
    const known=new Set([
      ...view.players[root].hand,
      ...view.players.flatMap(p=>p.captured),
      ...view.table.flatMap(cardsInElement)
    ].map(c=>c.id));
    const pool=shuffle(makeDeck(view.rules).filter(c=>!known.has(c.id)),random);
    const obligations=view.rules.buildAnything?[]:view.table.filter(b=>b.type==='build')
      .flatMap(b=>buildOwners(b).filter(owner=>owner!==root).map(owner=>({owner,value:b.value,
        choices:pool.map((c,i)=>cardValues(c,view.rules).includes(b.value)?i:-1).filter(i=>i>=0)})))
      .sort((a,b)=>a.choices.length-b.choices.length);
    const hidden=Array.from({length:n},()=>[]),reserved=new Set();
    function reserve(i){
      if(i===obligations.length)return true;
      const ob=obligations[i];
      if(hidden[ob.owner].length>=view.players[ob.owner].handCount)return false;
      for(const index of ob.choices){
        if(reserved.has(index))continue;
        reserved.add(index);hidden[ob.owner].push(pool[index]);
        if(reserve(i+1))return true;
        reserved.delete(index);hidden[ob.owner].pop();
      }
      return false;
    }
    if(!reserve(0))return null;
    const remaining=pool.filter((_,i)=>!reserved.has(i));
    for(let i=0;i<n;i++)if(i!==root){
      const count=view.players[i].handCount;
      hidden[i].push(...remaining.splice(0,count-hidden[i].length));
      if(hidden[i].length!==count)return null;
    }
    const hiddenTableCount=view.hiddenTableCount||0;
    if(remaining.length<view.stockCount+hiddenTableCount)return null;
    const hiddenTable=remaining.splice(0,hiddenTableCount).map((card,i)=>({id:'seep-hidden-'+i,type:'loose',card}));
    const players=view.players.map((p,i)=>({name:p.name,score:p.score||0,sweeps:p.sweeps||0,
      captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0,...p.captureBonuses},
      captured:p.captured.slice(),hand:(i===root?p.hand:hidden[i]).slice(),...(view.rules.seepRules?{sweepPoints:p.sweepPoints||0}:{})}));
    return {rules:view.rules,players,table:view.table.slice(),stock:remaining.slice(0,view.stockCount),
      turn:root,lastCapture:view.lastCapture,extraTurnFor:view.extraTurnFor,lastActor:view.lastActor,previousPlay:view.previousPlay?{...view.previousPlay}:null,scoreCarry:{cards:0,...view.scoreCarry},nextId:view.nextId,moveNumber:view.moveNumber,
      dealer:view.dealer,round:view.round,phase:view.phase,result:null,lastAction:'',log:[],
      ...(view.rules.seepRules?{opening:view.opening?{...view.opening}:null,hiddenTable,seepLead:view.seepLead||0}:{})};
  }
  // Cheap legal safety move: direct captures (including owned builds), then
  // a legal trail. A valid state always permits one or the other. No hidden
  // cards are read, even when the worker is unavailable or times out.
  function quickLegalMove(state){
    if(state.rules.seepRules&&state.opening?.stage==='bid'){
      const bids=legalSeepBids(state);
      return bids.reduce((best,move)=>!best||moveScore(state,move)>moveScore(state,best)?move:best,null);
    }
    if(claimStatus(state).ok)return {kind:'claim',playerIndex:state.turn};
    let best=null,bestScore=-Infinity;
    for(const card of state.players[state.turn].hand){
      const offer=move=>{
        if(!validateAction(state,move).ok)return;
        const score=moveScore(state,move);
        if(score>bestScore){best=move;bestScore=score;}
      };
      offer({kind:'trail',cardId:card.id,targetIds:[]});
      for(const item of state.table)offer({kind:'capture',cardId:card.id,targetIds:[item.id]});
    }
    if(best)return best;
    const fallback=legalActions(state).next();if(!fallback.done)return fallback.value;
    // Corrupt/legacy states can lack a simple move; do not invent an illegal one.
    throw new Error('No simple legal move in the current position.');
  }
  function simulationCopy(state){
    // Cards, groups and rules are immutable during applyAction. Only copy
    // the containers it mutates, not the entire serialized match history.
    return {...state,players:state.players.map(p=>({...p,hand:p.hand.slice(),captured:p.captured.slice(),captureBonuses:{...p.captureBonuses}})),
      stock:state.stock.slice(),table:state.table.slice(),scoreCarry:{...state.scoreCarry},log:[],
      ...(state.rules.seepRules?{opening:state.opening?{...state.opening}:null,hiddenTable:(state.hiddenTable||[]).slice()}:{})};
  }
  const tacticalWorth=(c,rules)=>.11+cardPoints(c,rules)+(c.suit===scoreSpec(rules).suit?.14:0);
  function multiplayerValue(state,root){
    const sides=scoringSides(state),side=sideFor(state.rules,root),spec=scoreSpec(state.rules);
    const rivals=sides.filter(s=>s.id!==side);
    if(state.phase!=='playing'){
      const margin=sides[side].score-Math.max(...rivals.map(s=>s.score));
      const winner=state.result?.winner;
      if(state.result?.winReason==='completeSuit'&&winner!=null)return (winner===side?1:-1)*(100+Math.abs(margin));
      return margin+(state.phase==='gameOver'&&winner!=null?(winner===side?100:-100):0);
    }
    const points=scoreHand(state),n=state.players.length;
    const values=sides.map((s,i)=>s.score+points[i].total+(points[i].completeSuit?100:0)+.055*s.captured.length);
    const handValues=state.players.map(p=>p.hand.map(c=>cardValues(c,state.rules)));
    const matches=(i,v)=>handValues[i].some(vals=>vals.includes(v));
    for(const item of state.table)if(item.type==='build'){
      if(state.rules.seepRules){
        const owners=buildOwners(item),sidesOwning=[...new Set(owners.map(owner=>sideFor(state.rules,owner)))];
        const worth=cardsInElement(item).reduce((sum,c)=>sum+seepCardPoints(c)+.1,0);
        for(const owningSide of sidesOwning){
          const secure=owners.some(owner=>sideFor(state.rules,owner)===owningSide&&matches(owner,item.value));
          const threatened=state.players.some((p,i)=>sideFor(state.rules,i)!==owningSide&&matches(i,item.value));
          values[owningSide]+=worth*(secure?(threatened?.05:.35):-.1);
        }
        continue;
      }
      const own=sideFor(state.rules,item.owner);
      const worth=cardsInElement(item).reduce((sum,c)=>sum+tacticalWorth(c,state.rules),0);
      const secure=matches(item.owner,item.value);
      const threatened=state.players.some((p,i)=>sideFor(state.rules,i)!==own&&matches(i,item.value));
      values[own]+=worth*(secure?(threatened?.05:.35):-.1);
    }
    if(state.lastCapture!==null)values[sideFor(state.rules,state.lastCapture)]+=.08*state.table.flatMap(cardsInElement).length/(1+state.stock.length*.1);
    return values[side]-Math.max(...values.filter((_,i)=>i!==side));
  }
  function strategicValue(state,root){
    if(state.players.length>2)return multiplayerValue(state,root);
    const other=1-root,p=state.players[root],q=state.players[other],rules=state.rules;
    if(state.phase!=='playing'){
      const margin=p.score-q.score;
      const terminal=state.result?.winner;
      if(state.result?.winReason==='completeSuit'&&terminal!=null)return (terminal===root?1:-1)*(100+Math.abs(margin));
      return margin+(state.phase==='gameOver'?(terminal===root?100:terminal===other?-100:0):0);
    }
    const spec=scoreSpec(rules);
    function tally(pile){
      let spades=0,special=0;
      for(const c of pile){
        if(c.suit==='S'){spades++;if(rules.spadeScoring&&c.id==='S11')special++;}
        special+=(c.rank===1?1:0)+(c.id==='D10'?2:0)+(c.id==='S2'?1:0);
      }
      if(rules.customizeCardPoints||rules.scoreProfile&&rules.scoreProfile!=='cassino')return {count:pile.length,spades:pile.filter(c=>c.suit===spec.suit).length,special:pile.reduce((n,c)=>n+cardPoints(c,rules),0),prime:primeValue(pile,spec)};
      return {count:pile.length,spades,special,prime:0};
    }
    const a=tally(p.captured),b=tally(q.captured);
    const deck=makeDeck(rules),remaining=Math.max(0,deck.length-a.count-b.count),remainingSpades=Math.max(0,deck.filter(c=>c.suit===spec.suit).length-a.spades-b.spades);
    const majority=(diff,left,points)=>{
      if(diff>left)return points;
      if(diff< -left)return -points;
      if(!left)return Math.sign(diff)*points;
      return points*Math.tanh(diff/Math.max(1,left*.26));
    };
    const pSequence=scoreSequences(p.captured,rules),qSequence=scoreSequences(q.captured,rules);
    const bonusTotal=player=>Object.values(player.captureBonuses||{}).reduce((sum,n)=>sum+n,0);
    let score=p.score-q.score+a.special-b.special+majority(a.count-b.count,remaining,spec.cards+(spec.carryCards?state.scoreCarry?.cards||0:0))
      +(spec.perSpade?(rules.customizeCardPoints?0:a.spades-b.spades):spec.overSpades?Math.max(0,a.spades-spec.overSpades)-Math.max(0,b.spades-spec.overSpades):majority(a.spades-b.spades,remainingSpades,spec.suitPoints))+(spec.prime?Math.tanh((a.prime-b.prime)/30)*spec.prime:0)
      +pSequence.total-qSequence.total+bonusTotal(p)-bonusTotal(q)+(rules.completeSuitWin?(Number(pSequence.completeSuit)-Number(qSequence.completeSuit))*100:0)
      +(p.sweeps-q.sweeps)*rules.sweepPoints+.045*(a.count-b.count)+(state.lastCapture===null?0:(state.lastCapture===root?1:-1)*spec.last/(1+(state.stock.length+p.hand.length+q.hand.length)*.1));
    const vals=state.players.map(pl=>pl.hand.map(c=>cardValues(c,rules)));
    const matches=(i,v)=>vals[i].some(values=>values.includes(v));
    // Possible loose sums and exact build values, for mobility, capture
    // potential and preserving flexible cards. A bitset avoids subset copies.
    let sums=1;
    const highest=maxBuildValue(rules);
    const buildValues=new Set(),faces=new Set();
    let tableWorth=0;
    for(const item of state.table){
      if(item.type==='loose'){
        const values=cardValues(item.card,rules);
        const old=sums;
        for(const v of values)sums|=old<<v;
        sums&=0x7fffffff; // values 1–30; bit 0 represents an empty sum
        if(!values.length)faces.add(item.card.rank);
        tableWorth+=tacticalWorth(item.card,rules);
        continue;
      }
      buildValues.add(item.value);
      const worth=cardsInElement(item).reduce((sum,c)=>sum+tacticalWorth(c,rules),0);
      tableWorth+=worth;
      const owner=item.owner,enemy=1-owner;
      const secured=matches(owner,item.value),stealable=matches(enemy,item.value);
      let raiseable=false;
      if(item.groups.length===1&&rules.builds){
        raiseable=state.players[enemy].hand.some((card,i)=>modificationValues(item.value,card,rules).some(signed=>{
          const v=Math.abs(signed);
          return v<=highest&&(rules.buildAnything||vals[enemy].some((rest,j)=>i!==j&&rest.includes(v)));
        }));
      }
      const security=secured?(stealable?.04:raiseable?.20:.43):-.14;
      score+=(owner===root?1:-1)*(worth*security-.065);
    }
    for(let i=0;i<2;i++){
      const hand=state.players[i].hand,distinct=new Set();
      let mobility=0;
      for(let j=0;j<hand.length;j++){
        const values=vals[i][j];
        const powers=powerCaptureOptions(state.table,hand[j],rules);
        if(powers!==null){
          distinct.add('power'+hand[j].rank);
          if(powers.length)mobility++;
          continue;
        }
        if(values.length){
          values.forEach(v=>distinct.add(v));
          if(values.some(v=>rules.captureRule!=='total'&&(buildValues.has(v)||(sums&(1<<v)))||rules.captureRule!=='match'&&rules.captureTotal>v&&(sums&(1<<(rules.captureTotal-v)))))mobility++;
        }else{
          distinct.add('face'+hand[j].rank);
          if(faces.has(hand[j].rank))mobility++;
        }
      }
      score+=(i===root?1:-1)*(.052*distinct.size+.105*mobility);
    }
    // Late-hand residue matters: favor retaining the last-capture right
    // when few actions remain. Search handles the actual award exactly.
    if(!state.stock.length&&state.lastCapture!==null){
      const left=p.hand.length+q.hand.length;
      score+=(state.lastCapture===root?1:-1)*tableWorth*.23/(1+left*.35);
    }
    return score;
  }
  // Hard and Expert share the same evaluator and imperfect-information
  // model. Root moves are exhaustive until an explicit safety budget;
  // deeper nonterminal branches are ranked/limited, with iterative search
  // over common sampled worlds. A partial iteration never replaces the
  // last completed one. Small perfect-information endgames can be exact.
  function analyzeComputerMove(view,options={}){
    const expert=view.rules.difficulty==='expert',root=view.turn;
    const random=options.random||Math.random,now=options.now||Date.now;
    const timeMs=options.timeMs??(expert?1500:650),maxNodes=options.maxNodes??(expert?18000:4800);
    const maxRoots=options.maxRoots??(expert?1800:900);
    const began=now(),deadline=began+timeMs;
    let nodes=0,rootTruncated=false,completedDepth=1,samplesUsed=0;
    const stopped=()=>nodes>=maxNodes||now()>=deadline;
    const sampleCount=view.players.length===2&&view.stockCount===0?1:expert?5:3;
    const worlds=[];
    for(let i=0;i<sampleCount;i++){
      const world=samplePublicPosition(view,random);
      if(world)worlds.push(world);
    }
    if(!worlds.length)throw new Error('No plausible hidden hand satisfies the public position.');
    const baseline=worlds[0];
    const fallback=quickLegalMove(baseline);
    if(fallback.kind==='claim')return {move:fallback,nodes:0,rootMoves:1,rootTruncated:false,completedDepth:0,samplesUsed:1,exact:true};
    const advance=(state,move)=>{
      if(stopped())return null;
      nodes++;
      const child=simulationCopy(state);
      return applyAction(child,move).ok?child:null;
    };
    const rootKey=m=>JSON.stringify([m.kind,m.cardId,[...(m.targetIds||[])].sort(),m.value,m.mode]);
    const seen=new Set(),roots=[];
    const rootSamples=Math.min(worlds.length,expert?3:2);
    const rootStopped=()=>{
      const stop=stopped()||roots.length>=maxRoots||now()>=began+timeMs*.38;
      if(stop)rootTruncated=true;
      return stop;
    };
    const rivalScore=Math.max(...view.players.filter((_,i)=>!sameSide(view.rules,i,root)).map(p=>p.score||0));
    const risk=(view.players[root].score||0)>rivalScore&&
      (view.players[root].score||0)>view.rules.winningScore*.65?.12:0;
    const aggregate=values=>{
      const mean=values.reduce((a,b)=>a+b,0)/values.length;
      return mean-risk*Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length);
    };
    function addRoot(move){
      const key=rootKey(move);
      if(seen.has(key)||stopped())return;
      seen.add(key);
      const values=[];
      for(let i=0;i<rootSamples;i++){
        const child=advance(worlds[i],move);
        if(!child)break;
        values.push(strategicValue(child,root));
      }
      if(values.length!==rootSamples)return;
      roots.push({move,score:aggregate(values)+.0001*moveScore(baseline,move)});
    }
    addRoot(fallback);
    // Keep legal trails in the candidate list even if a huge capture set
    // hits the root limit before the generator reaches its trailing phase.
    for(const c of baseline.players[root].hand){
      const move={kind:'trail',cardId:c.id,targetIds:[]};
      if(validateAction(baseline,move).ok)addRoot(move);
    }
    for(const move of legalActions(baseline,rootStopped)){
      if(rootStopped())break;
      addRoot(move);
    }
    if(!roots.length)return {move:fallback,nodes,rootMoves:0,rootTruncated:true,completedDepth:0,samplesUsed:0,exact:false};
    roots.sort((a,b)=>b.score-a.score);
    let best=roots[0].move,ranked=roots;
    samplesUsed=rootSamples;
    if(typeof options.onProgress==='function')options.onProgress(best);
    const handLeft=view.players.reduce((n,p)=>n+p.handCount,0);
    const perfect=view.players.length===2&&view.stockCount===0&&worlds.length===1&&
      worlds[0].players[1-root].hand.length===view.players[1-root].handCount;
    const exhaustive=perfect&&!rootTruncated&&handLeft<=8&&roots.length<=100;
    const branchLimit=expert?120:90,beam=expert?8:6;
    function minimax(state,depth,alpha,beta){
      if(stopped())return null;
      if(depth===0||state.phase!=='playing')return strategicValue(state,root);
      const maximize=sameSide(state.rules,state.turn,root),children=[],keys=new Set();
      function offer(move){
        const k=rootKey(move);
        if(keys.has(k))return;
        keys.add(k);
        const child=advance(state,move);
        if(child)children.push({child,score:strategicValue(child,root)});
      }
      // Keep a safe move and all trails represented even when a sampled
      // position is wide; in exact endgames no branch beam is used.
      offer(quickLegalMove(state));
      for(const c of state.players[state.turn].hand){
        const move={kind:'trail',cardId:c.id,targetIds:[]};
        if(validateAction(state,move).ok)offer(move);
      }
      for(const move of legalActions(state,stopped)){
        if(stopped())return null;
        offer(move);
        if(!exhaustive&&children.length>=branchLimit)break;
      }
      if(stopped())return null;
      children.sort((a,b)=>maximize?b.score-a.score:a.score-b.score);
      if(!children.length)return strategicValue(state,root);
      const selected=exhaustive?children:children.slice(0,beam);
      let best=maximize?-Infinity:Infinity;
      for(const {child,score} of selected){
        const value=depth===1?score:minimax(child,depth-1,alpha,beta);
        if(value===null)return null;
        if(maximize){best=Math.max(best,value);alpha=Math.max(alpha,best);}
        else{best=Math.min(best,value);beta=Math.min(beta,best);}
        if(beta<=alpha)break;
      }
      return best;
    }
    const rounds=exhaustive&&expert
      ? Array.from({length:Math.max(0,handLeft-1)},(_,i)=>({depth:i+2,width:Infinity,count:1}))
      : expert?[{depth:2,width:16,count:4},{depth:3,width:8,count:3},{depth:4,width:5,count:2}]
        : [{depth:2,width:12,count:3}];
    for(const round of rounds){
      if(stopped())break;
      const candidates=exhaustive?ranked:ranked.slice(0,round.width);
      const count=Math.min(worlds.length,round.count);
      const scored=[];
      let complete=true;
      for(const candidate of candidates){
        const values=[];
        for(let i=0;i<count;i++){
          const child=advance(worlds[i],candidate.move);
          if(!child){complete=false;break;}
          const value=minimax(child,round.depth-1,-Infinity,Infinity);
          if(value===null){complete=false;break;}
          values.push(value);
        }
        if(!complete)break;
        scored.push({move:candidate.move,score:aggregate(values)});
      }
      if(!complete||scored.length!==candidates.length)break;
      scored.sort((a,b)=>b.score-a.score);
      ranked=scored;best=ranked[0].move;completedDepth=round.depth;samplesUsed=count;
      if(typeof options.onProgress==='function')options.onProgress(best);
      if(exhaustive&&completedDepth>=handLeft)break;
    }
    return {move:best,nodes,rootMoves:roots.length,rootTruncated,completedDepth,samplesUsed,
      exact:exhaustive&&completedDepth>=handLeft};
  }

  function explainMove(state, move) {
    if(move.kind==='bid')return `Bid ${move.value}, then build that value or play a matching card after the floor is revealed.`;
    if(move.kind==='claim')return 'Claim the game using the points already captured.';
    if (move.kind === 'trail') return `Trail ${cardName(state.players[state.turn].hand.find(c => c.id === move.cardId))} onto the table.`;
    if (move.kind === 'capture') return `Capture ${move.targetIds.length} table group${move.targetIds.length === 1 ? '' : 's'} with ${cardName(state.players[state.turn].hand.find(c => c.id === move.cardId))}.`;
    return `${move.label || 'Build'} by combining your card with the selected table cards.`;
  }
  function checkInvariants(state){
    const expected=new Set(makeDeck(state.rules).map(c=>c.id));
    const cards=[...state.stock,...state.players.flatMap(p=>[...p.hand,...p.captured]),...state.table.flatMap(cardsInElement),
      ...(state.hiddenTable||[]).flatMap(cardsInElement),...(state.unclaimed||[])];
    if(cards.length!==expected.size||new Set(cards.map(c=>c.id)).size!==expected.size||cards.some(c=>!expected.has(c.id)))return 'Card conservation failed.';
    if(state.table.some(b=>b.type==='build'&&(!Number.isInteger(b.value)||b.value<1||b.signedValue!=null&&(b.signedValue>=0||Math.abs(b.signedValue)!==b.value))))return 'Invalid signed build magnitude.';
    if(state.rules.seepRules){
      const houses=state.table.filter(e=>e.type==='build');
      if(new Set(houses.map(b=>b.value)).size!==houses.length)return 'Duplicate Seep house values.';
      if(houses.some(b=>b.value<9||b.value>13||!buildOwners(b).length||buildOwners(b).some(owner=>owner>=4)))return 'Invalid Seep house.';
      if(houses.some(b=>b.groups.some(group=>group.reduce((sum,c)=>sum+c.rank,0)!==b.value)))return 'Invalid Seep house group.';
      if(state.rules.seepHouseLimit&&houses.length>state.rules.seepHouseLimit)return 'Too many Seep houses.';
      if(state.opening?.stage==='bid'&&(state.table.length||(state.hiddenTable||[]).length!==4))return 'Invalid hidden Seep opening.';
    }
    if(state.phase==='playing'){
      if(!state.players[state.turn]?.hand.length)return 'Active player has no cards.';
      for(let i=0;i<state.players.length;i++){const error=ownBuildObligation(state,state.table,state.players[i].hand,i);if(error)return error;}
    }
    return null;
  }
  function simulateRules(input,count=20,seed=1){
    const validation=validateRules(input);
    if(!validation.playable)return {tested:0,completed:0,failures:[],validation};
    count=Math.max(1,Math.min(100,Math.floor(count)||20));let completed=0,zeroScore=0;
    const failures=[];
    for(let i=0;i<count;i++){
      const start=seed+i;let n=start>>>0,state;
      const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
      try{
        state=newMatch({...validation.rules,difficulty:'casual'},random);
        const max=makeDeck(state.rules).length+(state.rules.seepRules?1:0);
        for(let step=0;state.phase==='playing'&&step<=max;step++){
          const invariant=checkInvariants(state);if(invariant)throw Error(invariant);
          const move=chooseComputerMove(state,random);
          const result=applyAction(state,move);if(!result.ok)throw Error(result.reason);
        }
        if(state.phase==='playing')throw Error('Deal did not terminate within the card budget.');
        const invariant=checkInvariants(state);if(invariant)throw Error(invariant);
        if(state.result.points.every(p=>p.total===0))zeroScore++;
        completed++;
      }catch(error){failures.push({seed:start,reason:String(error.message||error),state:state?JSON.parse(JSON.stringify(state)):null});}
    }
    return {tested:count,completed,zeroScore,failures,validation};
  }
  return { SUITS, DEFAULT_RULES, PRESETS, PRESET_CATALOG, DIFFICULTY_INFO, scoreCategories, scoreHelp, allCards, cardKey, initialCardValues, standardCardValues, initialCardPoints, cardPoints, captureBonusPoints, scoreSequences, availableValues, buildTargets, ruleActivity, activeRules, teamModesFor, seatAssignments, sideFor, scoringSides, sameSide, rulesFor, normalizeRules, validateRules, checkInvariants, simulateRules, cardValues, makeDeck, makeState, newMatch,
    buildOwners,seepCardPoints,legalSeepBids,seatAfter,
    cardName, cardValue, cardsInElement, findPartition, validateAction, claimStatus,
    legalBuildOptions, contextualBuildOptions, legalActions, applyAction, scoreHand, finishHand, nextHand,
    captureChoices, buildChoices, allComputerMoves, chooseComputerMove, cpuPlaytestAllowed, choosePlaytestMove, quickPlaytestMove, hintSelections,
    explainMove, moveScore, buildActionLabel, publicPosition, samplePublicPosition, quickLegalMove, analyzeComputerMove, strategicValue };
});
