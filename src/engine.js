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
    playerCount: 2, teamMode:'freeForAll', turnDirection:1, deckSize: 52, deckMode:'legacy', deckCards:null, deckCounts:null, handSize: 4, initialTableSize: 4,
    customizeCardValues:false, cardValueOverrides:null,
    customizeCardPoints:false, cardPointOverrides:null,
    dealMode: 'batch', remainderMode: 'equal', openingSequence:null, replenishment:null, faceValues: 'standard', aceValue: 1,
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
    seepRules:false, seepHouseLimit:0,
    packCount:1, contextualValues:'none', jokerSet:'ordinary', dealSchedule:'regular',
    mutableBuilds:false, buildForPartner:false, identicalCaptureBonus:'none',
    reverseObjective:false, forcedSweep:false, sweepSetupReward:false, doubleIdenticalSweep:false,
    removeCourtsOnDeal:false, africanRules:'none', pluck:false,rankCaptureCount:'one',raiseWithTableCards:false,
    seepVariant:'hundred',
    handDeclaration:'none', claimRule:'none', claimFailure:'reject',
    profileOpening:'none', profileCapture:'standard', distinctCaptureRanks:false,
    allMatchingFaces:false, captureFromAnyHand:false, requireAllDirect:false,
    sweepValue:'fixed', endgameRule:'standard', completeRankBonus:0,
    highSequenceMax:null, declarationBank15:false, protectedBuilds:false,
    orangeClaims:false, profileEconomy:'none', dealsPerPlayer:0, lockedRankBuilds:false, haitianSetBonus:false,
    tableMode:'spread',capturePattern:'standard',capturePileRule:'none',stockTurn:false,drawBeforePlay:false,repeatAfterCapture:false,
    stackJackCapture:false,stackBonus:'none',specialCaptureCards:'none',sequenceWrap:false,sequenceResponse:'none',familyCalls:'none'
  });
  const BUILDING_RULE_OPTIONS=Object.freeze([
    {key:'raiseWithTableCards',label:'Include table cards when raising a build',type:'boolean',tab:'build',description:'A hand card and unbuilt table cards may jointly increase one single build, backed by the new capture value.'},
    {key:'rankCaptureCount',label:'Non-numerical rank captures',type:'select',options:[['one','One matching card'],['odd','One, three, or another odd number']],tab:'capture',description:'Odd matching counts pair the played card with table cards of the same non-numerical rank.'},
    {key:'multiHandCapture',label:'Combine hand cards for a capture',type:'boolean',tab:'capture',description:'Spend several hand cards whose total matches each table group. Requires multiple hand cards per turn.'},
    {key:'handCardsPerTurn',label:'Hand cards per turn',type:'select',options:[['one','Exactly one'],['multiple','Several in a combined capture']],tab:'turn',description:'Multiple cards are supported for summed captures; multi-action building turns still use exactly one.'},
    {key:'tableOnlyBuild',label:'Build using table cards only',type:'boolean',tab:'build',description:'Combine or augment table cards without spending the turn’s hand card. Requires multi-action turns.'},
    {key:'actionsPerTurn',label:'Actions per turn',type:'select',options:[['single','One action'],['multiple','Table actions and one hand card']],tab:'turn',description:'Make permitted table actions before or after the one hand card, then explicitly finish the turn.'},
    {key:'pileAccess',label:'Access to exposed captured cards',type:'select',options:[['none','Off'],['build','Augment builds'],['capture','Capture directly'],['both','Build and capture']],tab:'capture',description:'Uses the Swazi or South African rule for eligible top cards, ownership and timing.'},

    {key:'packCount',label:'Copies of the pack',type:'number',min:1,max:2,tab:'deal',description:'Two packs use distinct physical cards with shared printed identities.'},
    {key:'contextualValues',label:'Hand and table values',type:'select',options:[['none','Same values everywhere'],['aces','Aces: hand 14, table 1'],['finnish','Finnish: A 14/1, 2♠ 15/2, 10♦ 16/10']],tab:'values',description:'The hand value applies to a played card; exposed unbuilt table cards use their table value.'},
    {key:'jokerSet',label:'Joker identities',type:'select',options:[['ordinary','Ordinary equal-valued jokers'],['zwicker','Zwicker: 15, 20 and 25']],tab:'deal',description:'Zwicker adds three distinct jokers to the selected pack.'},
    {key:'dealSchedule',label:'Deal schedule',type:'select',options:[['regular','Same hand size each batch'],['zwicker','4, then 4, then 5'],['krypkasino','Krypkasino opening, then 4']],tab:'deal',description:'Named schedules validate the required deck and player count.'},
    {key:'mutableBuilds',label:'Mutable Zwicker piles',type:'boolean',tab:'build',description:'Play onto at most one pile. Add, subtract or stack a matching value; the whole pile stays changeable.'},
    {key:'buildForPartner',label:'Build for a signalled partner',type:'boolean',tab:'build',description:'A previous build publicly proves a matching reserve until that partner plays the value.'},
    {key:'identicalCaptureBonus',label:'Identical-card bonus',type:'select',options:[['none','Off'],['exactFive','5 points, identical card only'],['playedValue','Played value, other captures allowed']],tab:'score',description:'A Mulle requires the same printed suit and rank from another physical pack.'},
    {key:'reverseObjective',label:'Lowest score wins',type:'boolean',tab:'score',description:'A fixed number of deals ends with the lowest cumulative score winning.'},
    {key:'forcedSweep',label:'A possible sweep is compulsory',type:'boolean',tab:'capture',description:'If any held card can clear the table, it must be played to clear it.'},
    {key:'sweepSetupReward',label:'Credit the sweep setter',type:'boolean',tab:'score',description:'Subtract each sweep penalty from the previous player; the dealer sets up the opening.'},
    {key:'doubleIdenticalSweep',label:'Double identical-card sweeps',type:'boolean',tab:'score',description:'An identical card capturing the only table card counts as two sweeps.'},
    {key:'removeCourtsOnDeal',label:'Set table courts aside at each deal',type:'boolean',tab:'deal',description:'All exposed J/Q/K wait for the last capturer; they stay in the physical-card ledger.'},
    {key:'africanRules',label:'African building and pile rules',type:'select',options:[['none','Off'],['swazi','Swazi: multi-action augmentation'],['southAfrican','South African: exposed top-card access']],tab:'build',description:'Controls base ownership, accessible captured cards and first-batch restrictions.'},
    {key:'pluck',label:'Pluck an unbuilt table card',type:'boolean',tab:'capture',description:'Once each batch, take one non-scoring unbuilt table card before or after playing. Never the last table card or the card you just trailed.'}
  ]);
  // Declarative descriptors are shared with setup; every mechanic can be
  // changed independently and conflicting combinations are validated below.
  const PROFILE_RULE_OPTIONS = Object.freeze([
    {key:'handDeclaration',label:'Hand declarations',type:'select',options:[['none','None'],['cirulla','Cirulla'],['cirullone','Cirullone'],['chorizo','Chorizo'],['baciga','Báciga']],tab:'turn',description:'Declare a qualifying exposed three-card hand before playing it. Cirullone allows successive declared groups.'},
    {key:'claimRule',label:'Announced victory',type:'select',options:[['none','End of deal'],['cassino','First correct target claim'],['hungarian','Hungarian target claim']],tab:'score',description:'A player may announce the target using captured points and majorities that cannot be overtaken.'},
    {key:'claimFailure',label:'Incorrect victory claim',type:'select',options:[['reject','Prevent the claim'],['lose','Claimant loses']],tab:'score',description:'Choose whether an incorrect announced win loses the game.'},
    {key:'profileOpening',label:'Special opening',type:'select',options:[['none','Ordinary deal'],['elewenjewe','Fixed diamond K Q J 9'],['chkobba','Chkobba keep or table'],['cirulla','Cirulla ace restriction'],['noJacks','Put opening jacks below stock'],['zandari','Opening jacks to cutter'],['callabra','Short Callabra deal']],tab:'deal',description:'Select a documented opening procedure and initial public information.'},
    {key:'profileCapture',label:'Special capture pattern',type:'select',options:[['standard','Ordinary matching and sums'],['snitchems','Snitch’ems eights and tens'],['snitchemsPaired','Snitch’ems totals need a matching card'],['papillon','Papillon pairs and three-card combinations']],tab:'capture',description:'Use the named capture structure, including its special combinations.'},
    {key:'distinctCaptureRanks',label:'Distinct ranks in a capture',type:'boolean',tab:'capture',description:'For a multi-card capture, table ranks must be different from each other and the played rank (Yorùbá rules).'},
    {key:'allMatchingFaces',label:'Capture multiple matching faces',type:'boolean',tab:'capture',description:'One rank-only face card may capture any number of equal face cards.'},
    {key:'captureFromAnyHand',label:'Capture if any hand card can',type:'boolean',tab:'capture',description:'Trailing is permitted only when no card in the current hand can legally capture.'},
    {key:'requireAllDirect',label:'Include every direct match',type:'boolean',tab:'capture',description:'A capture must include all unbuilt table cards matching the played value; sum groups remain optional.'},
    {key:'sweepValue',label:'Variable sweep score',type:'select',options:[['fixed','Configured points'],['sum','Sum of captured values'],['bellaDonna','Black 1 / red 2 per card'],['tuxedo','5 or 10 by table-card count']],tab:'score',description:'Choose a score calculated from the captured cards instead of a fixed sweep value.'},
    {key:'endgameRule',label:'Special endgame',type:'select',options:[['standard','Ordinary target'],['orderedCassino','Count Cassino categories in order'],['dominican','Dominican 18 / 19 / 20 restrictions'],['callabra','Callabra first majority']],tab:'score',description:'Apply the documented special victory condition.'},
    {key:'completeRankBonus',label:'Four sevens / sixes / aces',type:'number',min:0,max:20,tab:'score',description:'Award this many points for each complete set of four sevens, sixes, or aces.'},
    {key:'highSequenceMax',label:'High sequence cap',type:'select',options:[[null,'No cap'],[3,'Three cards'],[4,'Four cards'],[5,'Five cards'],[6,'Six cards'],[7,'Seven cards'],[8,'Eight cards'],[9,'Nine cards'],[10,'Ten cards'],[11,'Eleven cards'],[12,'Twelve cards'],[13,'Thirteen cards']],tab:'score',description:'Limit the high-suit sequence separately from the low sequence; Cirulla scores only K-Q-J.'},
    {key:'declarationBank15',label:'Bank a three-card hand totaling 15',type:'boolean',tab:'turn',description:'In Chorizo or Báciga, retire a whole three-card hand totalling 15 for one extra point.'},
    {key:'protectedBuilds',label:'Protected piles',type:'boolean',tab:'build',description:'Create immutable protected piles. They must be captured alone, and their owner must keep a capturing card.'},
    {key:'lockedRankBuilds',label:'Lock equal-rank builds',type:'boolean',tab:'build',description:'Equal-rank cards form a locked equal-rank pile at that rank, not their arithmetic sum; only more cards of that rank may be added.'},
    {key:'haitianSetBonus',label:'Four kings / four aces',type:'boolean',tab:'score',description:'In Haitian Kazino, award 10 points for each complete set of kings or aces.'},
    {key:'orangeClaims',label:'Heart-and-diamond capture bonus',type:'boolean',tab:'turn',description:'Capturing at least one heart and one diamond from the table allows a 10-point claim. If the capturer passes, another player can claim it. An incorrect claim costs 10 points.'},
    {key:'profileEconomy',label:'Historical counter scoring',type:'select',options:[['none','Ordinary points'],['papillon','Papillon counters and pool']],tab:'score',description:'Track transfers and a shared pool as abstract game counters.'},
    {key:'dealsPerPlayer',label:'Deals per player',type:'number',min:0,max:10,tab:'score',description:'End after this many dealer circuits; zero uses the ordinary match length.'},
    {key:'seepVariant',label:'Seep scoring tradition',type:'select',options:[['hundred','100-point Seep'],['thirty','30-point Seep']],tab:'score',description:'Thirty-point Seep changes point cards, sweep values, the opening minimum and all-points bonus.'}
  ]);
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
    "name": "Dominican Cassino (Lockward)",
    "royal": true,
    "royalAces": true,
    "turnDirection": -1,
    "raiseOwnBuild": false,
    "pirateCaptures": true,
    "pirateBuilds": true,
    "forcedCapture": "direct",
    "requireAllDirect": true,
    "sweepPoints": 1,
    "sweepCancel": true,
    "endgameRule": "dominican"
  },
  "haitian": {
    "name": "Haitian Kazino (Lakou Jwèt, two players)",
    "royal": true,
    "royalAces": true,
    "raiseOwnBuild": false,
    "pirateCaptures": true,
    "pirateBuilds": true,
    "captureExtent": "maximal",
    "lockedRankBuilds": true,
    "scoreProfile": "haitian",
    "winningScore": 160
  },
  "diamond": {
    "name": "Diamond Cassino (Parlett)",
    "deckMode": "40",
    "handSize": 3,
    "forcedCapture": "all",
    "scoreProfile": "diamond",
    "sweepPoints": 1,
    "completeRankBonus": 2,
    "winningScore": 11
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
    "name": "Twenty-one Point Cassino (announced win)",
    "rankCaptureCount": "odd",
    "raiseWithTableCards": true,
    "sweepPoints": 1,
    "claimRule": "cassino",
    "claimFailure": "lose",
    "endgameRule": "orderedCassino",
    "winningScore": 21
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
  "zwicker": {name:'Zwicker (Dithmarschen)',royal:true,faceValues:'zwicker',aceValue:11,deckMode:'52',jokerSet:'zwicker',playerCount:4,teamMode:'pairs',handSize:4,initialTableSize:3,dealSchedule:'zwicker',mutableBuilds:true,buildForPartner:true,subtractiveBuilds:true,singleCardBuild:true,additiveBuilds:true,allowTrailWithOwnBuild:true,pirateCaptures:true,pirateBuilds:true,scoreProfile:'zwicker',sweepPoints:1,matchDeals:4},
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
  "african": {name:'African Casino (Swazi)',royal:true,aceValue:14,playerCount:4,teamMode:'pairs',turnDirection:-1,handSize:12,dealMode:'full',raiseOwnBuild:false,mergeSameValue:true,pirateCaptures:true,pirateBuilds:true,allowTrailWithOwnBuild:true,tableOnlyBuild:true,actionsPerTurn:'multiple',pileAccess:'build',africanRules:'swazi',buildForPartner:true,forcedCapture:'all',captureExtent:'maximal',scoreProfile:'swazi',matchDeals:4},
  "southAfrican": {name:'Casino (South African)',deckMode:'40',handSize:10,initialTableSize:0,raiseOwnBuild:false,pirateCaptures:true,pirateBuilds:true,pileAccess:'both',allowTrailWithOwnBuild:true,africanRules:'southAfrican',scoreProfile:'southAfrican',matchDeals:2},
  "hungarian": {name:'Hungarian Kaszinó (Kirchner)',royal:true,builds:false,multipleBuilds:false,handSize:3,sweepPoints:1,multiHandCapture:true,handCardsPerTurn:'multiple',winningScore:11,claimRule:'cassino'},
  "pluck": {name:'Pluck Cassino',pluck:true,rankCaptureCount:'odd',raiseWithTableCards:true,claimRule:'cassino',claimFailure:'lose',endgameRule:'orderedCassino'},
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
  "mulleGlimne": {name:"Mulle (Dan Glimne)",royal:true,deckMode:"52",packCount:2,handSize:4,initialTableSize:8,contextualValues:"finnish",scoreProfile:"mulleGlimne",sweepPoints:1,identicalCaptureBonus:"playedValue",matchDeals:2},
  "mulle": {name:'Mulle (Ola Sassersson)',royal:true,aceValue:14,builds:false,multipleBuilds:false,deckMode:'52',packCount:2,handSize:5,initialTableSize:5,remainderMode:'uneven',scoreProfile:'mulle',sweepPoints:1,identicalCaptureBonus:'exactFive',winningScore:16},
  "krypkasino": {name:'Krypkasino',royal:true,builds:false,multipleBuilds:false,deckMode:'52',packCount:2,contextualValues:'aces',handSize:6,initialTableSize:4,dealSchedule:'krypkasino',scoreProfile:'krypkasino',forcedCapture:'all',captureExtent:'maximal',forcedSweep:true,reverseObjective:true,sweepPoints:5,sweepSetupReward:true,doubleIdenticalSweep:true,removeCourtsOnDeal:true,matchDeals:2},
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
    "name": "Tablanette (251 points)",
    "builds": false,
    "multipleBuilds": false,
    "royal": true,
    "faceValues": "extended",
    "aceValue": 11,
    "handSize": 6,
    "profileOpening": "noJacks",
    "cardPowers": "jackSweep",
    "scoreProfile": "tablic",
    "sweepValue": "sum",
    "claimRule": "cassino",
    "claimFailure": "lose",
    "winningScore": 251
  },
  "elewenjewe": {
    "name": "Eléwénjewé (professional, normal rules)",
    "builds": false,
    "multipleBuilds": false,
    "profileOpening": "elewenjewe",
    "residueOwner": "lastActor",
    "scoreProfile": "cardCount",
    "matchDeals": 3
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
    "name": "Spathi (VITOWEB, two players)",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "unlimited",
    "scoreProfile": "spathi",
    "winningScore": 21,
    "forcedCapture": "all"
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
    "cardPointOverrides": {
      "D13": 1
    },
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
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "tunisian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": true,
    "initialTableRule": "any",
    "scoreProfile": "chkobba",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 21,
    "turnDirection": -1,
    "name": "Chkobba (Tunisian)",
    "profileOpening": "chkobba"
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
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": false,
    "initialTableRule": "any",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 51,
    "turnDirection": -1,
    "name": "Cirulla (Genoese)",
    "profileOpening": "cirulla",
    "openingCapture": "total15",
    "captureRule": "matchOrTotal",
    "captureTotal": 15,
    "cardPowers": "cirullaAce",
    "handDeclaration": "cirulla",
    "sequenceScoring": "both",
    "sequenceMax": 6,
    "highSequenceMax": 3,
    "completeSuitWin": true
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
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": false,
    "initialTableRule": "any",
    "scoreProfile": "chorizo",
    "sweepPoints": 1,
    "ignoreFinalSweep": false,
    "winningScore": 21,
    "turnDirection": -1,
    "name": "Chorizo (Flores)",
    "captureRule": "total",
    "captureTotal": 15,
    "openingCapture": "total15",
    "handDeclaration": "chorizo"
  },
  "baciga": {
    "deckSize": 40,
    "handSize": 3,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": false,
    "initialTableRule": "any",
    "scoreProfile": "chorizo",
    "sweepPoints": 1,
    "ignoreFinalSweep": false,
    "winningScore": 21,
    "turnDirection": -1,
    "name": "Báciga (Flores scoring)",
    "captureRule": "total",
    "captureTotal": 15,
    "openingCapture": "total15",
    "handDeclaration": "baciga"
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
    "name": "Žandari (Bosnian)",
    "builds": false,
    "multipleBuilds": false,
    "profileOpening": "zandari",
    "cardPowers": "jackSweep",
    "captureGroups": "one",
    "forcedCapture": "all",
    "scoreProfile": "kontsina",
    "winningScore": 21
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
      "deckSize": 40,
      "handSize": 3,
      "turnDirection": -1,
      "builds": false,
      "additiveCapture": false,
      "capturePattern": "sequence",
      "forcedCapture": "all",
      "sequenceResponse": "ronda",
      "familyCalls": "ronda",
      "initialTableRule": "ronda",
      "scoreProfile": "ronda",
      "winningScore": 41
  },
  "cuarenta": {
      "name": "Cuarenta",
      "deckSize": 40,
      "handSize": 5,
      "initialTableSize": 0,
      "builds": false,
      "capturePattern": "sequence",
      "captureGroups": "one",
      "familyCalls": "cuarenta",
      "scoreProfile": "cuarenta",
      "residueOwner": "none",
      "winningScore": 40
  },
  "porrazo": {
      "name": "Porrazo",
      "handSize": 3,
      "initialTableSize": 0,
      "builds": false,
      "additiveCapture": false,
      "capturePattern": "sequence",
      "forcedCapture": "all",
      "sequenceWrap": false,
      "sequenceResponse": "porrazo",
      "familyCalls": "porrazo",
      "scoreProfile": "porrazo",
      "winningScore": 61
  },
  "bellaDonna": {
    "name": "Bella Donna (Maltese, one deal)",
    "builds": false,
    "multipleBuilds": false,
    "handSize": 3,
    "turnDirection": -1,
    "captureGroups": "one",
    "scoreProfile": "bellaDonna",
    "sweepValue": "bellaDonna",
    "previousCardBonus": 0,
    "matchDeals": 1
  },
  "snitchems": {
    "name": "Snitch’ems (Pagat reconstruction)",
    "builds": false,
    "multipleBuilds": false,
    "handSize": 3,
    "profileCapture": "snitchems",
    "captureFromAnyHand": true,
    "scoreProfile": "cardCount",
    "matchDeals": 1
  },
  "casitaRobada": {
      "name": "Casita Robada",
      "deckSize": 40,
      "turnDirection": -1,
      "builds": false,
      "additiveCapture": false,
      "forcedCapture": "all",
      "captureExtent": "maximal",
      "capturePileRule": "whole",
      "scoreProfile": "countCards",
      "matchDeals": 1
  },
  "bellaDonnaHalliel": {
      "name": "Bella Donna Ħalliel",
      "builds": false,
      "captureGroups": "one",
      "capturePileRule": "whole",
      "scoreProfile": "bellaDonnaThief",
      "winningScore": 150
  },
  "shllaat": {
      "name": "Shlla’at",
      "deckMode": "54",
      "playerCount": 3,
      "remainderMode": "uneven",
      "builds": false,
      "additiveCapture": false,
      "specialCaptureCards": "shllaat",
      "capturePileRule": "topGroup",
      "drawBeforePlay": true,
      "repeatAfterCapture": true,
      "initialTableRule": "shllaat",
      "scoreProfile": "shllaat",
      "winningScore": 500
  },
  "cauRobat": {
      "name": "Cau Robat",
      "deckSize": 40,
      "playerCount": 3,
      "handSize": 12,
      "dealMode": "full",
      "turnDirection": -1,
      "builds": false,
      "additiveCapture": false,
      "capturePattern": "sequence",
      "forcedCapture": "all",
      "sequenceWrap": true,
      "sequenceResponse": "cau",
      "capturePileRule": "sequence",
      "initialTableRule": "distinct",
      "scoreProfile": "cau",
      "residueOwner": "none",
      "matchDeals": 1
  },
  "pisti": {
      "name": "Pişti",
      "playerCount": 4,
      "teamMode": "pairs",
      "turnDirection": -1,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "tableMode": "stack",
      "stackJackCapture": true,
      "stackBonus": "pisti",
      "initialTableRule": "pisti",
      "scoreProfile": "pisti",
      "winningScore": 151
  },
  "xeri": {
      "name": "Xeri",
      "handSize": 6,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "tableMode": "stack",
      "stackJackCapture": true,
      "stackBonus": "xeri",
      "initialTableRule": "xeri",
      "scoreProfile": "xeri",
      "matchDeals": 1
  },
  "mitaines": {
      "name": "Mitaines",
      "handSize": 6,
      "builds": false,
      "additiveCapture": false,
      "tableMode": "stack",
      "stackJackCapture": true,
      "familyCalls": "mitaines",
      "scoreProfile": "mitaines",
      "winningScore": 500
  },
  "hockey": {
      "name": "Hockey",
      "handSize": 5,
      "initialTableSize": 0,
      "builds": false,
      "additiveCapture": false,
      "tableMode": "stack",
      "familyCalls": "hockey",
      "scoreProfile": "hockey",
      "matchDeals": 3,
      "residueOwner": "none"
  },
  "money": {
      "name": "Money (Egyptian)",
      "initialTableSize": 0,
      "handSize": 20,
      "builds": false,
      "additiveCapture": false,
      "tableMode": "stack",
      "familyCalls": "money",
      "scoreProfile": "money",
      "matchDeals": 1
  },
  "gharat": {
      "name": "Ghârat",
      "turnDirection": -1,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "tableMode": "stack",
      "capturePileRule": "rankRuns",
      "initialTableRule": "gharat",
      "scoreProfile": "gharat",
      "residueOwner": "none",
      "winningScore": 500
  },
  "laugh": {
      "name": "Laugh and Lie Down",
      "playerCount": 5,
      "handSize": 8,
      "initialTableSize": 12,
      "builds": false,
      "additiveCapture": false,
      "familyCalls": "laugh",
      "scoreProfile": "laugh",
      "residueOwner": "dealer",
      "matchDeals": 5
  },
  "chineseTen": {
      "name": "Chinese Ten",
      "handSize": 12,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "capturePattern": "pairTen",
      "stockTurn": true,
      "initialTableRule": "chineseTen",
      "scoreProfile": "chineseTen",
      "residueOwner": "none",
      "matchDeals": 1
  },
  "redFrog": {
      "name": "Red Frog Black Frog",
      "handSize": 12,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "capturePattern": "pairTen",
      "stockTurn": true,
      "initialTableRule": "chineseTen",
      "scoreProfile": "redFrog",
      "residueOwner": "none",
      "matchDeals": 1
  },
  "mainMerah": {
      "name": "Main Merah",
      "handSize": 10,
      "initialTableSize": 12,
      "builds": false,
      "forcedCapture": "all",
      "additiveCapture": false,
      "capturePattern": "pairTen",
      "stockTurn": true,
      "initialTableRule": "mainMerah",
      "scoreProfile": "mainMerah",
      "residueOwner": "none",
      "matchDeals": 1
  },
  "california": {
    "name": "California Cassino",
    "allMatchingFaces": true,
    "dealsPerPlayer": 2,
    "matchDeals": 4
  },
  "skwitz": {
    "name": "Skwitz",
    "builds": false,
    "multipleBuilds": false,
    "turnDirection": -1,
    "allMatchingFaces": true,
    "captureFromAnyHand": true,
    "scoreProfile": "skwitz",
    "sweepPoints": 1,
    "winningScore": 7,
    "presetBlocker": "The 1858 primary rules do not unambiguously settle table residue or point carry after a deal without an Out claim. Confirmed card scoring is available for Custom games; the historical pool game remains unavailable."
  },
  "callabra": {
    "name": "Callabra (Parlett short deal)",
    "builds": false,
    "multipleBuilds": false,
    "royal": true,
    "handSize": 3,
    "initialTableSize": 5,
    "turnDirection": -1,
    "forcedCapture": "all",
    "profileOpening": "callabra",
    "scoreProfile": "cardCount",
    "endgameRule": "callabra",
    "matchDeals": 1
  },
  "papillon": {
    "name": "Papillon (Salon des Jeux)",
    "playerCount": 3,
    "turnDirection": -1,
    "handSize": 3,
    "initialTableSize": 7,
    "builds": false,
    "multipleBuilds": false,
    "profileCapture": "papillon",
    "captureFromAnyHand": true,
    "profileEconomy": "papillon",
    "scoreProfile": "ledger",
    "matchDeals": 3
  },
  "tuxedo": {
    "name": "Tuxedo (Rook colours mapped to suits)",
    "deckMode": "40",
    "remainderMode": "table",
    "scoreProfile": "tuxedo",
    "sweepValue": "tuxedo",
    "orangeClaims": true,
    "winningScore": 100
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
  },
  "elewenjeweYoruba": {
    "name": "Eléwénjewé (professional, Yorùbá rules)",
    "builds": false,
    "multipleBuilds": false,
    "profileOpening": "elewenjewe",
    "residueOwner": "lastActor",
    "scoreProfile": "cardCount",
    "matchDeals": 3,
    "distinctCaptureRanks": true
  },
  "cirullone": {
    "deckSize": 40,
    "handSize": 9,
    "royal": true,
    "faceValues": "italian",
    "builds": false,
    "multipleBuilds": false,
    "captureGroups": "one",
    "forcedCapture": "all",
    "directPriority": false,
    "initialTableRule": "any",
    "scoreProfile": "scopa",
    "sweepPoints": 1,
    "ignoreFinalSweep": true,
    "winningScore": 101,
    "turnDirection": -1,
    "name": "Cirullone (nine-card partnerships)",
    "playerCount": 4,
    "teamMode": "pairs",
    "dealMode": "full",
    "profileOpening": "cirulla",
    "openingCapture": "total15",
    "captureRule": "matchOrTotal",
    "captureTotal": 15,
    "cardPowers": "cirullaAce",
    "handDeclaration": "cirullone",
    "sequenceScoring": "both",
    "sequenceMax": 6,
    "highSequenceMax": 3,
    "completeSuitWin": true
  },
  "seepTwoPlayer": {
    "name": "Seep (two players, 100 points)",
    "seepRules": true,
    "playerCount": 2,
    "teamMode": "freeForAll",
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
  "seepThirty": {
    "name": "Seep (30-point partnerships)",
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
    "sweepPoints": 0,
    "ignoreFinalSweep": true,
    "winningScore": 30,
    "seepVariant": "thirty"
  }
});
  const PROFILE_SOURCES = Object.freeze({
    dominican:'https://www.pagat.com/fishing/royal_casino.html',
    haitian:'https://lakoujwet.com/en/jeux/kazino',
    diamond:'https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf',
    twentyOne:'https://www.catsatcards.com/Games/Cassino.html',
    tablanette:'https://www.catsatcards.com/Games/Tablanette.html',
    elewenjewe:'https://www.pagat.com/fishing/elewenjewe.html',
    elewenjeweYoruba:'https://www.pagat.com/fishing/elewenjewe.html',
    spathi:'https://vitoweb.al/rregullat/spathi',
    chkobba:'https://www.pagat.com/fishing/scopa.html#chkobba',
    cirulla:'https://www.pagat.com/fishing/cirulla.html',
    cirullone:'https://www.pagat.com/fishing/cirulla.html',
    chorizo:'https://www.pagat.com/fishing/chorizo.html',
    baciga:'https://www.pagat.com/fishing/chorizo.html',
    zandari:'https://www.pagat.com/fishing/zandari.html',
    bellaDonna:'https://www.pagat.com/national/malta.html',
    snitchems:'https://www.pagat.com/fishing/snitchems.html',
    california:'https://www.catsatcards.com/Games/Cassino.html',
    skwitz:'https://sammlungen.ub.uni-frankfurt.de/sdd/download/pdf/15098765',
    callabra:'https://rexresearch1.com/CardGamesLibrary/PenguinBookCardGames.pdf',
    papillon:'https://www.salondesjeux.fr/papillon.htm',
    tuxedo:'https://www.pagat.com/fishing/royal_casino.html',
    seepTwoPlayer:'https://www.pagat.com/fishing/seep.html',
    seepThirty:'https://www.pagat.com/fishing/seep.html'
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
    "name": "Dominican Cassino (Lockward)",
    "group": "Small variations",
    "note": "Lockward’s Dominican rules: compulsory direct matches, cancellable sweeps and the exact 18/19/20-point endgame restrictions.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "haitian",
    "name": "Haitian Kazino (Lakou Jwèt, two players)",
    "group": "Small variations",
    "note": "Lakou Jwèt’s published two-player solo rules: locked equal-rank pile builds, capture bands and a target of 160. Four-kings/four-aces bonuses are optional.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "diamond",
    "name": "Diamond Cassino (Parlett)",
    "group": "Small variations",
    "note": "Parlett’s numeral-only forty-card Cassino: three-card hands, diamond scoring, complete rank bonuses and a target of 11.",
    "status": "playable",
    "partial": false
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
    "name": "Twenty-one Point Cassino (announced win)",
    "group": "Small variations",
    "note": "Announced victory: the first correct claim wins; a false claim loses. End-of-deal points count cards, spades, big, little, individual aces and sweeps in order.",
    "status": "playable",
    "partial": false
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
    "name": "Zwicker (Dithmarschen)",
    "group": "Major variations",
    "note": "Dietrich Jensen’s partnership version: 55 cards, 15/20/25 jokers, 4–4–5 deals, mutable builds and publicly signalled partner reserves.",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/zwicker.html"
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
    "note": "Jonathan Dushoff’s Swazi account; multi-action turns, shared partnership piles and top-card augmentation. Bot opponents insist on complete captures and available friendly-build augmentation.",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/african_casino.html"
  },
  {
    "id": "southAfrican",
    "name": "Casino (South African)",
    "group": "Major variations",
    "note": "Faizal Asmal’s pip-only account: exposed-top captures, ordered piles and phase-dependent drifting. Lowest previous-deal scorer starts next; a tied lowest score rotates clockwise (explicit tie convention).",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/african_casino.html"
  },
  {
    "id": "hungarian",
    "name": "Hungarian Kaszinó (Kirchner)",
    "group": "Major variations",
    "note": "David Kirchner’s account: three-card hands, combined hand totals without a 13 cap, no building and an announced 11-point win. Excludes the distinct Ulmann/Nagy variants.",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/royal_casino.html"
  },
  {
    "id": "pluck",
    "name": "Pluck Cassino",
    "group": "Major variations",
    "note": "The published pluck rule: once per batch before or after a normal turn, excluding point cards, builds, the last table card and the just-trailed card.",
    "status": "playable",
    "partial": false,
    "source": "https://www.catsatcards.com/Games/Cassino.html"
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
    "name": "Mulle (Ola Sassersson)",
    "group": "Major variations",
    "note": "104 physical cards, five-card batches, five table cards, +5 for an identical-only capture; Swedish scoring with one spade-majority point and no card-majority point. Uses replay on a tied target score.",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/nordic_casino.html"
  },
  {
    "id": "mulleGlimne",
    "name": "Mulle (Dan Glimne)",
    "group": "Major variations",
    "note": "104 cards, four-card batches, eight table cards, contextual Finnish capture values, ordinary building and a played-value identical-card bonus.",
    "source": "https://www.pagat.com/fishing/nordic_casino.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "krypkasino",
    "name": "Krypkasino",
    "group": "Major variations",
    "note": "Pagat’s Swedish reverse game: double pack, contextual aces, compulsory sweeps, balanced setter credits, double identical sweeps and court cards set aside at each deal.",
    "status": "playable",
    "partial": false,
    "source": "https://www.pagat.com/fishing/krypkasino.html"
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
    "name": "Tablanette (251 points)",
    "group": "Major variations",
    "note": "Six-card hands, jacks clear, non-jack clears score their captured values. First correct announced total of 251 wins.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "elewenjewe",
    "name": "Eléwénjewé (professional, normal rules)",
    "group": "Major variations",
    "note": "Professional normal rules: fixed diamond K-Q-J-9 opening, residue to the final actor, three deals scored by card count. Esun is an independent option.",
    "status": "playable",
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
    "name": "Spathi (VITOWEB, two players)",
    "group": "Major variations",
    "note": "VITOWEB’s two-player rules: multiple additive groups, compulsory captures with the selected card, split card-majority points at 26–26 and a target of 21.",
    "status": "playable",
    "partial": false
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
    "name": "Chkobba (Tunisian)",
    "group": "Major variations",
    "note": "Tunisian keep-or-table opening, three-equal-rank redeal, J=9/Q=8 and Barmīla decided by sevens then sixes; target 21.",
    "status": "playable",
    "partial": false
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
    "name": "Cirulla (Genoese)",
    "group": "Major variations",
    "note": "Pagat’s three-card Cirulla: declarations, declared seven-of-hearts value, complement-to-15 captures, diamond sequences and immediate complete-suit victory.",
    "status": "playable",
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
    "name": "Chorizo (Flores)",
    "group": "Major variations",
    "note": "Flores tradition: cumulative hand declarations, total-15 captures, two of clubs worth four, numeral prime and shared partial ties. Optional three-card hand total of 15 bonus.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "baciga",
    "name": "Báciga (Flores scoring)",
    "group": "Major variations",
    "note": "Báciga within the Flores rules: any hand total of nine or less earns two declaration points. Other Chorizo declarations remain cumulative.",
    "status": "playable",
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
    "name": "Žandari (Bosnian)",
    "group": "Major variations",
    "note": "Opening jacks go to the cutter; later jacks clear the table. One capture group, compulsory captures and club scoring to 21.",
    "status": "playable",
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
    "note": "Moroccan 40-card version with declarations, legal bluffing, challenges and live points; 41 points.",
    "source": "https://www.pagat.com/fishing/ronda.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cuarenta",
    "name": "Cuarenta",
    "group": "Major variations",
    "note": "Ecuadorian two-player version; declarations and remembered bonuses are adjudicated automatically; 40 points.",
    "source": "https://www.pagat.com/fishing/cuarenta.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "porrazo",
    "name": "Porrazo",
    "group": "Major variations",
    "note": "Documented options: final tendido, no king-to-ace wrap, automatic declaration claims; 61 points.",
    "source": "https://www.pagat.com/fishing/porrazo.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "bellaDonna",
    "name": "Bella Donna (Maltese, one deal)",
    "group": "Major variations",
    "note": "Maltese card and fixxa/stoppa scoring, three-card hands. One-deal comparison is an explicit session choice because the source specifies no match target.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "snitchems",
    "name": "Snitch’ems (Pagat reconstruction)",
    "group": "Major variations",
    "note": "Pagat’s stated reconstruction: pairs or totals of eight/ten, compulsory capture from the whole hand and one-deal card majority. The paired-total alternative is selectable.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "casitaRobada",
    "name": "Casita Robada",
    "group": "Other fishing games",
    "note": "Argentine 40-card, anticlockwise version; one agreed deal.",
    "source": "https://www.pagat.com/fishing/bundle.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "bellaDonnaHalliel",
    "name": "Bella Donna Ħalliel",
    "group": "Other fishing games",
    "note": "CatsAtCards version: four-card hands, one capture group, 150 points; stolen cards keep their enhanced values.",
    "source": "https://www.catsatcards.com/Games/Cassino.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "shllaat",
    "name": "Shlla’at",
    "group": "Other fishing games",
    "note": "Sudanese 54-card version; top-set stealing and draw-before-play capture chains; 500 points.",
    "source": "https://www.pagat.com/fishing/shllaat.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cauRobat",
    "name": "Cau Robat",
    "group": "Other fishing games",
    "note": "Full hands, wrapping sequences, whole-pile theft, counter-captures and owed-card payments; one agreed hand.",
    "source": "https://www.pagat.com/fishing/cau.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "pisti",
    "name": "Pişti",
    "group": "Other fishing games",
    "note": "Four-player partnership Pişti; concealed opening and exposed bottom stock card; 151 points.",
    "source": "https://www.pagat.com/fishing/pishti.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "xeri",
    "name": "Xeri",
    "group": "Other fishing games",
    "note": "Two-player Xeri, one agreed round; single-card bonuses 10 or 20.",
    "source": "https://www.pagat.com/fishing/xeri.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "mitaines",
    "name": "Mitaines",
    "group": "Other fishing games",
    "note": "Two-player calls, completion obligations, steals, doubles and opening combinations; 500 points.",
    "source": "https://www.pagat.com/fishing/mitaines.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "hockey",
    "name": "Hockey",
    "group": "Other fishing games",
    "note": "Modern two-player rules: three periods and sudden-death overtime; jacks create breakaways.",
    "source": "https://www.pagat.com/fishing/hockey.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "money",
    "name": "Money — Egyptian",
    "group": "Other fishing games",
    "note": "Egyptian version with compulsory matches, freely timed purchases, bottom-queue purchases; Q=5, K=10, J=15.",
    "source": "https://www.pagat.com/war/money.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "gharat",
    "name": "Ghârat",
    "group": "Other fishing games",
    "note": "Ordinary Iranian version; one chosen top run per play; table residue does not score.",
    "source": "https://www.pagat.com/fishing/gharat.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "laugh",
    "name": "Laugh and Lie Down",
    "group": "Other fishing games",
    "note": "Willughby/Parlett five-player reconstruction; five deals; proven pair claims are adjudicated automatically.",
    "source": "https://www.parlettgames.uk/histocs/laughand.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "chineseTen",
    "name": "Chinese Ten",
    "group": "Other fishing games",
    "note": "Two-player Chinese Ten; hand play then revealed stock play; net score above 105.",
    "source": "https://www.pagat.com/fishing/chinten.html",
    "status": "playable",
    "partial": false
  },
  {
    "id": "redFrog",
    "name": "Red Frog Black Frog",
    "group": "Other fishing games",
    "note": "Thai scoring with Chinese Ten play; one deal.",
    "source": "https://www.pagat.com/fishing/chinten.html#redfrog",
    "status": "playable",
    "partial": false
  },
  {
    "id": "mainMerah",
    "name": "Main Merah",
    "group": "Other fishing games",
    "note": "Indonesian two-player version; dealer starts; opening impossibility safeguards; one deal.",
    "source": "https://www.pagat.com/fishing/chinten.html#mainmerah",
    "status": "playable",
    "partial": false
  },
  {
    "id": "california",
    "name": "California Cassino",
    "group": "Historical research",
    "note": "Any number of matching face cards may be taken together. No sweeps; every player deals twice and cumulative points decide the winner.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "skwitz",
    "name": "Skwitz",
    "group": "Historical research",
    "note": "1858 rules: table residue and point carry after a deal without an Out claim remain ambiguous. Confirmed card scoring is available for Custom games; the historical pool game is blocked.",
    "status": "preview",
    "partial": false
  },
  {
    "id": "callabra",
    "name": "Callabra (Parlett short deal)",
    "group": "Historical research",
    "note": "Parlett’s short deal: three cards per player and five on the table, with the rest unused. First majority or exhausted hand/table ends the deal.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "papillon",
    "name": "Papillon (Salon des Jeux)",
    "group": "Historical research",
    "note": "Salon des Jeux rules with compulsory hand spreading, hannetons, ace payments, sweep payments, counter pool and final-papillon precedence. One dealer circuit, extended for an unclaimed pool.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "tuxedo",
    "name": "Tuxedo (Rook colours mapped to suits)",
    "group": "Historical research",
    "note": "Pagat’s forty-card Tuxedo, with Rook colors mapped to suits. Heart-and-diamond capture bonuses use an explicit pass/claim window; final stock remainder is placed on the table.",
    "status": "playable",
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
  },
  {
    "id": "elewenjeweYoruba",
    "name": "Eléwénjewé (professional, Yorùbá rules)",
    "group": "Regional variations",
    "note": "Professional Yorùbá rules: multi-card captures must have distinct ranks. Fixed opening, final-actor residue and three deals. Esun is optional.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "cirullone",
    "name": "Cirullone (nine-card partnerships)",
    "group": "Regional variations",
    "note": "Nine-card partnership Cirullone: declare and play each exposed three-card group before another group. Cirulla scoring with a target of 101.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "seepTwoPlayer",
    "name": "Seep (two players, 100 points)",
    "group": "Regional variations",
    "note": "Complete two-player 100-point Seep: twelve-card hands, a second twelve-card deal, opening bid and the usual houses and baazi rules.",
    "status": "playable",
    "partial": false
  },
  {
    "id": "seepThirty",
    "name": "Seep (30-point partnerships)",
    "group": "Regional variations",
    "note": "Complete four-player 30-point Seep: special point cards, forbidden opening cards, card-value sweeps, Satthi and a 30-point lead.",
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
    const profile={...(PRESETS[preset]||PRESETS.classic)};
    const players=overrides.playerCount??profile.playerCount??2;
    if(profile.africanRules==='swazi'){profile.dealMode=players===2?'batch':'full';profile.handSize=players===3?16:12;profile.initialTableSize=4;if(players!==4)profile.teamMode='freeForAll';}
    if(profile.africanRules==='southAfrican'){profile.handSize=players===3?13:10;profile.initialTableSize=players===3?1:0;}
    if(profile.dealSchedule==='krypkasino'){profile.handSize=({2:6,3:5,4:5,5:4,6:5})[players]||4;profile.initialTableSize=({2:4,3:5,4:4,5:4,6:2})[players]||4;profile.matchDeals=players;}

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
    // Hungarian uses the same secured-point claim as Cassino; its target and
    // other mechanics are separate rules. Keep old saved variants compatible.
    if(r.claimRule==='hungarian')r.claimRule='cassino';
    // Preserve the composition of existing Italian 40-card presets and saves.
    // New deckMode='40' means A–10, not the old Italian pack.
    if(r.deckMode==='legacy'||r.deckMode==null){
      if(r.deckSize===40&&[0,1,2].includes(r.jokerCount)){
        r.deckMode='custom';
        r.deckCards=allCards().filter(c=>c.suit==='X'?Number(c.id.slice(1))<=r.jokerCount:c.rank<8||c.rank>10).map(c=>c.id);
      }else if((r.deckSize===52||r.deckSize===54)&&[0,1,2].includes(r.jokerCount)){
        if(r.deckSize===54||r.jokerCount===2)r.deckMode='54';
        else if(r.jokerCount===1){r.deckMode='custom';r.deckCards=allCards().filter(c=>c.suit!=='X'||c.id==='X1').map(c=>c.id);}
        else r.deckMode='52';
      }
    }
    if(r.deckCounts&&typeof r.deckCounts==='object'&&!Array.isArray(r.deckCounts))r.deckCounts={...r.deckCounts};
    if(r.deckCounts!=null||['40','52','54','custom'].includes(r.deckMode)){
      const deck=makeDeck(r);
      r.deckSize=deck.length;r.jokerCount=deck.filter(c=>c.suit==='X').length;
    }
    if(r.customizeCardValues&&r.cardValueOverrides==null)r.cardValueOverrides=initialCardValues(r);
    if(r.customizeCardPoints&&r.cardPointOverrides==null)r.cardPointOverrides=initialCardPoints(r);
    if(r.buildRange==='custom'&&(r.buildMin==null||r.buildMax==null)){
      const values=availableValues(r);if(r.buildMin==null)r.buildMin=values[0]??null;if(r.buildMax==null)r.buildMax=values[values.length-1]??null;
    }
    if(r.openingSequence!=null)r.openingSequence=normalizeOpeningSequence(r.openingSequence);
    if(r.replenishment!=null)r.replenishment=normalizeReplenishment(r.replenishment);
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
    const noBuild=!building||!numeric,sweepActive=r.seepRules||(r.sweepValue||'fixed')!=='fixed'||r.sweepPoints>0;
    const canCreate=arithmetic||r.multipleBuilds||r.singleCardBuild;
    const faces=deck.some(c=>c.rank>=11&&c.rank<=13);
    const matching=r.captureRule!=='total',complementary=r.captureRule!=='match',powered=r.cardPowers!=='none';
    const capturableFaces=deck.some(c=>c.rank>=11&&c.rank<=13&&(powered||complementary&&cardValues(c,r).length||matching&&(r.directCapture||r.additiveCapture&&cardValues(c,r).length)));
    const disabled={
      faceMode:r.customizeCardValues||!faces,
      aceMode:r.customizeCardValues||!deck.some(c=>c.rank===1),
      royalBigLittle:r.customizeCardValues||!deck.some(c=>cardKey(c)==='S2'||cardKey(c)==='D10'),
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
      winningScore:!!r.matchDeals||!!r.dealsPerPlayer,
      largeCaptureMinimum:!r.largeCaptureBonus,
      sequenceSuit:r.sequenceScoring==='none'&&!r.completeSuitWin,
      sequenceMax:r.sequenceScoring==='none',
      sweepCancel:!r.sweepPoints,ignoreOpeningSweep:!sweepActive,ignoreFinalSweep:!sweepActive,
      ignoreLastBatchSweep:!sweepActive,sweepScoreLimit:!sweepActive,sweepCancelMode:!r.sweepPoints||!r.sweepCancel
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
        for(const c of rest){const before=[...sums];for(const v of tableCardValues(c,rules))for(const n of before)if(n+v<=max)sums.add(n+v);}
        if(targets.some(v=>sums.has(v)))return true;
      }
      return false;
    }
    for(const played of deck){
      const values=cardValues(played,rules);
      const remaining=deck.filter(c=>c.id!==played.id);
      if(rules.directCapture&&remaining.some(c=>values.length?tableCardValues(c,rules).some(v=>values.includes(v)):rankMatch(c,played,rules)))return true;
      if(!rules.additiveCapture||!values.length)continue;
      let one=0,many=0;
      for(const c of remaining){
        const vals=tableCardValues(c,rules),oldOne=one,oldMany=many;
        for(const v of vals){one|=1<<v;many|=(oldOne|oldMany)<<v;}
        one&=0x7fffffff;many&=0x7fffffff;
      }
      if(values.some(v=>many&(1<<v)))return true;
    }
    return false;
  }
  // Capture-family modules. A family uses explicit rule switches, the same
  // physical-card zones as Cassino, and legal action descriptions shared by UI/AI.
  const CAPTURE_RULE_OPTIONS = [
    {key:'tableMode',label:'Table layout',type:'select',options:[['spread','Separate cards'],['stack','One central pile']],tab:'capture',description:'Only the exposed top of a central pile can begin a match.'},
    {key:'capturePattern',label:'Capture pattern',type:'select',options:[['standard','Matching and configured sums'],['pairTen','One pair totalling ten; 10 and faces match'],['sequence','Match, then take the ascending sequence']],tab:'capture',description:'Changes the legal table-card combinations.'},
    {key:'capturePileRule',label:'Capture-pile stealing',type:'select',options:[['none','Off'],['whole','Whole pile by matching its top'],['rankRuns','Top run of equal cards'],['topGroup','Top captured set'],['sequence','Whole pile within a sequence']],tab:'capture',description:'Captured piles become additional capture targets.'},
    {key:'stockTurn',label:'Play a face-up stock card after each hand card',type:'boolean',tab:'turn',description:'Resolve the revealed stock card before the turn passes.'},
    {key:'drawBeforePlay',label:'Draw before playing',type:'boolean',tab:'turn',description:'Draw privately at the start of each play while stock remains.'},
    {key:'repeatAfterCapture',label:'Continue capturing while stock remains',type:'boolean',tab:'turn',description:'After a capture, draw and play again; drawing the final stock card ends this privilege.'},
    {key:'stackJackCapture',label:'Jacks capture the central pile',type:'boolean',tab:'capture',description:'A jack clears any nonempty central pile.'},
    {key:'stackBonus',label:'Single-card pile bonus',type:'select',options:[['none','Off'],['pisti','Pişti: 10 / double-jack 20; no opening or final bonus'],['xeri','Xeri: 10 / double-jack 20']],tab:'score',description:'A matching capture of a single exposed card earns the bonus.'},
    {key:'specialCaptureCards',label:'Special rank-capture cards',type:'select',options:[['none','Off'],['shllaat','Shlla’at aces and jokers']],tab:'capture',description:'Jokers choose a rank; aces cannot take joker-protected sets.'},
    {key:'sequenceWrap',label:'Sequences continue from king to ace',type:'boolean',tab:'capture',description:'Use the ranks present in the chosen deck, skipping removed ranks.'},
    {key:'sequenceResponse',label:'Counter-capture responses',type:'select',options:[['none','Off'],['ronda','Ronda: 1 / 5 / 10'],['porrazo','Porrazo: initial match and two counters'],['cau','Cau: initial match and two counters with card payments']],tab:'turn',description:'The next player may counter a match of the previous trailed card.'},
    {key:'familyCalls',label:'Game-specific play protocol',type:'select',options:[['none','Off'],['mitaines','Mitaines calls and obligations'],['hockey','Hockey breakaways and goals'],['money','Money banks and purchases'],['laugh','Laugh and Lie Down elimination'],['ronda','Ronda declarations'],['cuarenta','Cuarenta declarations and live scores'],['porrazo','Porrazo declarations and final stock layout']],tab:'turn',description:'Enables the named protocol and its visible decisions.'}
  ];
  const CAPTURE_SCORE_PROFILES=['countCards','pisti','xeri','chineseTen','redFrog','mainMerah','shllaat','gharat','bellaDonnaThief','mitaines','hockey','money','laugh','ronda','cuarenta','porrazo','cau'];
  const captureFamilyEnabled=r=>r.tableMode==='stack'||['pairTen','sequence'].includes(r.capturePattern)||['whole','rankRuns','topGroup','sequence'].includes(r.capturePileRule)||!!r.stockTurn||!!r.drawBeforePlay||!!r.repeatAfterCapture||r.specialCaptureCards==='shllaat'||!!r.familyCalls&&r.familyCalls!=='none'||!!r.sequenceResponse&&r.sequenceResponse!=='none'||!!r.stackJackCapture||!!r.stackBonus&&r.stackBonus!=='none'||['pisti','xeri','chineseTen','mainMerah','shllaat','gharat','ronda','distinct'].includes(r.initialTableRule);
  const familyRanks=r=>[...new Set(makeDeck(r).filter(c=>c.suit!=='X').map(c=>c.rank))].sort((a,b)=>a-b);
  const familySpecial=c=>c.rank===1||c.suit==='X';
  const familyLast=a=>a[a.length-1];
  const familyEntry=(state,card)=>({id:`t${state.nextId++}`,type:'loose',card});
  const familySetGroups=cards=>Object.values(cards.reduce((groups,c)=>{(groups[c.rank]??=[]).push(c);return groups;},{}));
  const familyMoveKey=a=>JSON.stringify([a.kind,a.cardId||null,(a.cardIds||[]).slice().sort(),(a.targetIds||[]).slice().sort(),(a.pilePlayers||[]).slice().sort((x,y)=>x-y),a.pilePlayer??null,a.callSize??null,a.addTop??false,a.declare??null,a.playerIndex??null,a.purchaseCount??null,(a.moneyIds||[]).slice().sort(),(a.changeIds||[]).slice().sort(),a.source??null,a.accept??null]);
  function validateCaptureFamilyRules(r,issue){
    for(const descriptor of CAPTURE_RULE_OPTIONS)if(descriptor.type==='select'&&!descriptor.options.some(([value])=>value===r[descriptor.key]))issue('error','Invalid setting: '+descriptor.key+'.',[descriptor.key]);
    if(!captureFamilyEnabled(r))return;
    const familyKeys=CAPTURE_RULE_OPTIONS.filter(option=>r[option.key]!==DEFAULT_RULES[option.key]).map(option=>option.key);
    if(!familyKeys.length)familyKeys.push('initialTableRule');
    // These options have independent action/finish protocols. Reject the
    // undefined combination instead of dispatching past an enabled mechanic.
    const protocolKeys=['profileOpening','openingCapture','claimRule','endgameRule','orangeClaims','profileEconomy','dealsPerPlayer','dealSchedule','removeCourtsOnDeal','pluck','africanRules','extraAfterSweep','reverseObjective'];
    const protocolConflicts=protocolKeys.filter(key=>r[key]!==DEFAULT_RULES[key]);
    if(protocolConflicts.length)issue('error','The selected capture-family protocol cannot share these opening, turn or victory rules.',[...familyKeys,...protocolConflicts]);
    const policyKeys=['captureFromAnyHand','requireAllDirect','distinctCaptureRanks','allMatchingFaces','forcedSweep','rankCaptureCount'];
    const policyConflicts=policyKeys.filter(key=>r[key]!==DEFAULT_RULES[key]);
    if(policyConflicts.length)issue('error','These general capture policies are not defined for the selected capture-family protocol.',[...familyKeys,...policyConflicts]);
    const scoreKeys=['sameSuitBonus','largeCaptureBonus','previousCardBonus','identicalCaptureBonus','sweepSetupReward','doubleIdenticalSweep','sweepValue','completeSuitWin'];
    const scoreConflicts=scoreKeys.filter(key=>r[key]!==DEFAULT_RULES[key]);
    if(CAPTURE_SCORE_PROFILES.includes(r.scoreProfile))for(const key of ['sequenceScoring','completeRankBonus','haitianSetBonus','spadeScoring','sweepPoints'])if(r[key]!==DEFAULT_RULES[key])scoreConflicts.push(key);
    if(r.sweepPoints&&(r.familyCalls!=='none'||r.sequenceResponse!=='none'))scoreConflicts.push('sweepPoints');
    if(scoreConflicts.length)issue('error','The selected capture-family scoring does not combine with these additional bonus or victory rules.',['scoreProfile',...familyKeys,...scoreConflicts]);
    if(!['any','pisti','xeri','chineseTen','mainMerah','shllaat','gharat','ronda','distinct'].includes(r.initialTableRule))issue('error','Choose a capture-family opening restriction or an unrestricted initial table.',['initialTableRule',...familyKeys]);
    if(['pisti','gharat'].includes(r.initialTableRule)&&r.tableMode!=='stack')issue('error','Concealed opening cards require a central pile.',['initialTableRule','tableMode']);
    if(['hockey','money','porrazo'].includes(r.familyCalls)&&r.dealMode!=='batch')issue('error','This named turn protocol uses batch dealing.',['familyCalls','dealMode']);
    if(['ronda','distinct'].includes(r.initialTableRule)&&r.initialTableSize>new Set(makeDeck(r).map(card=>card.rank)).size)issue('error','The opening needs more distinct ranks than this deck contains.',['initialTableRule','initialTableSize','deckMode','deckCards']);
    if((r.capturePattern!=='standard'||r.tableMode==='stack'||r.specialCaptureCards!=='none')&&(r.customizeCardValues||r.contextualValues!=='none'||r.royalAces||r.royalBigLittle))issue('error','This capture pattern uses printed ranks rather than custom or contextual numerical values.',['capturePattern','tableMode','specialCaptureCards','customizeCardValues','contextualValues','royalAces','royalBigLittle']);
    if(r.builds)issue('error','These capture protocols require building to be disabled.',['builds',...CAPTURE_RULE_OPTIONS.filter(x=>r[x.key]!==DEFAULT_RULES[x.key]).map(x=>x.key)]);
    if(r.profileCapture&&r.profileCapture!=='standard')issue('error','The selected table-capture profiles cannot be combined.',['profileCapture','tableMode','capturePattern','capturePileRule','familyCalls']);
    if(r.seepRules)issue('error','Seep house rules cannot be combined with these capture protocols.',['seepRules','tableMode','capturePattern','capturePileRule','familyCalls']);
    if(r.multiHandCapture||r.handCardsPerTurn==='multiple'||r.actionsPerTurn==='multiple'||r.tableOnlyBuild||r.pileAccess!=='none')issue('error','Use the capture-family actions rather than the general multi-action/build-pile switches.',['multiHandCapture','handCardsPerTurn','actionsPerTurn','tableOnlyBuild','pileAccess']);
    if((r.handDeclaration&&r.handDeclaration!=='none')||r.cardPowers!=='none'||r.captureRule!=='match')issue('error','These capture protocols use their own capture and declaration actions.',['familyCalls','capturePattern','capturePileRule','handDeclaration','cardPowers','captureRule']);
    if(r.familyCalls==='money'&&(makeDeck(r).length!==52||makeDeck(r).some(c=>c.suit==='X')||r.initialTableSize!==0||r.handSize!==20))issue('error','Egyptian Money uses 52 ordinary cards, no initial floor cards and twenty hidden number cards per player.',['familyCalls','deckMode','deckCards','initialTableSize','handSize']);
    if((r.sequenceResponse!=='none'||['ronda','cuarenta','porrazo'].includes(r.familyCalls))&&(r.stockTurn||r.drawBeforePlay||r.repeatAfterCapture))issue('error','Sequence response and batch-declaration phases cannot combine with extra stock or draw actions.',['sequenceResponse','familyCalls','stockTurn','drawBeforePlay','repeatAfterCapture']);
    if(r.initialTableRule==='pisti'&&r.capturePileRule!=='none'||r.initialTableRule==='gharat'&&r.capturePileRule!=='rankRuns')issue('error','The concealed opening uses its matching complete-pile or top-run capture policy.',['initialTableRule','capturePileRule']);
    if(r.stockTurn&&(r.drawBeforePlay||r.repeatAfterCapture||r.dealMode!=='batch'))issue('error','A stock second action uses batch dealing without drawing or capture repetition.',['stockTurn','drawBeforePlay','repeatAfterCapture','dealMode']);
    if(r.stockTurn&&makeDeck(r).length-r.initialTableSize!==2*r.playerCount*r.handSize)issue('error','A stock second action needs exactly one undealt card for every starting hand card.',['stockTurn','deckMode','deckCards','initialTableSize','handSize','playerCount']);
    if(r.repeatAfterCapture&&!r.drawBeforePlay)issue('error','Capture repetition requires drawing before each play.',['repeatAfterCapture','drawBeforePlay']);
    if(r.tableMode==='stack'&&r.capturePattern!=='standard')issue('error','Complementary and sequence captures require separate table cards.',['tableMode','capturePattern']);
    if(r.capturePileRule==='rankRuns'&&r.tableMode!=='stack')issue('error','Top-run captures require the central-pile layout.',['capturePileRule','tableMode']);
    if(r.specialCaptureCards==='shllaat'&&!['none','topGroup'].includes(r.capturePileRule))issue('error','Shlla’at special cards support disabled pile access or top-set access.',['specialCaptureCards','capturePileRule']);
    if(r.capturePileRule==='rankRuns'&&r.stackJackCapture)issue('error','Equal-rank top-run captures and jack clearing use different central-pile rules.',['capturePileRule','stackJackCapture']);
    if(['mitaines','hockey','money','laugh'].includes(r.familyCalls)){const changed=['capturePattern','capturePileRule','specialCaptureCards','sequenceResponse','stockTurn','drawBeforePlay','repeatAfterCapture','stackBonus'].filter(key=>r[key]!==DEFAULT_RULES[key]);if(changed.length)issue('error','The selected play protocol cannot combine these independent turn or capture modules.',['familyCalls',...changed]);}
    if(['hockey','money','laugh'].includes(r.familyCalls)&&r.stackJackCapture)issue('error','This play protocol does not use jack pile-clearing.',['familyCalls','stackJackCapture']);
    if(r.familyCalls==='laugh'&&r.tableMode!=='spread')issue('error','Laugh and Lie Down requires separate floor cards.',['familyCalls','tableMode']);
    if(r.capturePileRule==='topGroup'&&r.specialCaptureCards!=='shllaat')issue('error','Captured-set access requires Shlla’at special-card rules.',['capturePileRule','specialCaptureCards']);
    if(r.specialCaptureCards==='shllaat'&&(r.tableMode!=='spread'||r.capturePattern!=='standard'))issue('error','Shlla’at special cards require a spread matching table.',['specialCaptureCards','tableMode','capturePattern']);
    if(r.capturePileRule==='sequence'&&r.capturePattern!=='sequence')issue('error','Sequence pile stealing requires sequence captures.',['capturePileRule','capturePattern']);
    if(r.sequenceResponse!=='none'&&r.capturePattern!=='sequence')issue('error','Counter-capture responses require sequence captures.',['sequenceResponse','capturePattern']);
    if(r.stackBonus!=='none'&&r.tableMode!=='stack')issue('error','Single-card pile bonuses require the central-pile layout.',['stackBonus','tableMode']);
    if(r.stackJackCapture&&r.tableMode!=='stack')issue('error','The stack-jack rule requires a central pile.',['stackJackCapture','tableMode']);
    const stackCalls=['mitaines','hockey','money'];
    if(stackCalls.includes(r.familyCalls)&&r.tableMode!=='stack')issue('error','This play protocol requires a central pile.',['familyCalls','tableMode']);
    if(['ronda','cuarenta','porrazo'].includes(r.familyCalls)&&r.capturePattern!=='sequence')issue('error','This play protocol requires sequence captures.',['familyCalls','capturePattern']);
    if(['hockey','money'].includes(r.familyCalls)&&r.playerCount!==2)issue('error','This play protocol is defined for two players.',['familyCalls','playerCount']);
    if(r.familyCalls==='laugh'&&(r.playerCount!==5||r.handSize!==8||r.initialTableSize!==12||makeDeck(r).length!==52))issue('error','The implemented Laugh and Lie Down reconstruction uses five players, eight cards each and twelve on the table.',['familyCalls','playerCount','handSize','initialTableSize','deckMode']);
    if(r.familyCalls==='mitaines'&&!(r.playerCount===2||r.playerCount===3||r.playerCount===4&&r.teamMode==='pairs'))issue('error','Mitaines supports two or three individuals or four players in pairs.',['familyCalls','playerCount','teamMode']);
    if(r.familyCalls==='cuarenta'&&!(r.playerCount===2||r.playerCount===4&&r.teamMode==='pairs'))issue('error','Cuarenta supports two players or four in partnerships.',['familyCalls','playerCount','teamMode']);
    if(r.capturePattern==='pairTen'&&(r.customizeCardValues||r.royalAces||r.royalBigLittle))issue('error','Pair-to-ten captures use printed ranks and cannot use custom or Royal card values.',['capturePattern','customizeCardValues','royalAces','royalBigLittle']);
  }
  function familyCardPoints(card,rules){
    const red=redSuit(card),p=rules.scoreProfile,key=cardKey(card);
    if(p==='countCards'||p==='cau')return 1;
    if(p==='pisti')return (card.rank===1||card.rank===11?1:0)+(key==='C2'?2:0)+(key==='D10'?3:0);
    if(p==='xeri')return (card.rank===1||card.rank>=10?1:0)+(key==='C2'||key==='D10'?1:0);
    if(p==='chineseTen'||p==='mainMerah')return red?(card.rank===1?20:card.rank>=9?10:card.rank):(p==='chineseTen'&&card.rank===1?(card.suit==='S'&&rules.playerCount>=3?30:card.suit==='C'&&rules.playerCount===4?40:0):0);
    if(p==='redFrog')return red?0:card.rank===1?(card.suit==='S'?50:0):Math.min(card.rank,10);
    if(p==='shllaat')return card.suit==='X'?50:card.rank===1?25:card.rank===11?2:1;
    if(p==='gharat')return card.rank===1?20:card.rank>=11?10:5;
    if(p==='bellaDonnaThief')return red?(card.rank===1||card.rank>=10?2:1):0;
    if(p==='mitaines')return key==='D10'?50:0;
    return 0;
  }
  function familyScoreHand(state){
    const sides=scoringSides(state),p=state.rules.scoreProfile,counts=sides.map(s=>s.captured.length),best=Math.max(...counts),winners=counts.filter(n=>n===best).length;
    return sides.map((side,i)=>{
      const cardPoints=side.captured.reduce((sum,c)=>sum+cardPointsForFamily(c,state.rules)+(p==='bellaDonnaThief'?(state.family?.cardBonuses?.[c.id]||0):0),0),events=side.members.reduce((sum,seat)=>sum+(state.family?.bonus?.[seat]||0),0);
      let majority=(p==='pisti'||p==='xeri')&&counts[i]===best&&winners===1?3:0,adjustment=0;
      if(p==='chineseTen')adjustment=-({2:105,3:80,4:70}[state.rules.playerCount]||0);
      if(p==='ronda')majority=Math.max(0,counts[i]-(sides.length===3?13:20));
      if(p==='porrazo')majority=counts[i]===best&&winners===1?best-Math.max(...counts.filter((_,j)=>j!==i)):0;
      if(p==='cuarenta'){
        if(best>=20){if(counts[i]>=20&&(counts[i]>20||winners===1||!side.members.includes(state.dealer)))majority=6+2*Math.ceil(Math.max(0,counts[i]-20)/2);}
        else if(counts[i]===best&&(winners===1||!side.members.includes(state.dealer)))majority=2;
      }
      if(p==='laugh')adjustment=-6-(side.members.includes(state.dealer)?1:0)+(state.family?.lastIn!=null&&side.members.includes(state.family.lastIn)?5:0);
      const earned=p==='laugh'?counts[i]/2:cardPoints;
      return {cardPoints:earned,events,majority,adjustment,total:earned+events+majority+adjustment,cardCount:counts[i],sweepCount:side.sweeps};
    });
  }
  const cardPointsForFamily=(card,rules)=>{
    const key=cardOverrideKey(card,rules.cardPointOverrides);
    return rules.customizeCardPoints&&key!==null?rules.cardPointOverrides[key]:familyCardPoints(card,rules);
  };
  function familyScoreCategories(r){
    return [['cardPoints',r.scoreProfile==='laugh'?'Captured pairs':'Captured card points'],['events','Play and declaration bonuses'],['majority','Card-count bonus'],['adjustment',r.scoreProfile==='chineseTen'?'Break-even deduction':r.scoreProfile==='laugh'?'Stake / last-player adjustment':'Adjustments'],['total','This hand (total)']];
  }
  function familyOpeningValid(state){
    const r=state.rules,cards=state.table.map(e=>e.card),groups=familySetGroups(cards),kind=r.initialTableRule;
    if(kind==='xeri')return familyLast(cards)?.rank!==11&&(cards.length<2||familyLast(cards).rank!==cards[cards.length-2].rank);
    if(kind==='mainMerah')return !groups.some(g=>[5,10,11,12,13].includes(g[0].rank)&&g.length>=3)&&![[1,9],[2,8],[3,7],[4,6]].some(pair=>cards.filter(c=>pair.includes(c.rank)).length>=5);
    if(kind==='shllaat')return !cards.some(familySpecial)&&!state.players.some(p=>p.hand.filter(familySpecial).length>=3||familySetGroups(p.hand.filter(c=>!familySpecial(c))).some(g=>g.length>=3))&&!groups.some(g=>g.length>=3);
    if(kind==='ronda'||kind==='distinct'){
      if(groups.some(g=>g.length>1))return false;
      const ranks=familyRanks(r),idx=cards.map(c=>ranks.indexOf(c.rank)).sort((a,b)=>a-b);
      return kind!=='ronda'||idx.some((n,i)=>i&&n!==idx[i-1]+1);
    }
    return true;
  }
  function familyAdjustOpening(state,random){
    const kind=state.rules.initialTableRule;
    if(kind==='xeri'){
      for(let attempt=0;attempt<2048&&!familyOpeningValid(state);attempt++){
        state.stock=shuffle([...state.stock,...state.table.map(e=>e.card)],random);state.table=[];
        for(let i=0;i<state.rules.initialTableSize;i++)state.table.push(familyEntry(state,state.stock.pop()));
      }
      return familyOpeningValid(state);
    }
    if(kind==='ronda'||kind==='distinct'){
      // Keep accepted cards and all dealt hands. Replace only a duplicate,
      // or the last card of a forbidden four-card ascending sequence.
      const original=state.table.map(e=>e.card);state.table=[];
      let tries=0;
      for(let i=0;i<original.length;i++){
        let candidate=original[i];
        for(;;){
          const duplicate=state.table.some(e=>e.card.rank===candidate.rank),ranks=familyRanks(state.rules),indices=[...state.table.map(e=>ranks.indexOf(e.card.rank)),ranks.indexOf(candidate.rank)].sort((a,b)=>a-b),sequence=kind==='ronda'&&indices.length===4&&indices.every((v,j)=>!j||v===indices[j-1]+1);
          if(!duplicate&&!sequence){state.table.push(familyEntry(state,candidate));break;}
          if(++tries>2048)return false;
          state.stock=shuffle([...state.stock,candidate],random);candidate=state.stock.pop();
        }
      }
    }
    if(kind==='shllaat'){
      const initial=state.table.map(e=>e.card);
      if(initial.filter(familySpecial).length>=3||familySetGroups(initial.filter(c=>!familySpecial(c))).some(g=>g.length>=3)||state.players.some(p=>p.hand.filter(familySpecial).length>=3||familySetGroups(p.hand.filter(c=>!familySpecial(c))).some(g=>g.length>=3)))return false;
      for(let i=0;i<state.table.length;i++){
        let card=state.table[i].card,tries=0;
        while(familySpecial(card)){
          if(++tries>256||!state.stock.length)return false;
          const index=Math.floor(random()*Math.max(1,state.stock.length-1));state.stock.splice(index,0,card);card=state.stock.pop();
        }
        state.table[i]=familyEntry(state,card);
      }
    }
    return true;
  }

  function beginCaptureFamily(state,random){
    const r=state.rules,n=state.players.length;
    state.family={bonus:Array(n).fill(0),stage:'play',hiddenCapturedIds:Array.from({length:n},()=>[]),captureSets:Array.from({length:n},()=>[]),batch:0};
    state.stockCard=null;state.knownStockBottom=null;state.hiddenTable=[];
    if(r.familyCalls==='money'){beginMoney(state,random);return;}
    for(let attempt=0;attempt<2048;attempt++){
      state.table=[];state.hiddenTable=[];for(const p of state.players)p.hand=[];
      if(attempt)state.stock=shuffle(makeDeck(r),random);
      if(r.initialTableRule==='pisti'){
        let i=state.stock.findIndex(c=>c.rank!==11);
        if(i>0)[state.stock[0],state.stock[i]]=[state.stock[i],state.stock[0]];
        state.knownStockBottom=state.stock[0];
      }
      for(let i=0;i<r.initialTableSize&&state.stock.length;i++)state.table.push(familyEntry(state,state.stock.pop()));
      familyDealBatch(state,true);
      if(!familyAdjustOpening(state,random)||!familyOpeningValid(state))continue;
      if(r.initialTableRule==='pisti'){
        let shown=1;
        while(shown<state.table.length&&state.table[state.table.length-shown].card.rank===11)shown++;
        if(state.table.every(e=>e.card.rank===11))continue;
        // Turn up cards from the original top until a non-jack is exposed.
        const visible=state.table.splice(-shown).reverse();state.hiddenTable=state.table;state.table=visible;
      }
      if(r.initialTableRule==='gharat')state.hiddenTable=state.table.splice(0,Math.max(0,state.table.length-1));
      break;
    }
    if(!state.players.some(p=>p.hand.length)||!familyOpeningValid(state))throw Error('The supplied shuffle could not produce a legal opening.');
    if(r.initialTableRule==='chineseTen'){
      const groups=familySetGroups(state.table.map(e=>e.card));
      state.family.tripleRanks=groups.filter(g=>g.length===3&&[5,10,11,12,13].includes(g[0].rank)).map(g=>g[0].rank);
      if(groups.length===1&&groups[0].length===4&&[5,10,11,12,13].includes(groups[0][0].rank)){
        state.players[state.dealer].captured.push(...state.table.map(e=>e.card));state.table=[];state.lastCapture=state.dealer;
      }
    }
    if(r.familyCalls==='mitaines')state.family.initialCallPoints=familySetGroups(state.table.map(e=>e.card)).reduce((sum,g)=>sum+(g.length>=2?mitainesValue(g.length,g[0].rank):0),0);
    if(r.familyCalls==='laugh'){
      for(const group of familySetGroups(state.table.map(e=>e.card)))if(group.length===4){state.players[state.dealer].captured.push(...group);const ids=new Set(group.map(c=>c.id));state.table=state.table.filter(e=>!ids.has(e.card.id));}
      state.family.laidDown=Array(n).fill(false);state.family.stage='laughForeplay';state.family.foreplaySeats=state.players.map((_,i)=>seatAfter(r,state.dealer,i+1));state.family.resumeTurn=state.turn;state.turn=state.family.foreplaySeats[0];
    }
    if(r.initialTableRule==='mainMerah')state.turn=state.dealer;
    familyBeginDeclarations(state);
    familyPrepareTurn(state);
  }
  function familyDealBatch(state,initial=false){
    const r=state.rules,n=state.players.length;
    let handSize=r.handSize;
    if(r.familyCalls==='hockey')handSize=state.stock.length===12?6:state.round>3?4:r.handSize;
    let count=r.dealMode==='full'?state.stock.length:Math.min(state.stock.length,n*handSize);
    if(r.familyCalls==='porrazo')count=Math.min(n*handSize,Math.max(0,state.stock.length-4));
    if(r.remainderMode==='table')count-=count%n;
    for(let j=0;j<count;j++)state.players[seatAfter(r,state.dealer,j%n+1)].hand.push(state.stock.pop());
    if(r.remainderMode==='table'&&state.stock.length<n)while(state.stock.length)state.table.push(familyEntry(state,state.stock.pop()));
    if(r.familyCalls==='porrazo'&&state.stock.length>4&&state.stock.length<4+n*handSize){while(state.stock.length>4)state.table.push(familyEntry(state,state.stock.pop()));}
    if(state.knownStockBottom&&!state.stock.some(c=>c.id===state.knownStockBottom.id))state.knownStockBottom=null;
    state.family.batch++;
    if(!initial){state.previousPlay=null;state.turn=seatAfter(r,state.dealer);familyBeginDeclarations(state);}
  }
  function familyPrepareTurn(state){
    if(state.phase!=='playing'||state.family?.stage!=='play'||state.stockCard)return;
    if(state.rules.drawBeforePlay&&state.stock.length){const card=state.stock.pop();state.players[state.turn].hand.push(card);if(state.knownStockBottom?.id===card.id)state.knownStockBottom=null;state.family.drawnThisTurn=true;}
  }
  function familySubsets(items,visit){
    const chosen=[];
    function walk(i){if(i===items.length){if(chosen.length)visit(chosen.slice());return;}walk(i+1);chosen.push(items[i]);walk(i+1);chosen.pop();}
    walk(0);
  }
  function familySums(table,target){
    const candidates=table.filter(e=>e.type==='loose'&&e.card.rank<=10&&e.card.rank<=target),out=[];
    function walk(i,sum,chosen){if(sum===target){if(chosen.length)out.push(chosen);return;}for(let j=i;j<candidates.length;j++)if(sum+candidates[j].card.rank<=target)walk(j+1,sum+candidates[j].card.rank,[...chosen,candidates[j]]);}
    walk(0,0,[]);return out;
  }
  function familyCaptureOutcomes(state,card,fromStock=false){
    const r=state.rules,seat=state.turn,table=state.table,top=familyLast(table),out=[];
    const offer=(selected=[],piles=[],extra={})=>{
      const kind=fromStock?'stockCapture':!selected.length&&piles.length?'steal':'capture';
      out.push({action:{kind,...(!fromStock?{cardId:card.id}:{}),targetIds:selected.map(e=>e.id),...(piles.length?{pilePlayers:piles}:{}),label:extra.label||`Capture with ${cardName(card)}${piles.length?' · pile '+piles.map(p=>p+1).join(', '):''}`},card,selected,piles,...extra});
    };
    if(r.specialCaptureCards==='shllaat'){
      const rankOptions=familySpecial(card)?[...new Set([...table.filter(e=>!familySpecial(e.card)).map(e=>e.card.rank),...state.players.flatMap((p,i)=>i===seat?[]:state.family.captureSets[i].slice(-1).map(g=>g.rank))])]:[card.rank];
      for(const rank of rankOptions){
        const candidates=table.filter(e=>!familySpecial(card)?e.card.rank===rank||familySpecial(e.card):!familySpecial(e.card)&&e.card.rank===rank).map(e=>({entry:e}));
        for(let i=0;i<state.players.length;i++)if(r.capturePileRule==='topGroup'&&i!==seat){const group=familyLast(state.family.captureSets[i]);if(group?.rank===rank&&!(card.rank===1&&state.players[i].captured.some(c=>c.suit==='X'&&group.cardIds.includes(c.id))))candidates.push({pile:i});}
        familySubsets(candidates,items=>offer(items.filter(x=>x.entry).map(x=>x.entry),items.filter(x=>x.pile!=null).map(x=>x.pile),{setRank:rank}));
      }
      return out;
    }
    if(r.capturePileRule==='rankRuns'){
      if(top&&top.card.rank===card.rank){const selected=[];for(let i=table.length-1;i>=0&&table[i].card.rank===card.rank;i--)selected.unshift(table[i]);offer(selected,[],{rankRun:true});}
      for(let i=0;i<state.players.length;i++)if(familyLast(state.players[i].captured)?.rank===card.rank)offer([],[i],{rankRun:true});
      return out;
    }
    if(r.tableMode==='stack'){
      if(top&&(top.card.rank===card.rank||r.stackJackCapture&&card.rank===11))offer(table.slice(),[],{stack:true});
    }else if(r.capturePattern==='pairTen'){
      const matching=table.filter(e=>card.rank<10?card.rank+e.card.rank===10:e.card.rank===card.rank);
      if(state.family.tripleRanks?.includes(card.rank)&&matching.length===3)offer(matching);
      else for(const e of matching)offer([e]);
    }else if(r.capturePattern==='sequence'){familySequenceOutcomes(state,card,offer);}
    else{
      const direct=table.filter(e=>e.card.rank===card.rank),plainValues=!r.customizeCardValues&&r.contextualValues==='none'&&!r.royal&&!r.royalAces&&!r.royalBigLittle;
      if(!r.additiveCapture&&plainValues){if(r.directCapture){if(r.captureGroups==='one')for(const e of direct)offer([e]);else familySubsets(direct,s=>offer(s));}}
      else if(r.captureGroups==='one'&&plainValues){
        if(r.directCapture)for(const e of direct)offer([e]);
        if(r.additiveCapture&&card.rank<=10&&!(r.directPriority&&direct.length))for(const selected of familySums(table,card.rank))if(selected.length>1)offer(selected);
      }else for(const move of rawCaptureMoves(state,card)){
        const selected=table.filter(e=>move.targetIds.includes(e.id));
        if(describeCapture(selected,card,r,table).ok&&!(r.directPriority&&direct.length&&!selected.some(e=>direct.includes(e))))offer(selected);
      }
    }
    if(r.capturePileRule==='whole')for(let i=0;i<state.players.length;i++)if(i!==seat&&familyLast(state.players[i].captured)?.rank===card.rank)offer([],[i]);
    return out;
  }
  function familyOutcomes(state,cardId){
    if(!state||state.phase!=='playing'||!captureFamilyEnabled(state.rules))return [];
    if(state.rules.familyCalls==='money')return moneyOutcomes(state);
    if(state.family?.stage!=='play')return familyPhaseOutcomes(state);
    if(state.rules.familyCalls==='laugh')return laughOutcomes(state,cardId);
    const out=[];
    if(state.rules.familyCalls==='ronda')for(const d of state.family.declarations||[])if(d.seat!==state.turn&&!sameSide(state.rules,d.seat,state.turn)&&d.size>0&&!d.revealed&&!d.penalized)out.push({action:{kind:'familyChallenge',playerIndex:d.seat,targetIds:[],label:'Challenge '+state.players[d.seat].name+'’s declaration (a wrong challenge loses the game)'},phaseAction:true,priority:-100});
    const hand=state.stockCard?[state.stockCard]:state.players[state.turn].hand.filter(c=>!cardId||c.id===cardId);
    for(const card of hand){
      if(state.rules.familyCalls==='mitaines'){out.push(...mitainesOutcomes(state,card));continue;}
      if(state.rules.familyCalls==='hockey'){out.push({action:{kind:'trail',cardId:card.id,targetIds:[],label:`Play ${cardName(card)}`},card,selected:[],piles:[],hockey:true});continue;}
      let captures=familyCaptureOutcomes(state,card,!!state.stockCard);
      if(state.rules.captureExtent==='maximal'||state.rules.captureExtent==='maximum'){const all=captures;captures=all.filter(o=>!all.some(other=>other!==o&&other.piles.length===o.piles.length&&other.selected.length>o.selected.length&&(state.rules.captureExtent==='maximum'||o.selected.every(e=>other.selected.includes(e)))));}
      out.push(...captures);
      const forced=state.rules.forcedCapture;
      const compulsory=forced==='all'||forced==='faces'&&card.rank>=11||forced==='direct'&&captures.some(o=>o.selected.some(e=>e.card.rank===card.rank)||o.piles.length);
      const inPlace=state.rules.familyCalls==='porrazo'&&card.rank<=4&&state.table.length+1===card.rank;
      if(!captures.length||!compulsory||inPlace)out.push({action:{kind:state.stockCard?'stockTrail':'trail',...(!state.stockCard?{cardId:card.id}:{}),targetIds:[],label:`${inPlace?'Play in place: ':state.stockCard?'Trail revealed ': 'Trail '}${cardName(card)}`},card,selected:[],piles:[],inPlace});
    }
    return out;
  }
  function familyActions(state,cardId){return familyOutcomes(state,cardId).map(o=>o.action);}
  function validateFamilyAction(state,action){
    const key=familyMoveKey(action),outcome=familyOutcomes(state,action.cardId).find(o=>familyMoveKey(o.action)===key);
    if(!outcome)return {ok:false,reason:state.stockCard?'Resolve the revealed stock card using one of the legal stock actions.':'Choose a legal action for the current capture protocol and phase.'};
    return {ok:true,...outcome,remainingTable:state.table.filter(e=>!outcome.selected?.some(s=>s.id===e.id))};
  }
  function familyFinish(state,forcedWinner=null){
    const r=state.rules;
    if(state.hiddenTable?.length){state.table.unshift(...state.hiddenTable);state.hiddenTable=[];}
    if(r.familyCalls==='laugh'){
      const live=state.players.flatMap((p,i)=>p.hand.length?[i]:[]);state.family.lastIn=live.length===1?live[0]:state.family.lastIn;
      for(const p of state.players){state.players[state.dealer].captured.push(...p.hand);p.hand=[];}
    }
    const recipient=r.residueOwner==='none'?null:r.residueOwner==='lastActor'?state.lastActor:r.residueOwner==='dealer'?state.dealer:state.lastCapture;
    if(state.table.length){const residue=state.table.flatMap(cardsInElement);if(recipient!=null)state.players[recipient].captured.push(...residue);else state.unclaimed.push(...residue);state.table=[];}
    const totals=CAPTURE_SCORE_PROFILES.includes(r.scoreProfile)?familyScoreHand(state):scoreHand(state),sides=scoringSides(state),scores=sides.map((s,i)=>s.score+totals[i].total),best=Math.max(...scores),leaders=scores.flatMap((v,i)=>v===best?[i]:[]);
    for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(r,i)];
    let reached=r.matchDeals?state.round>=r.matchDeals:scores.some(s=>s>=r.winningScore),winner=forcedWinner??(reached&&leaders.length===1?leaders[0]:null);
    if(r.familyCalls==='hockey'){
      reached=state.round>=3&&(leaders.length===1||state.round>=4);
      if(!reached)winner=null;
    }
    state.phase=forcedWinner!=null||reached&&(r.matchDeals||winner!=null)?'gameOver':'roundOver';
    state.result={points:totals,scores,winner,finishedRound:state.round,categories:scoreCategories(r),...(state.players.length>2?{sides:sides.map(({id,members,name})=>({id,members,name}))}:{})};
    state.family.stage='finished';
  }
  function familyImmediateWin(state,seat){
    const totals=familyScoreHand(state),sides=scoringSides(state),scores=sides.map((s,i)=>s.score+totals[i].events);
    for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(state.rules,i)];
    state.phase='gameOver';state.family.stage='finished';
    state.result={points:totals.map(p=>({...p,total:p.events})),scores,winner:sideFor(state.rules,seat),finishedRound:state.round,categories:scoreCategories(state.rules),sides:sides.map(({id,members,name})=>({id,members,name})),immediate:true};
  }
  function familyAddBonus(state,seat,points){
    state.family.bonus[seat]+=points;
    if(['ronda','cuarenta','porrazo'].includes(state.rules.familyCalls)){
      const members=scoringSides(state)[sideFor(state.rules,seat)].members,score=state.players[seat].score+members.reduce((sum,i)=>sum+state.family.bonus[i],0);
      if(score>=state.rules.winningScore)familyImmediateWin(state,seat);
    }
  }
  function familyCompleteTurn(state,seat,captured){
    if(state.phase!=='playing')return;
    if(completeOpeningTurn(state,seat))return;
    const r=state.rules;
    if(r.stockTurn&&!state.stockCard&&state.family.lastWasStock!==true&&state.stock.length){state.stockCard=state.stock.pop();if(state.knownStockBottom?.id===state.stockCard.id)state.knownStockBottom=null;state.family.stage='play';return;}
    state.family.lastWasStock=false;
    if(useCustomReplenishment(state)){if(getReplenishment(r).when==='turn')replenishHands(state,seat);}
    else if(r.dealMode==='draw'&&!r.drawBeforePlay&&state.stock.length&&state.players[seat].hand.length<r.handSize){const card=state.stock.pop();state.players[seat].hand.push(card);if(state.knownStockBottom?.id===card.id)state.knownStockBottom=null;}
    const repeat=r.repeatAfterCapture&&captured&&state.stock.length>0;
    state.turn=repeat?seat:seatAfter(r,seat);
    if(state.players.every(p=>!p.hand.length)){
      familyEndDeclarations(state);
      if(state.phase!=='playing')return;
      if(state.stock.length&&!r.stockTurn&&(!useCustomReplenishment(state)||getReplenishment(r).when==='empty')){
        if(useCustomReplenishment(state)){replenishHands(state);if(state.players.every(p=>!p.hand.length)){familyFinish(state);return;}}
        else familyDealBatch(state);
      }
      else {familyFinish(state);return;}
    }
    for(let i=0;i<state.players.length&&!state.players[state.turn].hand.length;i++)state.turn=seatAfter(r,state.turn);
    familyPrepareTurn(state);
  }
  function familyTakePiles(state,piles,mode){
    const taken=[];
    for(const seat of piles){
      const p=state.players[seat];let count=p.captured.length;
      if(mode==='rankRuns'){const rank=familyLast(p.captured)?.rank;count=0;for(let i=p.captured.length-1;i>=0&&p.captured[i].rank===rank;i--)count++;}
      if(mode==='topGroup'){const group=state.family.captureSets[seat].pop();count=group?.cardIds.length||0;}
      taken.push(...p.captured.splice(p.captured.length-count,count));
    }
    return taken;
  }
  function familyStoreCapture(state,seat,cards,played,setRank){
    const player=state.players[seat];
    if(state.rules.specialCaptureCards==='shllaat'){
      const rank=setRank||played.rank,normal=cards.filter(c=>c.rank===rank&&!familySpecial(c)),special=cards.filter(c=>!normal.includes(c));
      const arranged=normal.length>1?[normal[0],...special,...normal.slice(1)]:[...special,...normal];
      player.captured.push(...arranged);
      const previous=familyLast(state.family.captureSets[seat]);
      if(previous?.rank===rank)previous.cardIds.push(...arranged.map(c=>c.id));else state.family.captureSets[seat].push({rank,cardIds:arranged.map(c=>c.id)});
    }else player.captured.push(...cards.filter(c=>c.id!==played.id),played);
  }
  function applyFamilyAction(state,action){
    const checked=validateFamilyAction(state,action);if(!checked.ok)return checked;
    if(checked.phaseAction)return applyFamilyPhase(state,checked);
    if(state.rules.familyCalls==='money')return applyMoney(state,checked);
    if(state.rules.familyCalls==='laugh')return applyLaugh(state,checked);
    const seat=state.turn,player=state.players[seat],card=checked.card,r=state.rules,fromStock=!!state.stockCard;
    if(!fromStock)player.hand=player.hand.filter(c=>c.id!==card.id);else {state.stockCard=null;state.family.lastWasStock=true;}
    let captured=checked.selected.length>0||checked.piles.length>0,description=checked.action.label+'.';
    if(checked.mitaines)return applyMitainesPlay(state,checked,seat);
    if(checked.hockey){
      const top=familyLast(state.table),match=top?.card.rank===card.rank,previous=state.family.breakaway;
      if(card.rank===11)state.family.breakaway=seat;
      else if(match){if(previous===seat){familyAddBonus(state,seat,1);state.family.breakaway=null;description='Goal for '+player.name+'!';}else state.family.breakaway=seat;}
      else if(previous===seat)state.family.breakaway=null;
      state.table.push(familyEntry(state,card));
      if(state.round>3&&state.family.bonus[seat]>0){state.lastAction=description;familyImmediateWin(state,seat);return {ok:true,description};}
    }else if(captured){
      if(r.sequenceResponse!=='none'&&familyShouldRespond(state,checked))return startFamilyResponse(state,checked,seat);
      const top=familyLast(state.table),initialCount=state.table.length+(state.hiddenTable?.length||0);
      state.table=checked.remainingTable;
      let cards;
      if(r.capturePileRule==='sequence'&&checked.sequenceOrder){cards=[];for(const item of checked.sequenceOrder.slice().reverse())cards.push(...(item.entry?cardsInElement(item.entry):familyTakePiles(state,[item.pile],'whole')));cards.push(card);}
      else cards=[...checked.selected.flatMap(cardsInElement),...familyTakePiles(state,checked.piles,r.capturePileRule),card];
      if((r.initialTableRule==='pisti'||state.rules.openingSequence!=null&&r.tableMode==='stack'&&!checked.rankRun)&&state.hiddenTable.length){const hidden=state.hiddenTable.flatMap(cardsInElement);cards.unshift(...hidden);state.family.hiddenCapturedIds[seat].push(...hidden.map(c=>c.id));state.hiddenTable=[];}
      if(checked.rankRun&&state.table.length===0)while(state.hiddenTable.length){const reveal=state.hiddenTable.pop();if(reveal.card.rank===card.rank)cards.unshift(reveal.card);else {state.table.push(reveal);break;}}
      familyStoreCapture(state,seat,cards,card,checked.setRank);state.lastCapture=seat;
      if(r.sequenceResponse==='cau')familySettleDebts(state);
      const final=!hasPlayableStock(state)&&!state.stockCard&&state.players.every(p=>!p.hand.length);
      if(r.stackBonus!=='none'&&initialCount===1&&top.card.rank===card.rank&&!(r.stackBonus==='pisti'&&(state.moveNumber===0||final)))familyAddBonus(state,seat,card.rank===11?20:10);
      if(r.scoreProfile==='bellaDonnaThief'&&checked.selected.length){const fixxa=state.previousPlay?.kind==='trail'&&checked.selected.some(e=>e.card.id===state.previousPlay.cardId),stoppa=state.table.length===0;const bonus=Number(fixxa)+Number(stoppa);for(const won of cards)(state.family.cardBonuses??={})[won.id]=(state.family.cardBonuses?.[won.id]||0)+bonus;}
      familySequenceBonus(state,checked,seat,final);
      if(state.table.length===0&&r.sweepPoints>0&&!CAPTURE_SCORE_PROFILES.includes(r.scoreProfile)&&sweepEligible(state,card,checked.selected))recordSweep(state,seat);
    }else{
      state.table.push(familyEntry(state,card));
      if(checked.inPlace)familyAddBonus(state,seat,card.rank);
    }
    if(state.phase==='playing')familyRecordDeclaredPlay(state,seat,card);
    state.previousPlay={playerIndex:seat,cardId:card.id,rank:card.rank,kind:captured?'capture':'trail'};state.lastActor=seat;state.moveNumber++;
    state.lastAction=description;state.log.push(description);if(state.log.length>35)state.log.shift();
    if(state.phase==='playing')familyCompleteTurn(state,seat,captured);
    return {ok:true,description};
  }
  function familyMoveScore(state,move){
    const o=familyOutcomes(state,move.cardId).find(o=>familyMoveKey(o.action)===familyMoveKey(move));if(!o)return -1e9;
    return familyOutcomeScore(state,o);
  }
  function familyOutcomeScore(state,o){
    const move=o.action;
    if(o.phaseAction||o.money)return o.priority||0;
    if(move.kind==='laughDown')return -100;
    if(move.kind==='laughSet')return 10;
    const selected=o.selected||[],piles=o.piles||[],cards=[...selected.flatMap(cardsInElement),...piles.flatMap(i=>state.players[i].captured),...(o.card?[o.card]:[])];
    let score=cards.reduce((sum,c)=>sum+.1+cardPointsForFamily(c,state.rules),0)+selected.length+piles.reduce((s,i)=>s+state.players[i].captured.length*.7,0);
    if(move.kind==='trail'||move.kind==='stockTrail')score=-.1-(o.card?cardPointsForFamily(o.card,state.rules)*.5:0)+(o.inPlace?o.card.rank:0);
    if(o.mitaines)score+=o.award||o.callSize&&mitainesValue(o.callSize,o.card.rank)*.15||0;
    if(o.hockey){const top=familyLast(state.table),match=top?.card.rank===o.card.rank;score=state.family.breakaway===state.turn&&match&&o.card.rank!==11?100:match||o.card.rank===11?10:0;}
    return score;
  }
  function familyStatus(state,viewer=0){
    if(!captureFamilyEnabled(state.rules))return null;
    if(state.stockCard)return {title:'Revealed stock card',message:'Resolve '+cardName(state.stockCard)+' before the turn passes.',handSelectable:false,tableSelectable:true};
    const f=state.family||{};
    if(f.response)return {title:'Counter-capture response',message:'Play another '+({1:'A',11:'J',12:'Q',13:'K'}[f.response.rank]||f.response.rank)+' or pass the response.',handSelectable:true,tableSelectable:false};
    if(f.stage==='rondaReview')return {title:'Winning declaration',message:'Accept the announced winning points or challenge before they are awarded. An incorrect challenge loses the game.',handSelectable:false,tableSelectable:false};
    if(f.stage==='laughForeplay')return {title:'Opening pair claims',message:'Bank eligible prials or four of a kind, then finish checking your hand.',handSelectable:false,tableSelectable:false};
    if(f.stage==='declarations')return {title:'Declarations',message:'Make a declaration before playing this batch.',handSelectable:false,tableSelectable:false};
    if(f.stage==='tendido')return {title:'Final stock layout',message:'The final four stock cards are laid out and scored before play.',handSelectable:false,tableSelectable:false};
    if(f.call)return {details:[{label:'Called rank',value:String({1:'A',11:'J',12:'Q',13:'K'}[f.call.rank]||f.call.rank)},{label:'Still required',value:String(f.call.remaining)}],title:'Called '+({2:'mitten',3:'glove',4:'sock'}[f.call.size]),message:state.players[f.call.owner].name+' must complete the call unless it is stolen.',handSelectable:true,tableSelectable:false};
    if(state.rules.familyCalls==='money')return {details:[...state.players.map((p,i)=>({label:p.name+' · bank',value:(f.banks?.[i]||[]).map(c=>cardName(c)+' = '+moneyValue(c)).join(', ')||'Empty'})),{label:'Floor money',value:(f.floorBank||[]).map(c=>cardName(c)+' = '+moneyValue(c)).join(', ')||'None'},{label:'Hidden play stacks',value:state.players.map(p=>p.name+': '+p.hand.length).join(' · ')}],title:'Money',message:'Turn over the top card of the face-down stack. Cards may also be bought before playing.',handHidden:true,handSelectable:false,tableSelectable:false};
    if(state.rules.familyCalls==='hockey')return {title:f.breakaway!=null?'Breakaway: '+state.players[f.breakaway].name:'Hockey',message:'Match on your next play to score; a jack creates a breakaway.',handSelectable:true,tableSelectable:false};
    const details=[];
    for(let seat=0;seat<state.players.length;seat++)if(sameSide(state.rules,seat,viewer)){const known=new Set(f.hiddenCapturedIds?.[seat]||[]),cards=state.players[seat].captured.filter(c=>known.has(c.id));if(cards.length)details.push({label:'Opening cards seen by your side',value:cards.map(cardName).join(', ')});}
    details.push(...(f.declarations||[]).filter(d=>d.size>0).map(d=>({label:state.players[d.seat].name,value:(d.size===3?'Three of a kind':'Pair')+(d.revealed?' · '+({1:'A',11:'J',12:'Q',13:'K'}[d.rank]||d.rank):' · rank concealed')})));
    return {details,title:state.rules.tableMode==='stack'?'Central pile':'Fishing rules',message:state.rules.capturePileRule!=='none'?'Capture piles are available through the legal actions below.':'Choose a hand card to see complete legal plays.',handSelectable:true,tableSelectable:state.rules.tableMode!=='stack'};
  }
  function familySequenceOutcomes(state,card,offer){
    const r=state.rules,table=state.table,ranks=familyRanks(r),start=ranks.indexOf(card.rank),bases=table.filter(e=>e.card.rank===card.rank).map(e=>[e]);
    if(r.additiveCapture&&card.rank<=10)bases.push(...familySums(table,card.rank).filter(s=>s.length>1));
    for(const base of bases){
      function extend(offset,selected,piles,order){
        const next=start+offset;if(offset>=ranks.length||!r.sequenceWrap&&next>=ranks.length){offer(selected,piles,{sequenceOrder:order});return;}
        const rank=ranks[next%ranks.length],matches=table.filter(e=>e.card.rank===rank&&!selected.includes(e));
        if(matches.length){for(const entry of matches)extend(offset+1,[...selected,entry],piles,[...order,{entry}]);return;}
        const available=r.capturePileRule==='sequence'?state.players.flatMap((p,i)=>i!==state.turn&&!piles.includes(i)&&familyLast(p.captured)?.rank===rank?[i]:[]):[];
        if(available.length){for(const pile of available)extend(offset+1,selected,[...piles,pile],[...order,{pile}]);return;}
        offer(selected,piles,{sequenceOrder:order});
      }
      extend(1,base,[],base.map(entry=>({entry})));
    }
    return [];
  }
  function familyShouldRespond(state,checked){
    const previous=state.previousPlay;
    return previous?.kind==='trail'&&previous.rank===checked.card.rank&&checked.selected.some(e=>e.card.id===previous.cardId);
  }
  function familySequenceBonus(state,checked,seat,final){
    const r=state.rules;if(r.capturePattern!=='sequence')return;
    const caida=familyShouldRespond(state,checked),clear=state.table.length===0;
    if(r.familyCalls==='cuarenta'){
      const priorScore=familyCurrentScore(state,seat);
      if(caida){familyAddBonus(state,seat,2);const origin=state.previousPlay.playerIndex,declaration=state.family.declarations?.find(d=>d.seat===origin);if(declaration?.actualSize>=3&&declaration.rank===checked.card.rank&&!sameSide(r,origin,seat))(state.family.rondaCaptures??=[]).push(seat);}
      const current=state.players[seat].score+scoringSides(state)[sideFor(r,seat)].members.reduce((s,i)=>s+state.family.bonus[i],0);
      if(clear&&priorScore<38&&state.phase==='playing')familyAddBonus(state,seat,2);
    }else if(r.sequenceResponse==='cau'){
      if(clear)familyCauSweep(state,seat);
    }else if(r.familyCalls==='ronda'){
      if(caida)familyAddBonus(state,seat,1);
      if(clear&&!final&&state.phase==='playing')familyAddBonus(state,seat,1);
    }else if(r.familyCalls==='porrazo'){
      if(caida)familyAddBonus(state,seat,familyPorrazoValue(checked.card.rank));
      if(clear&&!final&&state.phase==='playing'){const last=familyLast(checked.sequenceOrder||[])?.entry?.card||checked.card;familyAddBonus(state,seat,familyPorrazoValue(last.rank));}
    }
  }
  const familyPorrazoValue=rank=>rank===13?4:rank===12?3:rank===11?2:1;
  function startFamilyResponse(state,checked,seat){
    const previous=state.previousPlay;
    state.family.response={rank:checked.card.rank,origin:previous.playerIndex,actors:[seat],cards:[checked.card],targetIds:checked.selected.map(e=>e.id),piles:checked.piles.slice(),sequenceOrder:checked.sequenceOrder?.map(item=>item.entry?{entryId:item.entry.id}:{pile:item.pile})||[],previous};
    state.family.stage='response';state.lastActor=seat;state.moveNumber++;
    familyRecordDeclaredPlay(state,seat,checked.card);
    if(state.phase!=='playing')return {ok:true,description:state.lastAction};
    state.lastAction=state.players[seat].name+' calls '+(state.rules.sequenceResponse==='cau'?'cau':state.rules.sequenceResponse==='porrazo'?'porrazo':'one')+'.';state.log.push(state.lastAction);
    state.turn=seatAfter(state.rules,seat);
    const canCounter=state.rules.sequenceResponse!=='ronda'||state.players.length>2;
    if(!canCounter||!state.players[state.turn].hand.length)resolveFamilyResponse(state);
    return {ok:true,description:state.lastAction};
  }
  function familyPayCards(state,from,to,count){
    if(from===to||!count)return;
    (state.family.debts??=[]).push({from,to,count});familySettleDebts(state);
  }
  function familySettleDebts(state){
    let progress=true;
    while(progress){progress=false;for(const debt of state.family.debts||[]){const payer=state.players[debt.from],n=Math.min(debt.count,payer.captured.length);if(n){state.players[debt.to].captured.push(...payer.captured.splice(-n));debt.count-=n;progress=true;}}state.family.debts=(state.family.debts||[]).filter(d=>d.count);}
  }
  function familyCauSweep(state,seat){for(let k=1;k<state.players.length;k++)familyPayCards(state,seatAfter(state.rules,seat,k),seat,1);}
  function resolveFamilyResponse(state){
    const response=state.family.response,seat=familyLast(response.actors),r=state.rules,selected=state.table.filter(e=>response.targetIds.includes(e.id)),selectedMap=new Map(selected.map(e=>[e.id,e]));
    let cards=selected.flatMap(cardsInElement);
    if(r.capturePileRule==='sequence'&&response.sequenceOrder.length){cards=[];for(const item of response.sequenceOrder.slice().reverse()){if(item.entryId)cards.push(...cardsInElement(selectedMap.get(item.entryId)));else cards.push(...familyTakePiles(state,[item.pile],'whole'));}}
    else cards.push(...familyTakePiles(state,response.piles,r.capturePileRule));
    cards.push(...response.cards);
    state.table=state.table.filter(e=>!response.targetIds.includes(e.id));state.players[seat].captured.push(...cards);state.lastCapture=seat;
    const final=!hasPlayableStock(state)&&state.players.every(p=>!p.hand.length),clear=state.table.length===0,depth=response.actors.length;
    state.family.response=null;state.family.stage='play';
    if(r.sequenceResponse==='cau'){
      familySettleDebts(state);
      const chain=[response.origin,...response.actors];for(let i=chain.length-2;i>=0;i--)for(let j=i+1;j<chain.length;j++)familyPayCards(state,chain[i],chain[j],j-i);
      if(clear)familyCauSweep(state,seat);
    }else if(r.sequenceResponse==='porrazo'){
      if(depth===3){familyImmediateWin(state,seat);return;}
      familyAddBonus(state,seat,familyPorrazoValue(response.rank)*(depth===1?1:3));
      if(clear&&!final&&state.phase==='playing'){const lastId=familyLast(response.sequenceOrder)?.entryId,last=selectedMap.get(lastId)?.card;familyAddBonus(state,seat,familyPorrazoValue(last?.rank||response.rank));}
    }else {familyAddBonus(state,seat,[0,1,5,10][depth]);if(clear&&!final&&state.phase==='playing')familyAddBonus(state,seat,1);}
    state.previousPlay={playerIndex:seat,cardId:familyLast(response.cards).id,rank:response.rank,kind:'capture'};
    if(state.phase==='playing')familyCompleteTurn(state,seat,true);
  }
  function familyBeginDeclarations(state){
    const kind=state.rules.familyCalls;
    if(!['ronda','cuarenta','porrazo'].includes(kind))return;
    state.family.exposedHands={};for(const player of state.players)player.exposedCardIds=[];
    const declarations=state.players.map((p,seat)=>{const group=familySetGroups(p.hand).sort((a,b)=>b.length-a.length||b[0].rank-a[0].rank)[0];return {seat,actualSize:group?.length||0,rank:group?.[0].rank||0,size:0,played:[],handIds:p.hand.map(c=>c.id),dealtCount:p.hand.length,revealed:false};});
    state.family.declarations=declarations;state.family.declarationAwards=[];state.family.rondaCaptures=[];
    if(kind==='ronda'){state.family.stage='declarations';state.family.declarationSeats=state.players.map((_,i)=>seatAfter(state.rules,state.dealer,i+1));state.family.resumeTurn=seatAfter(state.rules,state.dealer);state.turn=state.family.declarationSeats[0];return;}
    for(const d of declarations)d.size=d.actualSize>=2?d.actualSize:0;
    if(kind==='cuarenta'){
      for(const d of declarations)if(d.actualSize===4){familyImmediateWin(state,d.seat);state.result.winReason='fourOfAKind';return;}
      for(const d of declarations)if(d.actualSize===3&&familyCurrentScore(state,d.seat)<30){familyAddBonus(state,d.seat,4);d.announced=true;if(state.phase!=='playing')return;}
    }
    if(kind==='porrazo'&&state.stock.length===4){
      const cards=[];while(state.stock.length)cards.push(state.stock.pop());
      const orders=[];for(const swapA of [false,true])for(const swapB of [false,true])for(const reverse of [false,true]){let a=cards.slice(0,2),b=cards.slice(2);if(swapA)a.reverse();if(swapB)b.reverse();let order=[...a,...b];if(reverse)order.reverse();orders.push(order);}
      const points=order=>order.reduce((sum,c,i)=>sum+(c.rank===i+1?i+1:0),0);
      orders.sort((a,b)=>points(b)-points(a));state.table.push(...orders[0].map(c=>familyEntry(state,c)));
      const sets=familySetGroups(state.table.map(e=>e.card)).reduce((sum,g)=>sum+(g.length===2?1:g.length===3?3:g.length===4?6:0)*familyPorrazoValue(g[0].rank),0);
      familyAddBonus(state,state.dealer,points(orders[0])+sets);state.family.tendido={cardIds:orders[0].map(c=>c.id),points:points(orders[0])+sets};
    }
  }
  const familyCurrentScore=(state,seat)=>state.players[seat].score+scoringSides(state)[sideFor(state.rules,seat)].members.reduce((sum,i)=>sum+state.family.bonus[i],0);
  function familyRecordDeclaredPlay(state,seat,card){
    if(state.players[seat].exposedCardIds)state.players[seat].exposedCardIds=state.players[seat].exposedCardIds.filter(id=>id!==card.id);
    if(state.family.exposedHands?.[seat])state.family.exposedHands[seat]=state.family.exposedHands[seat].filter(id=>id!==card.id);
    const d=state.family.declarations?.find(x=>x.seat===seat);if(!d)return;
    d.played.push(card.rank);
    if(state.rules.familyCalls==='ronda')familyResolveRondaDeclarations(state);
  }
  function familyRondaPenalty(state,d,amount){
    const already=d.penaltyAmount||0;if(amount<=already)return;d.penalized=true;d.penaltyAmount=amount;
    if(!already)for(const award of state.family.declarationAwards||[])if(award.from===d.seat){state.family.bonus[award.to]-=award.points;award.points=0;}
    for(const side of scoringSides(state).filter(s=>!s.members.includes(d.seat))){familyAddBonus(state,side.members[0],amount-already);if(state.phase!=='playing')return;}
  }
  function familyResolveRondaDeclarations(state,force=false){
    const declarations=state.family.declarations||[];
    for(const d of declarations){
      const played=familySetGroups(d.played.map((rank,i)=>({rank,id:String(i)}))),shown=Math.max(0,...played.map(g=>g.length)),left=state.players[d.seat].hand.length;
      if(!d.size&&shown>=2){familyRondaPenalty(state,d,shown>=3?5:1);if(state.phase!=='playing')return;}
      if(d.size&&(force||d.played.length>=(d.dealtCount||state.rules.handSize)||shown+left<d.size)&&d.actualSize!==d.size){familyRondaPenalty(state,d,d.size===3?5:1);if(state.phase!=='playing')return;}
      d.revealed=force||shown>=d.size&&d.size>0||!left;
    }
    const valid=declarations.filter(d=>d.size>0&&!d.penalized),sides=new Set(valid.map(d=>sideFor(state.rules,d.seat)));
    if(!valid.length||state.family.declarationsSettled)return;
    let winners;
    if(sides.size===1)winners=[valid[0]];
    else{
      const revealed=valid.filter(d=>d.revealed);if(!revealed.length)return;
      const best=Math.max(...revealed.map(d=>d.size*100+d.rank));
      const publicCards=[...state.players.flatMap(p=>p.captured),...state.table.flatMap(cardsInElement),...(state.family.response?.cards||[])];
      for(const d of valid.filter(d=>!d.revealed)){
        const left=state.players[d.seat].hand.length,possibilities=familyRanks(state.rules).filter(rank=>{
          const shown=d.played.filter(v=>v===rank).length,unseen=makeDeck(state.rules).filter(c=>c.rank===rank).length-publicCards.filter(c=>c.rank===rank).length;
          return shown+Math.min(left,unseen)>=d.size;
        });
        if(possibilities.some(rank=>d.size*100+rank>=best))return;
      }
      winners=revealed.filter(d=>d.size*100+d.rank===best);
    }
    const winnerSides=[...new Set(winners.map(d=>sideFor(state.rules,d.seat)))],total=valid.reduce((sum,d)=>sum+(d.size===3?5:1),0),each=Math.floor(total/winnerSides.length),credits=valid.map(d=>({from:d.seat,left:d.size===3?5:1}));
    state.family.declarationsSettled=true;
    for(const side of winnerSides){
      const to=winners.find(d=>sideFor(state.rules,d.seat)===side).seat;let remaining=each;
      for(const credit of credits){const points=Math.min(remaining,credit.left);if(points){state.family.declarationAwards.push({from:credit.from,to,points});credit.left-=points;remaining-=points;}}
      familyAddBonus(state,to,each);if(state.phase!=='playing')return;
    }
  }
  function familyEndDeclarations(state){
    const kind=state.rules.familyCalls,declarations=state.family.declarations||[];
    if(kind==='ronda'){familyResolveRondaDeclarations(state,true);state.family.declarationsSettled=false;}
    if(kind==='porrazo'){
      const valid=declarations.filter(d=>d.size>=2),best=Math.max(0,...valid.map(d=>d.size*100+d.rank));
      const order=state.players.map((_,i)=>seatAfter(state.rules,state.dealer,i+1)),winner=valid.filter(d=>d.size*100+d.rank===best).sort((a,b)=>order.indexOf(a.seat)-order.indexOf(b.seat))[0];
      if(winner){const scorers=valid.filter(d=>sameSide(state.rules,d.seat,winner.seat));for(const d of scorers){familyAddBonus(state,d.seat,familyPorrazoValue(d.rank)*(d.size===3?3:1));if(state.phase!=='playing')return;}}
    }
    if(kind==='cuarenta')for(const seat of state.family.rondaCaptures||[])if(familyCurrentScore(state,seat)<30){familyAddBonus(state,seat,10);if(state.phase!=='playing')return;}
  }
  function familyPhaseOutcomes(state){
    const f=state.family;
    if(f.stage==='rondaReview'){return [{action:{kind:'familyAllowDeclaration',targetIds:[],label:'Accept the declaration and its winning points'},phaseAction:true,priority:0},...f.declarations.filter(d=>d.size>0&&!d.penalized&&!sameSide(state.rules,d.seat,state.turn)).map(d=>({action:{kind:'familyChallenge',playerIndex:d.seat,targetIds:[],label:'Challenge '+state.players[d.seat].name+' before the points are awarded'},phaseAction:true,priority:-100}))];}
    if(f.stage==='laughForeplay'){return [...laughOutcomes(state).filter(o=>o.action.kind==='laughSet').map(o=>({...o,phaseAction:true,priority:10})),{action:{kind:'laughReady',targetIds:[],label:'Finish checking opening pairs'},phaseAction:true,priority:0}];}
    if(f.response){
      const out=[{action:{kind:'familyResponsePass',targetIds:[],label:'Allow the capture'},phaseAction:true,priority:0}];
      if(f.response.actors.length<3)for(const card of state.players[state.turn].hand)if(card.rank===f.response.rank)out.push({action:{kind:'familyCounter',cardId:card.id,targetIds:[],label:'Counter with '+cardName(card)},card,phaseAction:true,priority:20});
      return out;
    }
    if(f.stage==='declarations'){
      const d=f.declarations.find(x=>x.seat===state.turn);
      return [0,2,3].map(size=>({action:{kind:'familyDeclare',declare:size,targetIds:[],label:size===0?'No declaration':size===2?'Declare ronda (pair)':'Declare tringa (three)'},phaseAction:true,priority:size===d.actualSize?10:size===0?1:-10}));
    }
    return [];
  }
  function applyFamilyPhase(state,checked){
    const action=checked.action,f=state.family,seat=state.turn;
    if(f.stage==='laughForeplay'){
      if(action.kind==='laughSet'){const ids=new Set(checked.cards.map(c=>c.id));state.players[seat].hand=state.players[seat].hand.filter(c=>!ids.has(c.id));state.players[seat].captured.push(...checked.cards);}
      else {f.foreplaySeats.shift();if(f.foreplaySeats.length)state.turn=f.foreplaySeats[0];else {f.stage='play';state.turn=f.resumeTurn;const live=state.players.flatMap((p,i)=>p.hand.length?[i]:[]);if(live.length<=1){f.lastIn=live[0]??seat;familyFinish(state);}else while(!state.players[state.turn].hand.length)state.turn=seatAfter(state.rules,state.turn);}}
      state.lastAction=action.label+'.';state.log.push(state.lastAction);return {ok:true,description:state.lastAction};
    }
    if(action.kind==='familyChallenge'){const d=f.declarations.find(x=>x.seat===action.playerIndex);(f.exposedHands??={})[d.seat]=state.players[d.seat].hand.map(c=>c.id);state.players[d.seat].exposedCardIds=f.exposedHands[d.seat].slice();}
    if(action.kind==='familyDeclare'){
      const d=f.declarations.find(x=>x.seat===seat);d.size=action.declare;f.declarationSeats.shift();
      if(f.declarationSeats.length)state.turn=f.declarationSeats[0];else {
        f.stage='play';state.turn=f.resumeTurn;f.declarationsSettled=false;
        const announced=f.declarations.filter(d=>d.size>0),sides=new Set(announced.map(d=>sideFor(state.rules,d.seat))),points=announced.reduce((sum,d)=>sum+(d.size===3?5:1),0);
        if(sides.size===1&&familyCurrentScore(state,announced[0].seat)+points>=state.rules.winningScore){f.stage='rondaReview';f.reviewSeats=state.players.flatMap((_,i)=>sameSide(state.rules,i,announced[0].seat)?[]:[i]);state.turn=f.reviewSeats[0];}
        else familyResolveRondaDeclarations(state);
      }
      state.lastAction=state.players[seat].name+': '+action.label+'.';state.log.push(state.lastAction);return {ok:true,description:state.lastAction};
    }
    if(action.kind==='familyAllowDeclaration'){f.reviewSeats.shift();if(f.reviewSeats.length)state.turn=f.reviewSeats[0];else {f.stage='play';state.turn=f.resumeTurn;familyResolveRondaDeclarations(state);}}
    else if(action.kind==='familyCounter'){
      const card=checked.card;state.players[seat].hand=state.players[seat].hand.filter(c=>c.id!==card.id);f.response.cards.push(card);f.response.actors.push(seat);state.moveNumber++;state.lastActor=seat;familyRecordDeclaredPlay(state,seat,card);state.turn=seatAfter(state.rules,seat);
      if(state.phase==='playing'&&(f.response.actors.length===3||!state.players[state.turn].hand.length))resolveFamilyResponse(state);
    }else if(action.kind==='familyResponsePass')resolveFamilyResponse(state);
    else if(action.kind==='familyChallenge'){
      const d=f.declarations.find(x=>x.seat===action.playerIndex);if(d.actualSize===d.size)familyImmediateWin(state,d.seat);else {d.revealed=true;familyRondaPenalty(state,d,d.size===3?5:1);if(state.phase==='playing'&&f.stage!=='rondaReview')familyResolveRondaDeclarations(state);}
    }
    state.lastAction=action.label+'.';state.log.push(state.lastAction);return {ok:true,description:state.lastAction};
  }
  const mitainesValue=(size,rank)=>rank===11?({2:50,3:150,4:300}[size]||0):({2:10,3:100,4:200}[size]||0);
  const mitainesRank=rank=>rank===11?15:rank===1?14:rank;
  function mitainesOutcomes(state,card){
    const out=[],f=state.family,call=f.call,top=familyLast(state.table),same=state.players[state.turn].hand.filter(c=>c.rank===card.rank).length,seat=state.turn;
    const offer=extra=>out.push({action:{kind:'mitainesPlay',cardId:card.id,targetIds:[],label:extra.label||`Play ${cardName(card)}`,...(extra.callSize?{callSize:extra.callSize,addTop:!!extra.addTop}:{})},card,selected:[],piles:[],mitaines:true,...extra});
    for(const addTop of [false,true]){
      if(addTop&&(!top||top.card.rank!==card.rank||same<2))continue;
      for(let size=2;size<=4;size++){
        if(addTop&&size<3)continue;
        if(same+(addTop?1:0)<size)continue;
        if(call&&(size<call.size||size===call.size&&mitainesRank(card.rank)<=mitainesRank(call.rank)))continue;
        offer({callSize:size,addTop,label:`Call ${size===2?'mitten':size===3?'glove':'sock'} of ${cardName(card)}${addTop?' using the pile top':''}`});
      }
    }
    if(call?.owner===seat){if(card.rank===call.rank)offer({completeCall:true,label:`Continue the called ${call.size===2?'mitten':call.size===3?'glove':'sock'}`});}
    else if(call&&card.rank===call.rank)offer({stealCall:true,label:'Steal the current call with '+cardName(card)});
    else offer({ordinary:true,label:'Play '+cardName(card)});
    return out;
  }
  function applyMitainesPlay(state,checked,seat){
    const card=checked.card,f=state.family,call=f.call,top=familyLast(state.table),before=state.table.length;
    state.table.push(familyEntry(state,card));let clear=false,award=0;
    if(checked.callSize){
      const inherited=call?.points||0;
      f.call={owner:seat,rank:card.rank,size:checked.callSize,remaining:checked.callSize-1-(checked.addTop?1:0),points:inherited+mitainesValue(checked.callSize,card.rank),beganEmpty:before===0};
      if(!f.call.remaining){clear=true;award=f.call.points;}
    }else if(checked.completeCall){call.remaining--;if(call.remaining===0){clear=true;award=call.points;}}
    else if(checked.stealCall){clear=true;award=call.points+(before===1&&call.beganEmpty?mitainesValue(call.size,call.rank):0);}
    else if(!call&&top&&(top.card.rank===card.rank||state.rules.stackJackCapture&&card.rank===11)){clear=true;if(before===1&&top.card.rank===card.rank)award=mitainesValue(2,card.rank);}
    if(clear){award+=f.initialCallPoints||0;f.initialCallPoints=0;f.call=null;state.players[seat].captured.push(...state.table.map(e=>e.card));state.table=[];state.lastCapture=seat;familyAddBonus(state,seat,award);}
    state.previousPlay={playerIndex:seat,cardId:card.id,rank:card.rank,kind:clear?'capture':'trail'};state.lastActor=seat;state.moveNumber++;state.lastAction=checked.action.label+(clear?` · ${award} combination points.`:'.');state.log.push(state.lastAction);
    familyCompleteTurn(state,seat,clear);return {ok:true,description:state.lastAction};
  }
  function laughOutcomes(state,cardId){
    const seat=state.turn,hand=state.players[seat].hand,groups=familySetGroups(hand),out=[];
    for(const group of groups){
      const capturedSame=state.players.flatMap(p=>p.captured).filter(c=>c.rank===group[0].rank).length;
      if(group.length>=3||group.length===2&&capturedSame===2){const cards=group.length===4?group:group.slice(0,2);out.push({action:{kind:'laughSet',cardIds:cards.map(c=>c.id),targetIds:[],label:'Bank '+cards.length+' '+({1:'aces',11:'jacks',12:'queens',13:'kings'}[group[0].rank]||group[0].rank+'s')},cards,selected:[],piles:[]});}
      const table=state.table.filter(e=>e.card.rank===group[0].rank);
      for(const card of group.filter(c=>!cardId||c.id===cardId)){
        if(table.length!==3)for(const item of table)out.push({action:{kind:'capture',cardId:card.id,targetIds:[item.id],label:'Capture a pair with '+cardName(card)},card,cards:[card],selected:[item],piles:[]});
        if(table.length===3)out.push({action:{kind:'capture',cardId:card.id,targetIds:table.map(e=>e.id),label:'Capture all four '+cardName(card)+' cards'},card,cards:[card],selected:table,piles:[]});
      }
      if(group.length>=2&&table.length>=2)out.push({action:{kind:'laughCaptureSet',cardIds:group.slice(0,2).map(c=>c.id),targetIds:table.slice(0,2).map(e=>e.id),label:'Play a pair of '+({1:'aces',11:'jacks',12:'queens',13:'kings'}[group[0].rank]||group[0].rank+'s')+' and capture the other pair'},cards:group.slice(0,2),selected:table.slice(0,2),piles:[]});
      if(group.length>=3&&table.length===1)out.push({action:{kind:'laughCaptureSet',cardIds:group.slice(0,3).map(c=>c.id),targetIds:[table[0].id],label:'Play three '+({1:'aces',11:'jacks',12:'queens',13:'kings'}[group[0].rank]||group[0].rank+'s')+' and capture the fourth card'},cards:group.slice(0,3),selected:table,piles:[]});
    }
    if(!out.length)out.push({action:{kind:'laughDown',targetIds:[],label:'Lie down: add your remaining hand to the table'},cards:[],selected:[],piles:[]});
    return out;
  }
  function applyLaugh(state,checked){
    const seat=state.turn,p=state.players[seat],kind=checked.action.kind;
    if(kind==='laughDown'){
      state.table.push(...p.hand.map(c=>familyEntry(state,c)));p.hand=[];state.family.laidDown[seat]=true;
    }else{
      const ids=new Set(checked.cards.map(c=>c.id));p.hand=p.hand.filter(c=>!ids.has(c.id));p.captured.push(...checked.cards,...checked.selected.flatMap(cardsInElement));state.table=state.table.filter(e=>!checked.selected.some(x=>x.id===e.id));
      if(checked.selected.length){
        const rank=checked.cards[0].rank;
        // Unmatchable pairs are openly proved by the capture; credit them
        // immediately, including a pair overlooked in a three-card table set.
        for(const other of state.players){const pair=other.hand.filter(c=>c.rank===rank);if(pair.length===2){other.hand=other.hand.filter(c=>c.rank!==rank);other.captured.push(...pair);}}
        const remaining=state.table.filter(e=>e.card.rank===rank);if(remaining.length===2){p.captured.push(...remaining.map(e=>e.card));state.table=state.table.filter(e=>e.card.rank!==rank);}
      }
    }
    state.lastAction=checked.action.label+'.';state.log.push(state.lastAction);state.lastActor=seat;
    if(kind!=='laughSet')state.moveNumber++;
    const live=state.players.flatMap((p,i)=>p.hand.length?[i]:[]);
    if(live.length<=1){state.family.lastIn=live[0]??seat;familyFinish(state);}
    else if(kind!=='laughSet'||!p.hand.length){state.turn=seatAfter(state.rules,seat);for(let i=0;i<state.players.length&&!state.players[state.turn].hand.length;i++)state.turn=seatAfter(state.rules,state.turn);}
    return {ok:true,description:state.lastAction};
  }
  const moneyValue=card=>card.rank===12?5:card.rank===13?10:card.rank===11?15:0;
  function beginMoney(state,random){
    const pictures=state.stock.filter(c=>c.rank>=11),numbers=shuffle(state.stock.filter(c=>c.rank<=10),random);
    state.family.banks=[[],[]];state.family.floorBank=[];state.stock=[];state.table=[];
    for(const rank of [11,12,13]){const group=pictures.filter(c=>c.rank===rank);state.family.banks[0].push(...group.slice(0,2));state.family.banks[1].push(...group.slice(2));}
    state.players[0].hand=numbers.slice(0,20);state.players[1].hand=numbers.slice(20);state.family.moneyExchanges=0;
  }
  function moneyCombinations(cards){
    const out=[[]],groups=familySetGroups(cards);
    for(const group of groups){const previous=out.splice(0);for(const base of previous)for(let n=0;n<=group.length;n++)out.push([...base,...group.slice(0,n)]);}
    return out;
  }
  function moneyOutcomes(state){
    const seat=state.turn,other=1-seat,f=state.family,hand=state.players[seat].hand,bank=f.banks[seat],out=[];
    if(hand.length)out.push({action:{kind:'moneyPlay',targetIds:[],label:'Turn over the top card'},money:true,selected:[],piles:[],priority:100});
    const payCards=familySetGroups(bank).map(group=>group[0]);
    for(const source of ['floor','opponent']){
      const available=source==='floor'?state.table.length:state.players[other].hand.length,targetBank=source==='floor'?f.floorBank:f.banks[other],changes=moneyCombinations(targetBank);
      for(const payment of payCards)for(const change of changes){
        const count=moneyValue(payment)-change.reduce((sum,c)=>sum+moneyValue(c),0);
        if(count<=0||count>available)continue;
        out.push({action:{kind:'moneyBuy',moneyIds:[payment.id],changeIds:change.map(c=>c.id),purchaseCount:count,source,targetIds:[],label:`Buy ${count} cards from ${source==='floor'?'the floor':'the opponent'} with ${cardName(payment)}${change.length?' and receive change':''}`},money:true,selected:[],piles:[],priority:hand.length?-10:30+count*.1});
      }
      // Equal-value exchanges never consume the turn. Avoid pointless swaps
      // of the same denominations; suits have no effect in this game.
      const own=moneyCombinations(bank).filter(a=>a.length),otherOptions=changes.filter(a=>a.length);
      for(const give of own)for(const take of otherOptions){
        const value=give.reduce((s,c)=>s+moneyValue(c),0);if(value!==take.reduce((s,c)=>s+moneyValue(c),0))continue;
        if(give.map(c=>c.rank).sort().join(',')===take.map(c=>c.rank).sort().join(','))continue;
        out.push({action:{kind:'moneyExchange',moneyIds:give.map(c=>c.id),changeIds:take.map(c=>c.id),source,targetIds:[],label:`Exchange ${give.map(cardName).join(' + ')} for ${take.map(cardName).join(' + ')} (${source})`},money:true,selected:[],piles:[],priority:hand.length?-100:-20+Math.max(...take.map(moneyValue))*.01});
      }
    }
    return out;
  }
  function applyMoney(state,checked){
    const action=checked.action,seat=state.turn,other=1-seat,f=state.family;
    if(action.kind==='moneyPlay'){
      const card=state.players[seat].hand.shift(),top=familyLast(state.table);state.table.push(familyEntry(state,card));
      if(top?.card.rank===card.rank){state.players[seat].hand.push(...state.table.map(e=>e.card));state.table=[];f.banks[seat].push(...f.floorBank);f.floorBank=[];state.lastCapture=seat;}
      state.moveNumber++;state.lastActor=seat;state.turn=other;f.moneyExchanges=0;
      if(!state.players[other].hand.length&&!f.banks[other].length){
        state.players[seat].hand.push(...state.table.map(e=>e.card));state.table=[];f.banks[seat].push(...f.floorBank);f.floorBank=[];f.bonus[seat]=1;familyImmediateWin(state,seat);
      }
      state.lastAction=state.players[seat].name+' played '+cardName(card)+(top?.card.rank===card.rank?' and captured the pile.':'.');
    }else{
      const target=action.source==='floor'?f.floorBank:f.banks[other],payment=f.banks[seat].filter(c=>action.moneyIds.includes(c.id)),change=target.filter(c=>action.changeIds.includes(c.id));
      f.banks[seat]=f.banks[seat].filter(c=>!action.moneyIds.includes(c.id));
      const remaining=target.filter(c=>!action.changeIds.includes(c.id));
      if(action.source==='floor')f.floorBank=[...payment,...remaining];else f.banks[other]=[...remaining,...payment];
      f.banks[seat].push(...change);
      if(action.kind==='moneyBuy'){
        const cards=action.source==='floor'?state.table.splice(0,action.purchaseCount).map(e=>e.card):state.players[other].hand.splice(-action.purchaseCount);
        state.players[seat].hand.push(...cards);
      }
      f.moneyExchanges++;state.lastAction=action.label+'.';
    }
    state.log.push(state.lastAction);if(state.log.length>35)state.log.shift();return {ok:true,description:state.lastAction};
  }
  function familyPublicFields(state,root){
    const f=JSON.parse(JSON.stringify(state.family||{}));
    if(f.declarations)for(const d of f.declarations){
      d.dealtCount=d.dealtCount||d.handIds?.length||state.rules.handSize;
      if(d.seat!==root){delete d.handIds;if(!d.revealed)delete d.rank;if(!state.family.exposedHands?.[d.seat]&&(d.played?.length||0)<d.dealtCount)delete d.actualSize;}
      else if(d.handIds)d.handIds=d.handIds.slice();
    }
    if(f.hiddenCapturedIds)f.hiddenCapturedIds=f.hiddenCapturedIds.map((ids,seat)=>sameSide(state.rules,seat,root)?ids:[]);
    return {family:f,stockCard:state.stockCard||null,knownStockBottom:state.knownStockBottom||null,
      hiddenTableCount:(state.hiddenTable||[]).length,unclaimed:(state.unclaimed||[]).slice()};
  }
  function familyPublicPlayers(state,root,players){
    if(state.rules.familyCalls==='money')return players.map(p=>({...p,hand:[],handCount:p.handCount,closedHand:true}));
    return players.map((p,seat)=>{
      const hide=state.family?.hiddenCapturedIds?.[seat]||[],visible=sameSide(state.rules,seat,root);
      return !hide.length||visible?p:{...p,captured:p.captured.filter(c=>!hide.includes(c.id)),hiddenCapturedCount:hide.length};
    });
  }
  function sampleCapturePublicPosition(view,random=Math.random){
    const root=view.turn,n=view.players.length,r=view.rules,f=JSON.parse(JSON.stringify(view.family||{})),deck=makeDeck(r),byId=new Map(deck.map(c=>[c.id,c]));
    const knownCards=[...(view.players[root].hand||[]),...view.players.flatMap(p=>p.captured),...view.table.flatMap(cardsInElement),...(view.setAside||[]),...(view.stockCard?[view.stockCard]:[]),...(view.knownStockBottom?[view.knownStockBottom]:[]),...(f.response?.cards||[]),...(f.banks||[]).flat(),...(f.floorBank||[]),...(view.unclaimed||[])];
    const known=new Set(knownCards.map(c=>c.id)),future=visualAssignedIds(r.openingSequence,view.openingFlow?view.openingFlow.index+1:Infinity);
    const reservedStock=deck.filter(c=>future.has(c.id)&&!known.has(c.id));
    if(reservedStock.length!==future.size||reservedStock.length>view.stockCount)return null;
    const pool=shuffle(deck.filter(c=>!known.has(c.id)&&!future.has(c.id)),random),hands=Array.from({length:n},()=>[]);
    hands[root]=(view.players[root].hand||[]).slice();
    function takeId(id,hand){if(hand.some(c=>c.id===id))return true;if(known.has(id))return false;const index=pool.findIndex(c=>c.id===id);if(index<0)return false;hand.push(...pool.splice(index,1));return true;}
    for(let seat=0;seat<n;seat++)if(seat!==root)for(const card of view.players[seat].exposedCards||[])if(!takeId(card.id,hands[seat]))return null;
    for(const [seatText,ids] of Object.entries(f.exposedHands||{})){const seat=Number(seatText);if(seat===root)continue;for(const id of ids)if(!takeId(id,hands[seat]))return null;}
    function reserveRank(seat,rank,needed){
      let need=needed-hands[seat].filter(c=>c.rank===rank).length;
      if(need<=0)return true;if(hands[seat].length+need>view.players[seat].handCount)return false;
      const matching=pool.filter(c=>c.rank===rank);if(matching.length<need)return false;
      for(const card of matching.slice(0,need)){const index=pool.findIndex(c=>c.id===card.id);hands[seat].push(...pool.splice(index,1));}return true;
    }
    if(f.call&&f.call.owner!==root&&!reserveRank(f.call.owner,f.call.rank,f.call.remaining))return null;
    if(['cuarenta','porrazo'].includes(r.familyCalls))for(const d of f.declarations||[]){
      if(d.seat===root||d.size<2)continue;
      const played=d.played||[],ranks=d.rank?[d.rank]:shuffle(familyRanks(r),random),choice=ranks.find(rank=>{const need=Math.max(0,d.size-played.filter(v=>v===rank).length);return need<=view.players[d.seat].handCount&&pool.filter(c=>c.rank===rank).length+hands[d.seat].filter(c=>c.rank===rank).length>=need;});
      if(choice==null)return null;
      if(!reserveRank(d.seat,choice,Math.max(0,d.size-played.filter(v=>v===choice).length)))return null;
      d.rank=choice;d.actualSize=d.size;
    }
    for(let seat=0;seat<n;seat++)if(seat!==root||view.players[seat].closedHand){const need=view.players[seat].handCount-hands[seat].length;if(need<0||pool.length<need)return null;hands[seat].push(...pool.splice(0,need));}
    const players=view.players.map((p,seat)=>({name:p.name,score:p.score||0,sweeps:p.sweeps||0,hand:hands[seat],captured:p.captured.slice(),...(p.exposedCardIds?{exposedCardIds:p.exposedCardIds.slice()}:{}),captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0,...p.captureBonuses}}));
    for(let seat=0;seat<n;seat++){
      const count=view.players[seat].hiddenCapturedCount||0;if(pool.length<count)return null;
      const hidden=pool.splice(0,count);players[seat].captured.unshift(...hidden);if(f.hiddenCapturedIds)f.hiddenCapturedIds[seat]=hidden.map(c=>c.id);
    }
    const hiddenCount=view.hiddenTableCount||0;if(pool.length<hiddenCount)return null;
    const hiddenTable=pool.splice(0,hiddenCount).map((card,i)=>({id:view.hiddenTableSlots?.[i]||'family-hidden-'+i,type:'loose',card}));
    const hiddenAside=pool.splice(0,view.hiddenAsideCount||0);
    const stockBottom=view.knownStockBottom?[view.knownStockBottom]:[],stock=stockBottom.concat(pool.splice(0,Math.max(0,view.stockCount-stockBottom.length-reservedStock.length)),reservedStock);
    if(stock.length!==view.stockCount||pool.length)return null;
    const state={rules:r,players,table:view.table.map(e=>({...e})),stock,stockCard:view.stockCard||null,knownStockBottom:view.knownStockBottom||null,hiddenTable,family:f,unclaimed:(view.unclaimed||[]).slice(),turn:root,lastCapture:view.lastCapture,extraTurnFor:view.extraTurnFor,lastActor:view.lastActor,previousPlay:view.previousPlay?{...view.previousPlay}:null,scoreCarry:{cards:0,...view.scoreCarry},nextId:view.nextId,moveNumber:view.moveNumber,dealer:view.dealer,round:view.round,phase:view.phase,result:null,lastAction:'',log:[]};
    state.setAside=[...(view.setAside||[]),...hiddenAside];state.hiddenAsideIds=hiddenAside.map(c=>c.id);state.dealNumber=view.dealNumber;
    familySampleDeclarations(state);return restoreSampleOpening(state,view,random);
  }

  function familySampleDeclarations(sample){
    for(const d of sample.family?.declarations||[]){
      if(d.rank==null||d.actualSize==null){const cards=[...sample.players[d.seat].hand,...(d.played||[]).map(rank=>({rank}))],group=familySetGroups(cards).sort((a,b)=>b.length-a.length||b[0].rank-a[0].rank)[0];d.rank=group?.[0].rank||0;d.actualSize=group?.length||0;d.handIds=Array(d.dealtCount||cards.length).fill('sample-dealt');}
    }
  }

  function validateRules(input={}) {
    const r=normalizeRules(input),errors=[],warnings=[],unavailable=[],issues=[];
    // Keep the existing string lists for engine consumers, and attach stable
    // field identities for setup to mark every control involved in a conflict.
    const lists={error:errors,warning:warnings,unavailable};
    const issue=(severity,message,keys)=>{
      lists[severity].push(message);
      const affected=r.deckCounts!=null&&keys.some(key=>['deckMode','deckCards','packCount','jokerSet','deckSize','jokerCount'].includes(key))?[...keys,'deckCounts']:keys;
      issues.push({severity,message,keys:[...new Set(affected)]});
    };
    validateCaptureFamilyRules(r,issue);
    validateOpeningSettings(r,issue);
    const deckKeys=r.deckCounts!=null?['deckCounts']:['deckMode',...(r.deckMode==='custom'?['deckCards']:[])];
    const valueKeys=['customizeCardValues',...(r.customizeCardValues?['cardValueOverrides']:['royal','faceValues','aceValue','royalAces','royalBigLittle','jokerValue'])];
    const allowed={playerCount:[2,3,4,5,6],teamMode:['freeForAll','pairs','triples'],turnDirection:[1,-1],deckMode:['40','52','54','custom'],initialTableSize:[0,1,2,3,4,5,6,7,8,10,12,13],
      dealMode:['batch','draw','full','bid'],remainderMode:['equal','uneven','strict','table'],
      faceValues:['standard','extended','italian','zwicker','tunisian'],aceValue:[1,11,14],jokerCount:Array.from({length:13},(_,i)=>i),jokerValue:Array.from({length:30},(_,i)=>i+1),
      captureRule:['match','total','matchOrTotal'],captureTotal:Array.from({length:30},(_,i)=>i+1),
      cardPowers:['none','basra','pasur','aceSweep','aceNoSweep','cirullaAce','jackSweep','jokerSweep'],openingCapture:['none','total15'],
      captureGroups:['one','unlimited'],forcedCapture:['optional','faces','direct','all'],captureExtent:['choice','maximal','maximum'],sweepCancelMode:['net','immediate'],
      buildRange:['all','9-13','10-13','custom'],buildLimit:['1','2','unlimited'],pileAccess:['none','build','capture','both'],
      actionsPerTurn:['single','multiple'],handCardsPerTurn:['one','multiple'],scoreProfile:['cassino','wippen','diloti','kontsina','tablic','scopa','northeast','swedish','overspader','hurrikan','cicera','seep','escoba','basra','pasur','mulle','mulleGlimne','zwicker','krypkasino','swazi','southAfrican','diamond','cardCount','chkobba','chorizo','bellaDonna','spathi','tuxedo','ledger','haitian','skwitz',...CAPTURE_SCORE_PROFILES],packCount:[1,2],contextualValues:['none','aces','finnish'],jokerSet:['ordinary','zwicker'],dealSchedule:['regular','zwicker','krypkasino'],identicalCaptureBonus:['none','exactFive','playedValue'],africanRules:['none','swazi','southAfrican'],rankCaptureCount:['one','odd'],matchDeals:[0,1,2,3,4,5,6],initialTableRule:['any','distinct-nonpoints','no-three-faces','no-three-kings','basra','pasur','pisti','xeri','chineseTen','mainMerah','shllaat','gharat','ronda','distinct'],residueOwner:['lastCapture','dealer','lastActor','none'],
      sequenceScoring:['none','low','both'],sequenceSuit:SUITS,seepHouseLimit:[0,2],
      seepVariant:['hundred','thirty'],claimRule:['none','cassino','hungarian'],claimFailure:['reject','lose'],
      handDeclaration:['none','cirulla','cirullone','chorizo','baciga'],
      profileOpening:['none','elewenjewe','chkobba','cirulla','noJacks','zandari','callabra'],
      profileCapture:['standard','snitchems','snitchemsPaired','papillon'],
      sweepValue:['fixed','sum','bellaDonna','tuxedo'],endgameRule:['standard','orderedCassino','dominican','callabra'],profileEconomy:['none','papillon']};

    for(const [k,options] of Object.entries(allowed))if(!options.includes(r[k]))issue('error','Invalid setting: '+k+'.',[k]);
    for(const [k,v] of Object.entries(DEFAULT_RULES))if(typeof v==='boolean'&&typeof r[k]!=='boolean')issue('error','Invalid switch: '+k+'.',[k]);
    if(!Number.isInteger(r.winningScore)||r.winningScore<1||!Number.isInteger(r.sweepPoints)||r.sweepPoints<0)issue('error','Score settings must be nonnegative whole numbers, with a positive winning score.',['winningScore','sweepPoints'].filter(key=>!Number.isInteger(r[key])||r[key]<(key==='winningScore'?1:0)));
    if(['sameSuitBonus','largeCaptureBonus','previousCardBonus'].some(key=>!Number.isSafeInteger(r[key])||r[key]<0))issue('error','Capture bonuses must be nonnegative whole numbers.',['sameSuitBonus','largeCaptureBonus','previousCardBonus'].filter(key=>!Number.isSafeInteger(r[key])||r[key]<0));
    if(!Number.isInteger(r.largeCaptureMinimum)||r.largeCaptureMinimum<1||r.largeCaptureMinimum>53)issue('error','The large-capture minimum must be 1–53 table cards.',['largeCaptureMinimum']);
    for(const key of ['sequenceMax','highSequenceMax'])if(r[key]!==null&&(!Number.isInteger(r[key])||r[key]<3||r[key]>13))issue('error','The sequence cap must be 3–13 cards, or no cap.',[key]);
    if(!Number.isInteger(r.sweepScoreLimit)||r.sweepScoreLimit<0)issue('error','The sweep score limit must be a nonnegative whole number; zero means no limit.',['sweepScoreLimit']);
    const validPlayerCount=[2,3,4,5,6].includes(r.playerCount);
    if(validPlayerCount&&!teamModesFor(r.playerCount).includes(r.teamMode))issue('error','The selected team arrangement is not available for this player count.',['playerCount','teamMode']);
    if(r.scoreProfile==='basra'&&!(r.playerCount===2||r.playerCount===4&&r.teamMode==='pairs'))issue('error','Basra scoring is verified for two players or four players in pairs.',['scoreProfile','playerCount','teamMode']);
    if(r.scoreProfile==='pasur'&&!(r.playerCount===2||r.playerCount===3||r.playerCount===4&&r.teamMode==='pairs'))issue('error','Pâsur scoring is verified for two or three players, or four players in pairs.',['scoreProfile','playerCount','teamMode']);
    if(r.scoreProfile==='escoba'&&r.playerCount>4)issue('error','Escoba is verified for two to four players.',['scoreProfile','playerCount']);
    const deck=makeDeck(r),players=validPlayerCount?r.playerCount:2,count=deck.length-r.initialTableSize;
    const maxHand=Math.floor(deck.length/players);
    if(r.deckCounts!=null){
      const counts=r.deckCounts,valid=new Set(allCards(r).map(c=>c.id));
      if(typeof counts!=='object'||Array.isArray(counts)||Object.entries(counts).some(([id,count])=>!valid.has(id)||!Number.isInteger(count)||count<0||count>2))
        issue('error','Deck counts must use recognized card identities with whole-number quantities from 0 to 2.',['deckCounts']);
    }else if(r.deckMode==='custom'){
      const valid=new Set(allCards(r).map(c=>c.id));
      if(!Array.isArray(r.deckCards)||r.deckCards.some(id=>!valid.has(id))||new Set(r.deckCards).size!==r.deckCards.length)issue('error','Custom deck contains invalid or duplicate card IDs.',['deckMode','deckCards']);
    }
    if(r.customizeCardValues){
      const keys=new Set(allCards(r).map(cardKey).concat('Joker'));
      const values=r.cardValueOverrides;
      if(!values||typeof values!=='object'||Array.isArray(values)||Object.entries(values).some(([key,v])=>!keys.has(key)||!Array.isArray(v)||v.length>2||new Set(v).size!==v.length||v.some(n=>!Number.isInteger(n)||n<1||n>30)))issue('error','Custom card values must be one or two distinct integers from 1–30, or rank matching only.',['customizeCardValues','cardValueOverrides']);
    }
    if(r.customizeCardPoints){
      const keys=new Set(allCards(r).map(cardKey).concat('Joker')),points=r.cardPointOverrides;
      if(!points||typeof points!=='object'||Array.isArray(points)||Object.entries(points).some(([key,value])=>!keys.has(key)||!Number.isInteger(value)||value< -100||value>100))issue('error','Custom card points must be whole numbers from −100 to 100 for valid cards.',['customizeCardPoints','cardPointOverrides']);
    }
    if(r.openingSequence==null){
    if(deck.length<players||count<players)issue('error','The deck must leave at least one hand card per player after the starting table.',[...deckKeys,'playerCount','initialTableSize']);
    if(!Number.isInteger(r.handSize)||r.handSize<1||(r.dealMode!=='full'&&r.handSize>maxHand))issue('error','Cards per hand must be between 1 and '+maxHand+' for this deck.',[...deckKeys,'playerCount','handSize','dealMode']);
    if(r.dealMode!=='full'&&count<players*r.handSize)issue('error','Not enough cards for all starting hands after placing the starting table.',[...deckKeys,'playerCount','handSize','initialTableSize','dealMode']);
    if(r.replenishment==null&&r.dealMode==='batch'&&r.remainderMode==='strict'&&count%(players*r.handSize)!==0)issue('error','The stock cannot be exhausted in complete batches.',[...deckKeys,'playerCount','handSize','initialTableSize','dealMode','remainderMode']);
    if(r.replenishment==null&&!r.stockTurn&&!r.drawBeforePlay&&r.familyCalls!=='porrazo'&&r.dealMode!=='draw'&&!['uneven','table'].includes(r.remainderMode)&&r.profileOpening!=='callabra'&&count%players!==0)issue('error','The remaining deck cannot be divided equally. Allow unequal hands or change table size.',[...deckKeys,'playerCount','initialTableSize','dealMode','remainderMode']);
    }
    if(!r.directCapture&&!r.additiveCapture&&r.captureRule==='match'&&r.cardPowers==='none')issue('error','Enable at least one table-card capture method.',['directCapture','additiveCapture','captureRule','cardPowers']);
    if(r.builds&&(r.captureRule!=='match'||r.cardPowers!=='none'))issue('error','Complementary captures and special card powers require building to be disabled.',['builds',...(r.captureRule!=='match'?['captureRule']:[]),...(r.cardPowers!=='none'?['cardPowers']:[])]);
    if(r.openingCapture!=='none'&&r.initialTableSize!==4)issue('error','Opening total-15 captures require a four-card starting table.',['openingCapture','initialTableSize']);
    if(r.multiHandCapture&&r.handCardsPerTurn==='one')issue('error','Multi-card captures require spending more than one hand card per turn.',['multiHandCapture','handCardsPerTurn']);
    if(r.builds&&r.tableOnlyBuild&&r.actionsPerTurn==='single')issue('error','Table-only building requires multiple actions per turn.',['builds','tableOnlyBuild','actionsPerTurn']);
    if(r.builds&&(r.mergeSameValue||r.absorbMatching)&&!r.multipleBuilds)issue('error','Mandatory merging and absorption require multiple builds.',['builds','multipleBuilds',...['mergeSameValue','absorbMatching'].filter(key=>r[key])]);
    if(r.builds&&r.buildRange!=='all'){
      const values=availableValues(r),targets=buildTargets(r);
      if(r.buildRange==='custom'&&(!Number.isInteger(r.buildMin)||!Number.isInteger(r.buildMax)||r.buildMin>r.buildMax||!values.includes(r.buildMin)||!values.includes(r.buildMax)))
        issue('error','Custom build minimum and maximum must be available card values, with minimum no greater than maximum.',['builds','buildRange','buildMin','buildMax',...deckKeys,...valueKeys]);
      else if(!targets.length)issue('error','No cards can capture a build in the selected range.',['builds','buildRange',...deckKeys,...valueKeys]);
      else {
        const min=r.buildRange==='custom'?r.buildMin:r.buildRange==='9-13'?9:10,max=r.buildRange==='custom'?r.buildMax:13;
        if(targets.length<max-min+1)issue('warning','Only these build values are available: '+targets.join(', ')+'.',['builds','buildRange',...(r.buildRange==='custom'?['buildMin','buildMax']:[]),...deckKeys,...valueKeys]);
      }
    }
    if(r.builds&&r.additiveBuilding===false&&!r.subtractiveBuilds&&!r.multipleBuilds&&!r.singleCardBuild)
      issue('warning','No method of creating a build is enabled. Enable at least one construction option.',['builds','additiveBuilding','subtractiveBuilds','multipleBuilds','singleCardBuild']);
    if(!r.builds&&(r.tableOnlyBuild||r.subtractiveBuilds||r.additiveBuilds||r.mergeSameValue||r.absorbMatching))issue('warning','Build-specific rules are inactive while building is off.',['builds',...['tableOnlyBuild','subtractiveBuilds','additiveBuilds','mergeSameValue','absorbMatching'].filter(key=>r[key])]);
    if(r.builds&&r.buildAnything)issue('warning','Unbacked builds are experimental; a stranded build may be collected at hand end.',['builds','buildAnything']);
    if(r.forcedCapture==='direct'&&!r.directCapture)issue('warning','Compulsory direct matching has no effect on table cards when direct matching is off.',['forcedCapture','directCapture']);
    if(r.forcedCapture!=='optional'&&r.builds&&!r.buildAnything)issue('warning','Build obligations take precedence; only otherwise legal captures can be compulsory.',['forcedCapture','builds','buildAnything']);
    if(r.presetBlocker)issue('unavailable',String(r.presetBlocker),['presetBlocker']);
    if(!r.customizeCardValues&&r.royal&&r.faceValues==='italian'&&deck.some(c=>c.suit!=='X'&&c.rank>=8&&c.rank<=10)&&deck.some(c=>c.suit!=='X'&&c.rank>=11))issue('error','Italian face values require removing 8–10 when face cards are included; use a custom deck.',['royal','faceValues','customizeCardValues',...deckKeys]);
    if(r.openingSequence==null&&r.initialTableSize>openingCapacity(deck,r.initialTableRule))issue('error','The selected deck cannot satisfy the starting table restrictions.',['initialTableSize','initialTableRule',...deckKeys]);
    if((r.sequenceScoring!=='none'||r.completeSuitWin)&&!deck.some(c=>c.suit===r.sequenceSuit))issue('warning','The selected deck has no cards in the sequence-scoring suit.',['sequenceSuit',...(r.sequenceScoring!=='none'?['sequenceScoring']:[]),...(r.completeSuitWin?['completeSuitWin']:[]),...deckKeys]);
    if(r.builds&&!availableValues(r).length)issue('warning','There are no numerical card values; building is unavailable in this deck.',['builds',...deckKeys,...valueKeys]);
    if(!r.directCapture&&!availableValues(r).length&&r.cardPowers==='none')issue('error','Rank-only cards cannot make additive captures when direct matching is off.',['directCapture','additiveCapture','cardPowers',...deckKeys,...valueKeys]);
    const activeConstruction=r.builds&&availableValues(r).length&&(r.additiveBuilding!==false||r.subtractiveBuilds||r.multipleBuilds||r.singleCardBuild);
    if(!activeConstruction&&!potentialTableCapture(deck,r)){
      const message='This deck and capture configuration cannot make any capture.';
      if(!r.matchDeals&&r.residueOwner==='lastCapture')issue('error',message+' A target-score match cannot finish.',['directCapture','additiveCapture','captureRule','captureTotal','cardPowers','builds','additiveBuilding','subtractiveBuilds','multipleBuilds','singleCardBuild','matchDeals','residueOwner',...deckKeys,...valueKeys]);
      else issue('warning',message+' Check the residue and match-length rules.',['directCapture','additiveCapture','captureRule','captureTotal','cardPowers','builds','additiveBuilding','subtractiveBuilds','multipleBuilds','singleCardBuild','matchDeals','residueOwner',...deckKeys,...valueKeys]);
    }
    if(r.deckCounts!=null||r.deckMode==='custom'||r.deckMode==='40'){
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
      if(missing.length)issue('warning','Some scoring categories are unavailable with this deck: '+missing.join(', ')+'.',['scoreProfile','spadeScoring','customizeCardPoints',...deckKeys]);
    }
    if(r.seepRules){
      // This named ruleset is deliberately one documented version, not an
      // approximation assembled from incompatible regional options.
      const fixed={playerCount:r.playerCount===2?2:4,teamMode:r.playerCount===2?'freeForAll':'pairs',turnDirection:-1,royal:true,spadeScoring:false,faceValues:'standard',aceValue:1,
        royalAces:false,royalBigLittle:false,customizeCardValues:false,initialTableSize:4,
        initialTableRule:'any',handSize:12,dealMode:'bid',builds:true,multipleBuilds:true,
        additiveBuilding:true,subtractiveBuilds:false,negativeBuilds:false,colorArithmetic:false,
        singleCardBuild:false,raiseOwnBuild:false,raiseOpponentBuild:true,buildAnything:false,
        buildRange:'9-13',buildLimit:'unlimited',mergeSameValue:true,absorbMatching:true,
        allowTrailWithOwnBuild:true,pirateCaptures:true,pirateBuilds:true,directCapture:true,
        additiveCapture:true,additiveBuilds:false,directPriority:false,captureGroups:'unlimited',
        forcedCapture:'all',captureExtent:'maximal',scoreProfile:'seep',sweepPoints:r.seepVariant==='thirty'?0:50,
        sweepCancel:false,ignoreOpeningSweep:false,ignoreFinalSweep:true,extraAfterSweep:false,
        winningScore:r.seepVariant==='thirty'?30:100,matchDeals:0,residueOwner:'lastCapture'};
      const changed=Object.keys(fixed).filter(key=>r[key]!==fixed[key]);
      // These optional general extensions may be supplied by newer clients.
      // A named Seep profile must not silently ignore a requested rule edit.
      const extensionDefaults={customizeCardPoints:false,sameSuitBonus:0,largeCaptureBonus:0,previousCardBonus:0,
        sequenceScoring:'none',completeSuitWin:false,captureRule:'match',cardPowers:'none',openingCapture:'none',
        ignoreLastBatchSweep:false,sweepScoreLimit:0};
      for(const [key,value] of Object.entries(extensionDefaults))if(Object.hasOwn(r,key)&&r[key]!==value)changed.push(key);
      if(changed.length)issue('error','The selected Seep profile requires its documented deal, house, and scoring settings. Restore: '+changed.join(', ')+'.',['seepRules',...changed]);
      if(deck.length!==52||deck.some(c=>c.suit==='X'))issue('error','This Seep version requires the ordinary 52-card pack without jokers.',['seepRules',...deckKeys]);
    }else if(r.scoreProfile==='seep')issue('error','Seep scoring requires the complete Seep ruleset.',['scoreProfile','seepRules']);
    if(r.openingSequence==null&&r.dealMode==='bid'&&!r.seepRules)issue('unavailable','Opening bidding requires a complete Seep profile.',['dealMode','seepRules']);
    if(r.handCardsPerTurn==='multiple'&&!r.multiHandCapture)issue('error','Multiple hand cards require multi-card capture to be enabled.',['handCardsPerTurn','multiHandCapture']);
    if(r.multiHandCapture&&(r.dealMode!=='batch'||r.captureRule!=='match'||r.cardPowers!=='none'||r.forcedCapture!=='optional'||r.captureExtent!=='choice'||r.directPriority||r.forcedSweep))issue('error','Multi-card captures support batch hands, ordinary matching, optional captures and free target choice.',['multiHandCapture','dealMode','captureRule','cardPowers','forcedCapture','captureExtent','directPriority','forcedSweep']);
    if(r.replenishment==null&&r.dealSchedule==='zwicker'&&(r.playerCount!==4||deck.length!==55||r.openingSequence==null&&(r.initialTableSize!==3||r.dealMode!=='batch'||r.handSize!==4)))issue('error','The Zwicker deal schedule needs four players, 55 cards, three table cards and batch hands starting at four.',['dealSchedule','playerCount','packCount','jokerSet','deckMode','initialTableSize','handSize','dealMode']);
    if(r.replenishment==null&&r.dealSchedule==='krypkasino'&&(deck.length!==104||r.openingSequence==null&&(r.dealMode!=='batch'||r.handSize!==({2:6,3:5,4:5,5:4,6:5})[r.playerCount]||r.initialTableSize!==({2:4,3:5,4:4,5:4,6:2})[r.playerCount])))issue('error','The Krypkasino schedule requires 104 cards, batch dealing and its player-count-specific opening hand/table sizes.',['dealSchedule','packCount','deckMode','dealMode','playerCount','handSize','initialTableSize']);
    if(r.reverseObjective&&!r.matchDeals)issue('error','Lowest-score games need a fixed number of deals.',['reverseObjective','matchDeals']);
    const hasIdenticalCards=new Set(deck.map(cardKey)).size<deck.length;
    if(r.identicalCaptureBonus!=='none'&&!hasIdenticalCards)issue('error','Identical-card bonuses require at least one pair of identical printed cards.',['identicalCaptureBonus',...(r.deckCounts!=null?deckKeys:['packCount',...deckKeys])]);
    if(r.identicalCaptureBonus==='playedValue'&&deck.some(c=>!cardValues(c,r).length))issue('error','Played-value identical-card bonuses need numerical values for every card.',['identicalCaptureBonus',...valueKeys,...deckKeys]);
    if(r.multiHandCapture&&r.identicalCaptureBonus!=='none')issue('error','Identical-card bonuses require a single played hand card.',['multiHandCapture','identicalCaptureBonus']);
    if(r.mutableBuilds&&(r.raiseWithTableCards||r.colorArithmetic||r.negativeBuilds||r.mergeSameValue||r.absorbMatching||r.seepRules))issue('error','Mutable Zwicker piles do not combine with coloured arithmetic, signed negative builds, mandatory merging, absorption or Seep houses.',['mutableBuilds','raiseWithTableCards','colorArithmetic','negativeBuilds','mergeSameValue','absorbMatching','seepRules']);
    if(r.buildForPartner&&!r.mutableBuilds&&r.africanRules!=='swazi')issue('error','Public partner building requires mutable Zwicker piles or Swazi building.',['buildForPartner','mutableBuilds','africanRules']);
    if(r.sweepSetupReward&&(r.sweepCancel||r.sweepScoreLimit))issue('error','Sweep setter credits require uncancelled, uncapped sweep scores.',['sweepSetupReward','sweepCancel','sweepScoreLimit']);
    if(r.doubleIdenticalSweep&&!hasIdenticalCards)issue('error','Double identical sweeps require at least one pair of identical printed cards.',['doubleIdenticalSweep',...(r.deckCounts!=null?deckKeys:['packCount',...deckKeys])]);

    if(r.actionsPerTurn==='multiple'&&r.handCardsPerTurn!=='one')issue('error','Multi-action turns spend exactly one hand card.',['actionsPerTurn','handCardsPerTurn']);
    if(r.pileAccess!=='none'&&r.africanRules==='none')issue('unavailable','Exposed-top pile access requires a Swazi or South African pile rule.',['pileAccess','africanRules']);
    if(r.africanRules==='swazi'){
      if(!(r.playerCount===2&&r.teamMode==='freeForAll'||r.playerCount===3&&r.teamMode==='freeForAll'||r.playerCount===4&&r.teamMode==='pairs'))issue('error','Swazi play supports two or three individuals, or four players in pairs.',['africanRules','playerCount','teamMode']);
      if(!r.builds||!r.tableOnlyBuild||r.actionsPerTurn!=='multiple'||r.pileAccess!=='build'||r.mutableBuilds||r.multiHandCapture)issue('error','Swazi requires table-only building, multi-action turns and build-only pile access.',['africanRules','builds','tableOnlyBuild','actionsPerTurn','pileAccess','mutableBuilds','multiHandCapture']);
    }
    if(r.africanRules==='southAfrican'&&(![2,3,4].includes(r.playerCount)||r.teamMode!=='freeForAll'||r.mutableBuilds||r.tableOnlyBuild||r.multiHandCapture))issue('error','South African pile rules support two to four individuals with single hand-card actions.',['africanRules','playerCount','teamMode','mutableBuilds','tableOnlyBuild','multiHandCapture']);
    if(r.pluck&&(r.dealMode!=='batch'||r.multiHandCapture))issue('error','Plucking uses batch hands with one normal hand card per turn.',['pluck','dealMode','multiHandCapture']);
    if(r.handDeclaration!=='none'&&(r.builds||r.openingSequence==null&&!['cirullone'].includes(r.handDeclaration)&&r.handSize!==3))issue('error','Hand declarations require three-card hands (or nine-card Cirullone) and building off.',['handDeclaration','handSize','builds']);
    if(r.handDeclaration==='cirullone'&&(r.playerCount!==4||r.openingSequence==null&&(r.handSize!==9||r.dealMode!=='full')))issue('error','Cirullone declarations require four players with nine cards dealt in full.',['handDeclaration','handSize','playerCount','dealMode']);
    if(r.declarationBank15&&!['chorizo','baciga'].includes(r.handDeclaration))issue('error','Banking a three-card hand totaling 15 requires Chorizo or Báciga declarations.',['declarationBank15','handDeclaration']);
    if(r.openingSequence==null&&r.profileOpening==='elewenjewe'&&(!['D13','D12','D11','D9'].every(id=>deck.some(c=>c.id===id))||r.initialTableSize!==4))issue('error','The fixed diamond opening needs K, Q, J and 9 of diamonds and four table cards.',['profileOpening','initialTableSize',...deckKeys]);
    if(r.profileOpening==='chkobba'&&(r.initialTableSize!==4||r.handSize!==3||r.dealMode!=='batch'))issue('error','Chkobba opening needs four table cards and three-card batch hands.',['profileOpening','initialTableSize','handSize','dealMode']);
    if(r.openingSequence==null&&r.profileOpening==='cirulla'&&(r.initialTableSize!==4||deck.filter(c=>c.rank!==1).length<4))issue('error','Cirulla needs a four-card table with fewer than two aces.',['profileOpening','initialTableSize',...deckKeys]);
    if(r.profileCapture!=='standard'&&r.builds)issue('error','Special capture patterns require building off.',['profileCapture','builds']);
    if(r.requireAllDirect&&!r.directCapture)issue('error','Required direct matches need direct capturing enabled.',['requireAllDirect','directCapture']);
    if(r.distinctCaptureRanks&&r.allMatchingFaces)issue('error','Distinct-rank captures conflict with capturing multiple equal faces.',['distinctCaptureRanks','allMatchingFaces']);
    if(r.endgameRule==='dominican'&&(r.winningScore!==21||r.scoreProfile!=='cassino'))issue('error','Dominican endgame restrictions use the ordinary Cassino categories and a target of 21.',['endgameRule','winningScore','scoreProfile']);
    if(r.endgameRule==='orderedCassino'&&(r.scoreProfile!=='cassino'||r.spadeScoring||r.customizeCardPoints))issue('error','Ordered Cassino scoring uses the ordinary Cassino categories and individual card points.',['endgameRule','scoreProfile','spadeScoring','customizeCardPoints']);
    if(r.claimRule!=='none'&&(CAPTURE_SCORE_PROFILES.includes(r.scoreProfile)||r.seepRules||r.reverseObjective||r.profileEconomy!=='none'||!['standard','orderedCassino'].includes(r.endgameRule)||r.scoreProfile==='pasur'))issue('error','Announced Cassino target claims cannot replace this scoring or victory protocol.',['claimRule','scoreProfile','seepRules','reverseObjective','profileEconomy','endgameRule']);
    if(r.claimRule!=='none'){
      const fixedDealFields=['matchDeals','dealsPerPlayer'].filter(key=>r[key]>0);
      if(fixedDealFields.length)issue('error','Announced target claims cannot be combined with a fixed number of deals.',['claimRule',...fixedDealFields]);
      const capturedPileFields=['pileAccess','capturePileRule'].filter(key=>r[key]&&r[key]!=='none');
      if(capturedPileFields.length)issue('error','Announced target claims require captured cards to remain with their capturing side; disable captured-pile access.',['claimRule',...capturedPileFields]);
    }
    if(r.claimFailure==='lose'&&r.claimRule!=='none'&&r.playerCount!==2)issue('error','Automatic loss for an incorrect victory claim is defined for two players.',['claimFailure','claimRule','playerCount']);
    if(r.sweepValue!=='fixed'&&r.sweepCancel)issue('error','Variable sweep-point awards cannot use count-based sweep cancellation.',['sweepValue','sweepCancel']);
    if(r.sweepValue==='sum'&&(r.captureRule!=='match'||r.profileCapture!=='standard'||!['none','jackSweep'].includes(r.cardPowers)))issue('error','Summed-value sweeps require ordinary additive matching, optionally with the Tablanette jack power.',['sweepValue','captureRule','profileCapture','cardPowers']);
    if(r.endgameRule==='callabra'&&(r.profileOpening!=='callabra'||![2,3].includes(r.playerCount)))issue('error','Callabra endgame needs its short opening and two or three players.',['endgameRule','profileOpening','playerCount']);
    if(r.orangeClaims&&(r.builds&&r.protectedBuilds||r.profileEconomy!=='none'))issue('error','Heart-and-diamond claims cannot be combined with historical counter economies or protected piles.',['orangeClaims','protectedBuilds','profileEconomy']);
    if(r.profileEconomy==='papillon'&&(r.profileCapture!=='papillon'||![3,4].includes(r.playerCount)||r.teamMode!=='freeForAll'||r.handSize!==3||r.initialTableSize!==(r.playerCount===3?7:4)))issue('error','Papillon counters require three or four individual players, its capture rules, three-card hands, and a seven-card table (four with four players).',['profileEconomy','profileCapture','playerCount','teamMode','handSize','initialTableSize']);
    if(r.protectedBuilds&&(!r.builds||r.buildAnything||r.tableOnlyBuild||r.subtractiveBuilds))issue('error','Protected piles need backed hand-card builds without table-only or subtractive construction.',['protectedBuilds','builds','buildAnything','tableOnlyBuild','subtractiveBuilds']);
    for(const key of ['completeRankBonus','dealsPerPlayer'])if(!Number.isSafeInteger(r[key])||r[key]<0||r[key]>20)issue('error','Invalid nonnegative rule value: '+key+'.',[key]);
    if(r.protectedBuilds&&(r.mutableBuilds||r.africanRules!=='none'||r.lockedRankBuilds))issue('error','Protected piles cannot share a build policy with mutable, African or locked-rank builds.',['protectedBuilds','mutableBuilds','africanRules','lockedRankBuilds']);
    if(r.orangeClaims&&hasBuildingTurns(r))issue('error','Heart-and-diamond claims and multi-action building/pluck turns use different turn-completion phases.',['orangeClaims','actionsPerTurn','pluck']);
    if(r.handDeclaration!=='none'&&r.multiHandCapture)issue('error','Declared hand groups currently use single hand-card plays.',['handDeclaration','multiHandCapture']);
    return {rules:r,errors,warnings,unavailable,issues,playable:!errors.length&&!unavailable.length};
  }
  function allCards(rules=DEFAULT_RULES){
    const ordinary=SUITS.flatMap(suit=>Array.from({length:13},(_,i)=>({id:suit+(i+1),suit,rank:i+1})));
    const jokers=[[null,'black'],[null,'red'],['S','black'],['H','red'],['C','black'],['D','red']].map(([jokerSuit,jokerColor],i)=>({
      id:'X'+(i+1),suit:'X',rank:14,jokerSuit,jokerColor,
      ...(rules.jokerSet==='zwicker'&&i<3?{jokerKind:['small','middle','large'][i],jokerCaptureValue:[15,20,25][i],jokerPoints:5+i}:{})
    }));
    return ordinary.concat(jokers);
  }
  function cardKey(card){return card.baseId||(card.id?card.id.split('@')[0]:card.suit==='X'?'Joker':card.suit+card.rank);}
  function cardOverrideKey(card,map){
    if(!map)return null;
    const key=cardKey(card);
    return Object.hasOwn(map,key)?key:card.suit==='X'&&Object.hasOwn(map,'Joker')?'Joker':null;
  }
  function cardName(card) {
    if(card.suit==='X'){
      const name=({X1:'Black',X2:'Red',X3:'Spade',X4:'Heart',X5:'Club',X6:'Diamond'})[cardKey(card)];
      return (name?name+' Joker':'Joker')+(card.jokerKind?' ('+card.jokerCaptureValue+')':'');
    }
    return String(({1:'A',11:'J',12:'Q',13:'K'})[card.rank]||card.rank)+({S:'♠',H:'♥',D:'♦',C:'♣'})[card.suit];
  }
  function standardCardValues(card,rules,context='hand'){
    if(Number.isInteger(card.declaredValue))return [card.declaredValue];
    if(rules.cardPowers==='jackSweep'&&card.rank===11)return [];
    if(card.suit==='X')return [card.jokerCaptureValue??(Number(rules.jokerValue)||15)];
    if(rules.contextualValues!=='none'&&rules.contextualValues){
      if(card.rank===1)return [context==='table'?1:14];
      if(rules.contextualValues==='finnish'&&cardKey(card)==='S2')return [context==='table'?2:15];
      if(rules.contextualValues==='finnish'&&cardKey(card)==='D10')return [context==='table'?10:16];
    }
    if(rules.faceValues==='zwicker'&&card.rank>=11&&card.rank<=13)return [card.rank-9,card.rank+1];
    const base=card.rank<=10?card.rank:rules.royal?card.rank+(rules.faceValues==='extended'?1:rules.faceValues==='italian'?-3:rules.faceValues==='tunisian'?(card.rank===11?-2:card.rank===12?-4:-3):0):null;
    if(base===null)return [];
    const values=[base];
    if(card.rank===1&&(rules.royalAces||Number(rules.aceValue)>1))values.push(rules.royalAces?14:Number(rules.aceValue));
    if(rules.royalBigLittle&&cardKey(card)==='S2')values.push(15);
    if(rules.royalBigLittle&&cardKey(card)==='D10')values.push(16);
    return values;
  }
  function initialCardValues(rules){
    const result={};
    for(const c of allCards(rules))result[cardKey(c)]=standardCardValues(c,rules);
    return result;
  }
  // Individual capture points are independent of majority, sequence and
  // event bonuses. A missing override retains the chosen profile's value.
  function initialCardPoints(rules){
    const spec=scoreSpec(rules),result={};
    for(const card of allCards(rules))result[cardKey(card)]=CAPTURE_SCORE_PROFILES.includes(rules.scoreProfile)?familyCardPoints(card,rules):rules.scoreProfile==='seep'?seepCardPoints(card,rules):specialPoints(card,spec);
    return result;
  }
  function cardPoints(card,rules){
    const map=rules.cardPointOverrides,key=cardOverrideKey(card,map);
    if(rules.customizeCardPoints&&key!==null)return map[key];
    if(CAPTURE_SCORE_PROFILES.includes(rules.scoreProfile))return familyCardPoints(card,rules);
    return rules.scoreProfile==='seep'?seepCardPoints(card,rules):specialPoints(card,scoreSpec(rules));
  }
  function cardValues(card,rules,context='hand'){
    if(Array.isArray(card.combinedValues))return card.combinedValues;
    if(Number.isInteger(card.declaredValue))return [card.declaredValue];
    const map=rules.cardValueOverrides,key=cardOverrideKey(card,map);
    if(rules.customizeCardValues&&key!==null){
      const vals=map[key];
      return Array.isArray(vals)?vals.filter(v=>Number.isInteger(v)&&v>=1&&v<=30):[];
    }
    return standardCardValues(card,rules,context);
  }
  function tableCardValues(card,rules){return cardValues(card,rules,'table');}
  function cardValue(card,rules,context='hand'){return cardValues(card,rules,context)[0]??null;}
  function maxBuildValue(rules){
    if(rules.deckCounts==null&&!rules.customizeCardValues&&(!rules.contextualValues||rules.contextualValues==='none')&&rules.jokerSet!=='zwicker'&&(rules.deckMode==='52'||rules.deckMode===undefined&&rules.deckSize!==40)&&!rules.jokerCount)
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
    const possible = cards.map(x => cardValues(x.card, rules,x.context||'table').filter(v => v <= target));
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
  // Explicit printed-card quantities override the legacy whole-pack selectors.
  // Invalid quantities stay in the rules for validation; helpers use zero so
  // previewing an invalid draft cannot create unbounded or malformed decks.
  function deckComposition(rules=DEFAULT_RULES,cards=allCards(rules)){
    const mode=rules.deckMode;
    if(rules.deckCounts!=null){
      const input=typeof rules.deckCounts==='object'&&!Array.isArray(rules.deckCounts)?rules.deckCounts:{};
      return Object.fromEntries(cards.map(c=>[c.id,Object.hasOwn(input,c.id)&&Number.isInteger(input[c.id])&&input[c.id]>=0&&input[c.id]<=2?input[c.id]:0]));
    }
    const ordinary=cards.filter(c=>c.suit!=='X');
    let base;
    if(mode==='40')base=ordinary.filter(c=>c.rank<=10);
    else if(mode==='52')base=ordinary;
    else if(mode==='54')base=cards.filter(c=>c.suit!=='X'||c.id==='X1'||c.id==='X2');
    else if(mode==='custom'){const ids=new Set(Array.isArray(rules.deckCards)?rules.deckCards:[]);base=cards.filter(c=>ids.has(c.id));}
    else base=cards.filter(c=>c.suit==='X'?Number(c.id.slice(1))<=Math.min(rules.jokerSet==='zwicker'?3:2,rules.jokerCount||0):rules.deckSize!==40||c.rank<8||c.rank>10);
    if(rules.jokerSet==='zwicker'&&mode!=='custom')base=[...base.filter(c=>c.suit!=='X'),...cards.filter(c=>c.suit==='X'&&Number(c.id.slice(1))<=3)];
    const selected=new Set(base.map(c=>c.id)),copies=rules.packCount===2?2:1;
    return Object.fromEntries(cards.map(c=>[c.id,selected.has(c.id)?copies:0]));
  }
  function makeDeck(rules=DEFAULT_RULES){
    const cards=allCards(rules),counts=deckComposition(rules,cards);
    return [0,1].flatMap(copy=>cards.filter(c=>counts[c.id]>copy).map(c=>copy?{...c,id:c.id+'@2',baseId:c.id,copy:2}:{...c}));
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
  function seepCardPoints(card,rules={}){
    if(rules.seepVariant==='thirty')return cardKey(card)==='D10'?12:cardKey(card)==='S9'?9:cardKey(card)==='S2'||card.rank===1?1:0;
    return card.suit==='S'?card.rank:card.rank===1?1:cardKey(card)==='D10'?6:0;
  }
  function beginSeepOpening(state,random){
    const bidder=seatAfter(state.rules,state.dealer);
    let deck=state.stock;
    // Reject the whole opening when the bidder has no 9–K, as in the rules.
    // Reshuffle the preceding pack so deterministic test RNGs also advance.
    for(let attempt=0;attempt<1024;attempt++){
      const hand=deck.slice(-4).reverse();
      if(hand.some(c=>c.rank>=9&&c.rank<=13)&&(state.rules.seepVariant!=='thirty'||!deck.slice(-8,-4).some(c=>c.id==='D10'||c.id==='S9'))){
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
    let seat=seatAfter(state.rules,bidder);
    const reserved=state.players.length===2?24:0;
    while(state.stock.length>reserved){
      const target=seat===bidder?11:12;
      const count=Math.min(4,target-state.players[seat].hand.length,state.stock.length);
      for(let i=0;i<count;i++)state.players[seat].hand.push(state.stock.pop());
      seat=seatAfter(state.rules,seat);
    }
    state.opening=null;
    state.lastAction+=' Remaining cards dealt.';
  }
  function legalSeepBids(state){
    if(!state.rules.seepRules||state.opening?.stage!=='bid')return [];
    return [...new Set(state.players[state.turn].hand.filter(c=>c.rank>=9&&c.rank<=13).map(c=>c.rank))]
      .sort((a,b)=>a-b).map(value=>({kind:'bid',value,targetIds:[]}));
  }
  function profileRandom(state){
    state.profileSeed=(Math.imul(state.profileSeed??1,1664525)+1013904223)>>>0;
    return state.profileSeed/4294967296;
  }
  function fillProfileHands(state){
    const n=state.players.length,limit=state.rules.dealMode==='full'?Math.floor((state.stock.length+state.players.reduce((a,p)=>a+p.hand.length,0))/n):state.rules.handSize;
    for(let round=0;round<limit;round++)for(let step=1;step<=n;step++){
      const p=state.players[seatAfter(state.rules,state.dealer,step)];
      if(p.hand.length<round+1&&state.stock.length)p.hand.push(state.stock.pop());
    }
    for(const p of state.players){p.declarationBlocked=false;p.declaredGroup=[];p.exposedCardIds=[];}
  }
  function beginChkobbaOpening(state){
    state.table=[];for(const p of state.players)p.hand=[];
    const opener=seatAfter(state.rules,state.dealer);
    state.players[opener].hand.push(state.stock.pop());
    state.turn=opener;state.opening={stage:'keepOrTable',opener};
    state.lastAction='The first player chooses whether to keep the drawn card or place it in the opening layout.';
  }
  function completeChkobbaOpening(state,destination){
    const opener=state.opening.opener;
    if(destination==='table')state.table.push({id:`t${state.nextId++}`,type:'loose',card:state.players[opener].hand.pop()});
    fillProfileHands(state);
    while(state.table.length<4)state.table.push({id:`t${state.nextId++}`,type:'loose',card:state.stock.pop()});
    const counts=new Map();for(const e of state.table)counts.set(e.card.rank,(counts.get(e.card.rank)||0)+1);
    if([...counts.values()].some(n=>n>=3)){
      state.stock=shuffle(makeDeck(state.rules),()=>profileRandom(state));beginChkobbaOpening(state);
      state.lastAction='Three equal ranks appeared in the opening layout. The pack was reshuffled; choose again.';
      return;
    }
    state.opening=null;state.turn=opener;state.lastAction='Opening choice completed. Play begins.';
  }
  function dealProfileOpening(state,random){
    const rule=state.rules.profileOpening;
    if(rule==='none')return false;
    if(rule==='chkobba'){state.profileSeed=Math.floor(random()*4294967296)>>>0;beginChkobbaOpening(state);return true;}
    if(rule==='elewenjewe'){
      for(const id of ['D13','D12','D11','D9']){
        const index=state.stock.findIndex(c=>c.id===id),card=state.stock.splice(index,1)[0];
        state.table.push({id:`t${state.nextId++}`,type:'loose',card});
      }
      fillProfileHands(state);return true;
    }
    for(let attempt=0;attempt<1024;attempt++){
      if(attempt)state.stock=shuffle(makeDeck(state.rules),random);
      state.table=[];for(const p of state.players)p.hand=[];
      if(rule==='noJacks')fillProfileHands(state);
      const buried=[];
      while(state.table.length<state.rules.initialTableSize){
        const card=state.stock.pop();
        if(!card)throw Error('The opening restrictions cannot be satisfied.');
        if((rule==='noJacks'||rule==='zandari')&&card.rank===11){
          if(rule==='zandari')state.players[seatAfter(state.rules,state.dealer,-1)].hand.push(card);else buried.push(card);
        }else state.table.push({id:`t${state.nextId++}`,type:'loose',card});
      }
      if(rule==='cirulla'&&state.table.filter(e=>e.card.rank===1).length>=2)continue;
      state.stock.unshift(...buried);fillProfileHands(state);
      if(rule==='callabra'){state.unclaimed=state.stock;state.stock=[];}
      return true;
    }
    throw Error('The supplied shuffle could not produce a legal opening.');
  }
  // Opening deals are a finite sequence, separate from the rule for refilling
  // hands during play. A null sequence deliberately retains the old protocol:
  // saved games and named presets must not acquire an approximate replacement.
  const openingCopy=value=>value==null?value:JSON.parse(JSON.stringify(value));
  function normalizeOpeningStep(input={},index=0){
    if(!input||typeof input!=='object'||Array.isArray(input))return {id:index+1,kind:'invalid'};
    const step=openingCopy(input),base={id:step.id??index+1,kind:step.kind};
    if(step.kind==='deal')return {...base,to:'all',chosen:[],pattern:'fixed',hand:4,table:0,basis:'more',remainder:'stock',visible:'up',exposed:1,source:{kind:'stock'},rule:null,...step};
    if(step.kind==='bid')return {...base,min:9,max:13,held:true,...step};
    if(step.kind==='reveal')return {...base,amount:'all',count:1,...step};
    if(step.kind==='play')return {...base,ruleType:'normal',...step};
    return {...base,...step};
  }
  function normalizeOpeningSequence(input){
    if(input==null)return null;
    if(!Array.isArray(input))return openingCopy(input);
    const steps=input.map(normalizeOpeningStep);
    if(steps.at(-1)?.kind!=='begin')steps.push({id:'begin',kind:'begin'});
    return steps;
  }
  function normalizeReplenishment(input){
    if(!input||typeof input!=='object'||Array.isArray(input))return input;
    return {when:'empty',count:4,final:'equal',schedule:'regular',...openingCopy(input)};
  }
  function getReplenishment(input={}){
    const r=normalizeRules(input);
    if(r.replenishment!=null)return normalizeReplenishment(r.replenishment);
    const special=r.familyCalls!=='none'||r.drawBeforePlay;
    return {when:special?'legacy':r.stockTurn||r.dealMode==='full'?'never':r.dealMode==='draw'?'turn':'empty',count:r.handSize,final:r.remainderMode,schedule:r.dealSchedule,
      ...(special?{protocol:r.drawBeforePlay?'drawBeforePlay':r.familyCalls,label:r.drawBeforePlay?'Draw before playing':({mitaines:'Mitaines calls and deals',hockey:'Hockey period deals',money:'Money purchases and exchanges',laugh:'Laugh and Lie Down elimination',ronda:'Ronda deals and declarations',cuarenta:'Cuarenta deals and declarations',porrazo:'Porrazo deals and final stock layout'}[r.familyCalls]||'Variant replenishment')}:{})};
  }
  function getOpeningSequence(input={}){
    const r=normalizeRules(input);
    if(r.openingSequence!=null)return normalizeOpeningSequence(r.openingSequence);
    if(r.seepRules){
      const rules=[{target:'hands',condition:'require',cards:'high',action:'restart',timing:'before'}];
      if(r.seepVariant==='thirty')rules.push({target:'table',condition:'exclude',cards:'custom',custom:'D10, S9',action:'restart',timing:'before'});
      return normalizeOpeningSequence([
        {kind:'deal',to:'opener',hand:4,table:4,visible:'down',rules},
        {kind:'bid',min:9,max:13,held:true},{kind:'reveal',amount:'all'},
        {kind:'play',ruleType:'bid'},{kind:'deal',hand:12,basis:'total',table:0}
      ]);
    }
    const handDeal={kind:'deal',to:'all',hand:r.handSize,table:0},tableDeal={kind:'deal',to:'none',hand:0,table:r.initialTableSize};
    if(['basra','pasur'].includes(r.initialTableRule)&&r.profileOpening==='none'&&r.openingCapture==='none'&&r.dealMode!=='full'){
      const requirements=r.initialTableRule==='basra'?[{target:'table',condition:'exclude',cards:'jacks7',action:'replace',placement:'bottom',timing:'before'}]:[
        {target:'table',condition:'limit',cards:'jacks',limit:1,action:'restart',timing:'before'},
        {target:'table',condition:'exclude',cards:'jacks',action:'replace',placement:'bottom',replacementFailure:'restart',timing:'before'},
        {target:'table',condition:'limit',cards:'custom',custom:'Q',limit:2,action:'restart',timing:'before'},
        {target:'table',condition:'limit',cards:'kings',limit:2,action:'restart',timing:'before'}
      ];
      return normalizeOpeningSequence([handDeal,{...tableDeal,rules:requirements}]);
    }
    if(r.profileOpening==='zandari'&&r.dealMode!=='full'&&r.openingCapture==='none')return normalizeOpeningSequence([
      {...tableDeal,rule:{target:'table',condition:'exclude',cards:'jacks',action:'move',recipient:'cutter',credit:true,timing:'after'}},
      {...handDeal,basis:'total'}
    ]);
    if(r.profileOpening==='noJacks'&&r.dealMode!=='full'&&r.openingCapture==='none')return normalizeOpeningSequence([
      handDeal,{...tableDeal,rule:{target:'table',condition:'exclude',cards:'jacks',action:'replace',placement:'bottom',timing:'before'}}
    ]);
    if(r.profileOpening==='elewenjewe'&&r.openingCapture==='none'){
      const remaining=makeDeck(r).length-4;
      // The established full-deal protocol leaves a sub-player remainder in
      // stock. Keep that final stock behavior explicit rather than inventing
      // an unequal first deal while presenting a faithful migration.
      if(r.dealMode!=='full'||remaining%r.playerCount===0)return normalizeOpeningSequence([
        {...tableDeal,table:4,source:{kind:'cards',cards:['D13','D12','D11','D9']}},
        {...handDeal,hand:r.dealMode==='full'?remaining/r.playerCount:r.handSize}
      ]);
    }
    const special=r.profileOpening!=='none'?r.profileOpening:r.initialTableRule!=='any'?r.initialTableRule:
      r.openingCapture!=='none'?'openingCapture':captureFamilyEnabled(r)?'captureFamily':r.profileEconomy!=='none'?r.profileEconomy:null;
    if(special){
      const info={
        pisti:['Pişti concealed opening','Expose a non-jack at the bottom of the stock. Deal the opening pile face down, then turn up its top cards through the first non-jack. Its stock-bottom disclosure and pile order remain part of this established protocol.'],
        pasur:['Pâsur opening corrections','Replace an opening jack; restart the whole deal for two initial jacks, a second jack during replacement, or more than two queens or kings.'],
        basra:['Basra opening corrections','Deal hands first, then replace table jacks and the seven of diamonds, returning rejected cards to the bottom of stock.'],
        chkobba:['Chkobba opening choice','The first player chooses whether to keep one drawn card or put it on the table. Complete three-card hands and a four-card table; redeal if three table cards have the same rank.'],
        cirulla:['Cirulla opening and awards','Redeal a table containing two or more aces; resolve its total-15 or total-30 opening capture before play.'],
        elewenjewe:['Fixed diamond opening','Start with the king, queen, jack and nine of diamonds on the table. Complete the variant’s hands and preserve its remaining-stock procedure.'],
        noJacks:['Opening without table jacks','Deal hands first, then replace table jacks and return them to the bottom of the stock.'],
        zandari:['Žandari cutter’s jacks','Give opening table jacks to the cutter and replace them, then complete the player allotments with correspondingly fewer cards for the cutter.'],
        callabra:['Calabra short deal','Deal the short hands and opening table, then leave the unused part of the pack out of this hand.'],
        xeri:['Xeri opening pile','Prepare the opening pile and apply its exposed top-card restriction.'],
        chineseTen:['Chinese Ten opening groups','Prepare the opening table and hands, recording three matching fives, tens or courts and resolving any opening four of a kind.'],
        mainMerah:['Main Merah opening groups','Prepare the opening table and hands, apply the opening group corrections, then start with the dealer.'],
        shllaat:['Shlla’at opening corrections','Replace special aces and jokers from the opening table and retain its draw-before-play procedure.'],
        gharat:['Ghârat concealed opening','Conceal all but the top card of the opening pile, with its rank-run capture and reveal procedure.'],
        ronda:['Ronda opening and declarations','Deal distinct opening table ranks, then resolve the game’s hand declarations and challenges.'],
        distinct:['Distinct opening table ranks','Prepare a starting table with different ranks before the first hand is played.'],
        'distinct-nonpoints':['Distinct opening without point cards','Exclude repeated ranks, aces, the ten of diamonds and the two of spades from the starting table.'],
        'no-three-faces':['Opening court-card limit','Keep fewer than three of any court rank on the starting table.'],
        'no-three-kings':['Opening king limit','Keep fewer than three kings on the starting table.'],
        openingCapture:['Opening table capture','Resolve the dealer’s total-15 or total-30 opening capture before normal play.'],
        captureFamily:[r.name+' opening','Retain this variant’s existing opening, stock handling, declarations and first-player procedure.'],
        papillon:['Papillon opening and counter pool','Deal the variant’s initial table and hands, then initialize its counter pool and spreading decisions.']
      }[special]||[r.name+' opening','Retain the variant’s established opening decisions and corrections.'];
      return [{id:'legacy',kind:'legacy',protocol:special,label:info[0],description:info[1]},{id:'begin',kind:'begin'}];
    }
    return normalizeOpeningSequence([{kind:'deal',pattern:r.dealMode==='full'?'tableSplit':'fixed',hand:r.handSize,table:r.initialTableSize,remainder:r.remainderMode==='table'?'table':r.remainderMode==='uneven'?'uneven':'stock',...(r.removeCourtsOnDeal?{rule:{target:'wholeTable',condition:'exclude',cards:'custom',custom:'J, Q, K',action:'aside',timing:'after'}}:{})}]);
  }
  function openingSeat(rules,dealer,role,flow={}){
    const n=rules.playerCount,opener=flow.opener??seatAfter(rules,dealer);
    if(Number.isInteger(role))return role>=0&&role<n?role:null;
    if(role==='opener')return opener;
    if(role==='bidder')return flow.bidder??opener;
    if(role==='dealer')return dealer;
    if(role==='cutter')return seatAfter(rules,dealer,-1);
    return null;
  }
  function openingRecipients(rules,dealer,step,flow={}){
    const order=Array.from({length:rules.playerCount},(_,i)=>seatAfter(rules,dealer,i+1));
    if(Array.isArray(step.visual?.counts))return order;
    if(step.to==='none')return [];
    if(step.to==='all')return order;
    if(step.to==='others')return order.filter(i=>i!==(flow.opener??order[0]));
    if(step.to==='chosen')return order.filter(i=>Array.isArray(step.chosen)&&step.chosen.includes(i));
    const seat=openingSeat(rules,dealer,step.to,flow);return seat==null?[]:[seat];
  }
  function openingAllocation(step,stock,recipients,allotted,players){
    const allocation=Array(players).fill(0);let table=0,remainder=0;
    if(Array.isArray(step.visual?.counts)){
      const counts=step.visual.counts;
      if(counts.length!==players||counts.some(x=>!Number.isSafeInteger(x)||x<0)||!Number.isSafeInteger(step.visual.table)||step.visual.table<0)throw Error('Visual allocations must contain one nonnegative whole number for every player and the table.');
      for(let i=0;i<players;i++){
        const seat=recipients[i],count=counts[i];
        if(step.basis==='total'&&allotted[seat]>count)throw Error('A player already received more than the visual total allotment.');
        allocation[seat]=step.basis==='total'?count-allotted[seat]:count;
      }
      table=step.visual.table;
      if(table+allocation.reduce((a,b)=>a+b,0)>stock)throw Error('This deal requests more cards than the '+stock+' remaining in stock.');
    }else if(['fixed','handsRest'].includes(step.pattern)){
      for(const seat of recipients){
        if(step.basis==='total'&&allotted[seat]>step.hand)throw Error('Player '+(seat+1)+' has already received more than this total allotment.');
        allocation[seat]=step.basis==='total'?step.hand-allotted[seat]:step.hand;
      }
      const handTotal=allocation.reduce((a,b)=>a+b,0);
      table=step.pattern==='handsRest'?stock-handTotal:step.table;
      if(table<0||handTotal+table>stock)throw Error('This deal requests more cards than the '+stock+' remaining in stock.');
    }else{
      if(!recipients.length)throw Error('An equal split needs at least one selected player.');
      table=step.pattern==='tableSplit'?step.table:0;
      if(table>stock)throw Error('This deal requests more table cards than remain in stock.');
      const each=Math.floor((stock-table)/recipients.length);remainder=(stock-table)%recipients.length;
      for(const seat of recipients)allocation[seat]=each;
      if(step.remainder==='table')table+=remainder;
      if(step.remainder==='uneven')for(const seat of recipients.slice(0,remainder))allocation[seat]++;
    }
    return {allocation,toTable:table,remainder,total:table+allocation.reduce((a,b)=>a+b,0)};
  }
  // Visual slots are indexed by dealing order, not by a permanently named
  // human/CPU seat. The arrangement follows the dealer in later rounds.
  function openingOrder(rules,dealer){return Array.from({length:rules.playerCount},(_,i)=>seatAfter(rules,dealer,i+1));}
  function openingDealSlots(step,plan,order,recipients){
    const slots=[],overrides=step.visual?.slots||{},source=step.source||{kind:'stock'};
    const faceUp=step.visible==='up'?plan.toTable:step.visible==='top'?Math.min(1,plan.toTable):step.visible==='count'?step.exposed:0;
    const add=(group,index,seat,up)=>{
      const key=group+':'+index,override=overrides[key]||{};
      slots.push({key,group,index,seat,up:override.up??up,...(group!=='table'&&override.onTable?{onTable:true}:{}),card:override.card??(source.kind==='cards'?source.cards?.[slots.length]:null)??null});
    };
    for(let i=0;i<plan.toTable;i++)add('table',i,null,i>=plan.toTable-faceUp);
    const left=plan.allocation.slice(),position=left.map(()=>0);
    while(left.some(n=>n>0))for(const seat of recipients)if(left[seat]>0){add(String(order.indexOf(seat)),position[seat]++,seat,false);left[seat]--;}
    return slots;
  }
  function visualAssignedIds(sequence,start=0){
    return new Set((sequence||[]).slice(start).flatMap(step=>Object.values(step.visual?.slots||{}).map(slot=>slot?.card).filter(Boolean)));
  }
  function takeOpeningRandom(state,reserved){
    const index=state.stock.findLastIndex(c=>!reserved.has(c.id));
    if(index<0)throw Error('No random card remains after reserving the specified opening cards.');
    return state.stock.splice(index,1)[0];
  }
  // Sentence rules are stored on the deal step. A reference always identifies
  // one physical card, even when a joker or an ace has several possible values.
  function dealCardLabel(card){
    const suit={S:'♠',H:'♥',C:'♣',D:'♦'};
    if(card.suit==='X')return card.jokerSuit?'★'+suit[card.jokerSuit]:card.jokerColor==='red'?'Red Joker':'Black Joker';
    return (['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][card.rank])+suit[card.suit];
  }
  function dealMinimum(t){
    if(t.scope!==0||t.negative||[9,10].includes(t.filter))return null;
    return t.any?1:[2,3,6].includes(t.op)?t.n:null;
  }
  function validateDealRules(list,rules,played){
    if(!Array.isArray(list)||list.length>8)throw Error('Use up to eight sentence rules per deal.');
    const deck=new Set(makeDeck(rules).map(dealCardLabel));
    const num=x=>Number.isSafeInteger(x)&&x>=0;
    const range=(op,n,max)=>[1,2,3,6].includes(op)&&num(n)&&(op!==6||num(max)&&max>=n);
    let variable=false;
    for(const rule of list){
      if(!Array.isArray(rule.targets)||!rule.targets.length||new Set(rule.targets).size!==rule.targets.length||rule.targets.some(i=>i!=='table'&&(!num(i)||i>=rules.playerCount)))throw Error('Select existing players or the table for the rule.');
      for(let node=rule;node;node=node.otherwise){
        if(!Array.isArray(node.terms)||!node.terms.length||!node.yes||!node.no||node.yes.act==null)throw Error('Finish the rule before saving.');
        for(const [i,t] of node.terms.entries()){
          if(![0,1,2].includes(t.zone)||![0,1,2].includes(t.vis)||![0,1,2,3,4].includes(t.scope)||i&&!['And','Or'].includes(t.join))throw Error('Choose a space and condition.');
          if(rule.targets.length===1&&rule.targets[0]==='table'&&t.zone===0)throw Error('Choose face-up or face-down cards for the common table.');
          if((t.scope===4||t.scope===0&&!t.any)&&!range(t.op,t.n,t.max))throw Error('Choose a valid comparison.');
          if(t.scope===4)continue;
          if(t.filter===1){
            if(!Array.isArray(t.items)||!t.items.length||t.items.some(x=>!deck.has(x)))throw Error('Choose cards available in this deck.');
          }else if(t.filter===4){
            if(!range(t.valueOp,t.value,t.high))throw Error('Choose a valid card value.');
          }else if(![8,9,10].includes(t.filter)||![0,1,2,3].includes(t.attr)||t.scope!==0||t.any)throw Error('Choose what to count.');
        }
        for(const base of ['yes','no'])for(let j=0;node[base+(j||'')]?.act!=null;j++){
          const a=node[base+(j||'')],valid=(v,n)=>num(v)&&v<n;
          if(!valid(a.act,5)||a.act===3&&!valid(a.scopeDeal,4))throw Error('Choose a consequence.');
          if(played&&(a.act===3||a.retry===1))throw Error('Put redeal rules before opening play.');
          if(a.act===4)continue;
          const t=node.terms[node.terms.length===1?0:a.target];
          if(!t&&(a.act!==3||a.scopeDeal===0))throw Error('Choose the condition that supplies the cards.');
          if(a.act===3)continue;
          if(!valid(a.which,4)||!valid(a.replace,2)||a.replace===0&&!valid(a.retry,2))throw Error('Finish the replacement options.');
          if(a.which===1&&dealMinimum(t)==null)throw Error('Keeping the minimum requires a positive card count with a lower bound. Choose any, at least, exactly or between.');
          if(a.act===0&&!valid(a.place,3)||a.act===2&&!valid(a.aside,2))throw Error('Choose where the cards go.');
          if(a.act===1&&(!valid(a.role,rules.playerCount+3)||!valid(a.dest,4)||a.dest===0&&!valid(a.credit,2)))throw Error('Choose an existing recipient and destination.');
          if(a.replace===1||a.act===1)variable=true;
        }
      }
    }
    return variable;
  }
  function dealCompare(op,x,n,max){
    return op===1?x<=n:op===2?x===n:op===3?x>=n:x>=n&&x<=max;
  }
  // Maximum matching assigns each distinct value to a different card.
  function dealAssignment(values,groups){
    const assigned=new Map();
    function place(value,seen){
      for(const ref of groups.get(value)||[]){
        if(seen.has(ref))continue;
        seen.add(ref);
        if(!assigned.has(ref)||place(assigned.get(ref),seen)){assigned.set(ref,value);return true;}
      }
      return false;
    }
    for(const v of values)place(v,new Set());
    return [...assigned.keys()];
  }
  function completeDealRuns(groups,t,deck){
    const byValue=t.attr===2;
    const order=byValue?Array.from({length:30},(_,i)=>i+1):[...new Set(deck.filter(c=>c.suit!=='X').map(c=>c.rank))].sort((a,b)=>a-b);
    if(t.attr===1&&order[0]===1)order.push(order.shift());
    const wrap=t.attr===3&&order[0]===1,paths=[];
    for(let i=0;i<order.length;i++){
      const values=[];let cards=[];
      for(let j=i;j<(wrap?i+order.length:order.length);j++){
        const value=order[j%order.length];
        if(!groups.has(value))break;
        const next=dealAssignment([...values,value],groups);
        if(next.length<=values.length)break;
        values.push(value);cards=next;
      }
      if(!values.length)continue;
      if((i||wrap)&&values.length<order.length&&dealAssignment([order[(i+order.length-1)%order.length],...values],groups).length>values.length)continue;
      paths.push(cards);
    }
    return paths;
  }
  function dealTest(t,refs,rules,deck){
    const compare=x=>dealCompare(t.op,x,t.n,t.max);
    const values=x=>cardValues(x.card,rules,x.zone===0?'hand':'table');
    let matched=refs,pass=false,sets=null;
    if(t.scope===4){
      let sums=new Set([0]);
      for(const ref of refs){
        const next=new Set();
        for(const s of sums)for(const v of values(ref))next.add(s+v);
        sums=next;
      }
      pass=[...sums].some(compare);
    }else if([8,9,10].includes(t.filter)){
      const groups=new Map();
      for(const ref of refs){
        const c=ref.card,key=t.filter===10?(t.attr===2?2:0):t.attr;
        const keys=key===0?[c.rank]:key===1?[c.jokerSuit||c.suit]:key===2?values(ref):[cardKey(c)];
        for(const k of new Set(keys)){
          if(key===1&&k==='X')continue;
          if(!groups.has(k))groups.set(k,[]);
          groups.get(k).push(ref);
        }
      }
      if(t.filter===9)pass=compare(dealAssignment([...groups.keys()],groups).length);
      else{
        const all=t.filter===10?completeDealRuns(groups,t,deck):[...groups.values()];
        sets=all.filter(g=>compare(g.length));
        pass=t.op===1?sets.length===all.length:sets.length>0;
        if(t.negative)sets=all.filter(g=>!compare(g.length));
        const included=new Set(sets.flat());matched=refs.filter(x=>included.has(x));
      }
    }else{
      matched=refs.filter(x=>t.filter===1?t.items.includes(dealCardLabel(x.card)):values(x).some(v=>dealCompare(t.valueOp,v,t.value,t.high)));
      const n=matched.length;
      if(t.scope===1){
        const needed=deck.filter(card=>t.filter===1?t.items.includes(dealCardLabel(card)):cardValues(card,rules,t.zone===0?'hand':'table').some(v=>dealCompare(t.valueOp,v,t.value,t.high)));
        pass=needed.length>0&&needed.every(c=>matched.some(x=>x.card.id===c.id));
      }else pass=t.scope===2?n===0:t.scope===3?n>0&&n===refs.length:t.any?n>0:compare(n);
    }
    return {pass:t.negative?!pass:pass,matched,sets,refs,t};
  }
  function applyDealSentences(state,step){
    if(!step.sentences?.length)return;
    const {rules,openingFlow:flow,players}=state,deck=makeDeck(rules);
    const reserved=visualAssignedIds(rules.openingSequence,flow.index+1);
    const random=()=>openingRandom(state);
    const restart=()=>{const error=Error('Restart opening');error.openingRestart=true;throw error;};
    const refsFor=seat=>seat==='table'
      ?openingTableEntries(state).filter(e=>e.type==='loose').map(entry=>({entry,card:entry.card,seat,zone:state.table.includes(entry)?1:2}))
      :players[seat].hand.map(card=>({card,seat,zone:players[seat].exposedCardIds?.includes(card.id)?1:flow.privateTable?.includes(card.id)?2:0}));
    const scope=(seat,t)=>refsFor(seat).filter(x=>x.zone===0?t.zone!==1:t.zone!==0&&(!t.vis||x.zone===t.vis));
    function detach(x){
      if(x.entry){
        const pile=x.zone===1?state.table:state.hiddenTable;
        pile.splice(pile.indexOf(x.entry),1);
      }else{
        const p=players[x.seat];
        p.hand.splice(p.hand.indexOf(x.card),1);
        p.exposedCardIds=(p.exposedCardIds||[]).filter(id=>id!==x.card.id);
        flow.privateTable=(flow.privateTable||[]).filter(id=>id!==x.card.id);
        openingCredit(state,x.card,null);
      }
    }
    function put(card,seat,zone,credit=true,old=null){
      if(seat==='table'){
        const entry=old||{id:'t'+state.nextId++,type:'loose'};
        entry.card=card;
        if(!old)flow.tableOrder.push(entry.id);
        const pile=zone===1?state.table:state.hiddenTable;
        pile.push(entry);pile.sort((a,b)=>flow.tableOrder.indexOf(a.id)-flow.tableOrder.indexOf(b.id));
      }else{
        const player=players[seat];
        player.hand.push(card);
        if(credit)openingCredit(state,card,seat);
        if(zone===1)(player.exposedCardIds??=[]).push(card.id);
        if(zone===2)(flow.privateTable??=[]).push(card.id);
      }
    }
    function selected(result,a){
      const {refs,matched,t,sets}=result;
      if(a.which===3)return refs;
      if(a.which===2)return matched.slice(-1);
      if(a.which===1){
        const keep=dealMinimum(t);
        const extra=new Set((sets||[matched]).flatMap(g=>g.slice(keep)));
        return matched.filter(x=>extra.has(x));
      }
      return matched;
    }
    function apply(a,seat,result){
      if(a.act===3&&a.scopeDeal===3)restart();
      const evaluate=()=>dealTest(result.t,scope(seat,result.t),rules,deck);
      const pick=()=>a.act===3?(a.scopeDeal===1?refsFor('table'):a.scopeDeal===2?players.flatMap((_,i)=>refsFor(i).filter(x=>x.zone===0)):scope(seat,result.t)):selected(evaluate(),a);
      let cards=pick();
      for(let attempt=0;cards.length;attempt++){
        if(attempt>=128)throw Error('The opening rule keeps rejecting replacements. Check the rule and available cards.');
        const returned=[],draws=[];
        for(const x of cards){
          detach(x);
          if(a.act===0||a.act===3)returned.push(x.card);
          if(a.act===1){
            const dest=a.role<3?openingSeat(rules,state.dealer,['cutter','dealer','opener'][a.role],flow):a.role-3;
            if(a.dest===3)players[dest].captured.push(x.card);
            else put(x.card,dest,a.dest,a.dest===0&&a.credit===0);
          }
          if(a.act===2){
            if(a.aside===0)state.unclaimed.push(x.card);
            else{
              (state.setAside??=[]).push(x.card);
              if(x.zone!==1)(state.hiddenAsideIds??=[]).push(x.card.id);
            }
          }
        }
        if(a.act===3||a.place===2&&a.act===0)state.stock=shuffle([...state.stock,...returned],random);
        else if(a.place===1)state.stock.unshift(...returned.reverse());
        else for(const card of returned)state.stock.splice(Math.floor(random()*Math.max(1,state.stock.length)),0,card);
        if(a.act!==3&&a.replace!==0)break;
        for(const x of cards){
          const card=takeOpeningRandom(state,reserved);
          put(card,x.seat,x.zone,true,x.entry);
          draws.push(card);
        }
        if(a.act===3)break;
        const updated=evaluate();
        // Returning the entire space retries only if the condition still fires.
        cards=a.which===3&&!updated.pass?[]:selected(updated,a).filter(x=>draws.includes(x.card));
        if(cards.length&&a.retry===1)restart();
      }
    }
    for(const rule of step.sentences){
      const done=new Set();
      for(const seat of rule.targets){
        for(let node=rule;node;node=node.otherwise){
          if(seat==='table'&&node.terms.every(t=>t.zone===0))break;
          const results=node.terms.map(t=>dealTest(t,scope(seat,t),rules,deck));
          let group=true,pass=false;
          for(const x of results){
            if(x.t.join==='Or'){pass=pass||group;group=true;}
            group=group&&x.pass;
          }
          pass=pass||group;
          if(!pass&&node.otherwise)continue;
          const base=pass?'yes':'no';
          for(let j=0;;j++){
            const a=node[base+(j||'')];
            if(a?.act==null||a.act===4)break;
            if(a.act===3&&a.scopeDeal!==0){if(done.has(a))continue;done.add(a);}
            apply(a,seat,results[results.length===1?0:a.target]);
          }
          break;
        }
      }
    }
  }
  function openingRestrictions(step){return [...(step.rule?[step.rule]:[]),...(Array.isArray(step.rules)?step.rules:[])];}
  function openingSelector(spec){
    const standard={jacks:c=>c.rank===11,jacks7:c=>c.rank===11||cardKey(c)==='D7',aces:c=>c.rank===1,kings:c=>c.rank===13,high:c=>c.rank>=9&&c.rank<=13};
    if(standard[spec.cards])return standard[spec.cards];
    if(spec.cards!=='custom')throw Error('Choose the cards used by this requirement.');
    const raw=Array.isArray(spec.custom)?spec.custom:String(spec.custom||'').split(/[,;\s]+/).filter(Boolean),selectors=[];
    const ranks={A:1,J:11,Q:12,K:13},suits={'♣':'C','♦':'D','♥':'H','♠':'S'};
    for(let token of raw){
      token=String(token).toUpperCase().replace(/[♣♦♥♠]/g,s=>suits[s]);
      if(token==='JOKER'){selectors.push(c=>c.suit==='X');continue;}
      let m=token.match(/^([CDHSX])(\d+)(@\d+)?$/);
      if(m){const suit=m[1],rank=Number(m[2]),exact=m[3]?token:null;if(rank<1||rank>(suit==='X'?6:13))throw Error('Invalid card identity: '+token+'.');selectors.push(c=>exact?c.id===exact:c.suit===suit&&(suit==='X'?cardKey(c)===suit+rank:c.rank===rank));continue;}
      m=token.match(/^(A|J|Q|K|\d+)([CDHS])?$/);
      if(!m)throw Error('Unrecognized card selector: '+token+'.');
      const rank=ranks[m[1]]??Number(m[1]),suit=m[2];
      if(rank<1||rank>13)throw Error('Card ranks must be A, 2–10, J, Q or K.');
      selectors.push(c=>c.suit!=='X'&&c.rank===rank&&(!suit||c.suit===suit));
    }
    if(!selectors.length)throw Error('Select at least one card for the requirement.');
    return card=>selectors.some(matches=>matches(card));
  }
  function openingSequencePreview(input={},options={}){
    const r=normalizeRules(input),sequence=getOpeningSequence(r),n=Number.isInteger(r.playerCount)&&r.playerCount>=2&&r.playerCount<=6?r.playerCount:2;
    const dealer=options.dealer??(r.turnDirection===-1?1:n-1),flow={opener:seatAfter(r,dealer)};
    const errors=[],warnings=[],results=[],hands=Array(n).fill(0),allotted=Array(n).fill(0),visibility=[],deck=makeDeck(r);
    let stock=deck.length,table=0,hidden=0,conditional=false,countConditional=false,played=false,hasBid=false,ended=false;
    const order=openingOrder(r,dealer),assigned=new Set(),availableIds=new Set(deck.map(c=>c.id));
    const fail=(message,result)=>{errors.push(message);if(result)result.error=message;};
    if(!Array.isArray(sequence)||sequence.length>64){fail('Use an opening sequence containing at most 64 steps.');return {sequence,results,stock,table,hands,allotted,errors,warnings,error:errors[0],valid:false,playable:false,conditional:false,legacy:false};}
    if(new Set(sequence.map(s=>String(s.id))).size!==sequence.length)fail('Each opening step needs a distinct identifier.');
    if(sequence.some(s=>s.kind==='legacy'))return {sequence,results:sequence.map(s=>({id:s.id,kind:s.kind,text:s.label||'Begin normal play',legacy:true})),stock:null,table:null,hands:null,allotted:null,errors,warnings,error:null,valid:r.openingSequence==null,playable:r.openingSequence==null,conditional:true,legacy:true};
    for(const step of sequence){
      const result={id:step.id,kind:step.kind,before:stock,after:stock,error:'',conditional};results.push(result);
      if(ended){fail('Begin normal play must be the final step.',result);break;}
      try{
        if(step.kind==='deal'){
          const enums={to:['all','opener','others','chosen','none','dealer','cutter','bidder'],pattern:['fixed','tableSplit','handsRest','split'],basis:['more','total'],remainder:['stock','table','uneven'],visible:['up','down','top','count']};
          for(const [key,values] of Object.entries(enums))if(!values.includes(step[key]))throw Error('Invalid opening deal '+key+'.');
          if(step.to==='chosen'&&(!Array.isArray(step.chosen)||new Set(step.chosen).size!==step.chosen.length||step.chosen.some(i=>!Number.isInteger(i)||i<0||i>=n)))throw Error('Choose distinct, existing player seats.');
          const recipients=openingRecipients(r,dealer,step,flow);
          if(step.to==='chosen'&&!recipients.length)throw Error('Choose at least one player, or select table only.');
          const numbers=[];
          if(recipients.length&&['fixed','handsRest'].includes(step.pattern))numbers.push(step.hand);
          if(['fixed','tableSplit'].includes(step.pattern))numbers.push(step.table);
          if(step.visible==='count')numbers.push(step.exposed);
          if(numbers.some(x=>!Number.isSafeInteger(x)||x<0))throw Error('Opening card counts must be nonnegative whole numbers.');
          const planned=openingAllocation(step,stock,recipients,allotted,n);Object.assign(result,planned,{order:order.slice(),beforeAllotted:allotted.slice()});
          if(step.visual!=null){
            if(typeof step.visual!=='object'||Array.isArray(step.visual)||step.visual.slots!=null&&(typeof step.visual.slots!=='object'||Array.isArray(step.visual.slots)))throw Error('Invalid visual card layout.');
            if(step.visual.counts!=null&&!Array.isArray(step.visual.counts))throw Error('Invalid visual player counts.');
            if(step.visual.counts&&step.pattern!=='fixed')throw Error('Individual player counts require a fixed allocation.');
          }
          const slots=openingDealSlots(step,planned,order,recipients);result.slots=slots;
          if(step.visual?.slots){
            const keys=new Set(slots.map(slot=>slot.key));
            for(const [key,value] of Object.entries(step.visual.slots)){
              if(!keys.has(key)||!value||typeof value!=='object'||Array.isArray(value)||value.up!=null&&typeof value.up!=='boolean')throw Error('A visual card assignment no longer fits this deal.');
              if(value.onTable!=null&&(typeof value.onTable!=='boolean'||key.startsWith('table:')))throw Error('Choose a valid player card location.');
              if(value.card!=null&&(!availableIds.has(value.card)||assigned.has(value.card)))throw Error('The specified physical card '+value.card+' is unavailable or assigned twice.');
              if(value.card!=null)assigned.add(value.card);
            }
          }
          if(step.visible==='count'&&step.exposed>planned.toTable)throw Error('The number exposed exceeds the new table cards.');
          const source=step.source||{kind:'stock'};
          if(!['stock','cards'].includes(source.kind))throw Error('Choose stock or specified cards as the deal source.');
          if(source.kind==='cards'){
            if(!Array.isArray(source.cards)||source.cards.length!==planned.total)throw Error('Specify exactly one card identity for every card dealt by this step.');
            const pool=deck.slice();
            for(const id of source.cards){const i=pool.findIndex(c=>String(id).includes('@')?c.id===id:cardKey(c)===id);if(i<0)throw Error('The specified card '+id+' is unavailable in this deck.');pool.splice(i,1);}
            if(stock!==deck.length){conditional=true;warnings.push('Step '+step.id+': specified cards must still be in stock when this step runs.');}
          }
          const checkedRecipients=step.visual?.counts?recipients.filter(i=>planned.allocation[i]>0):recipients;
          if(step.sentences!=null){
            const variable=validateDealRules(step.sentences,r,played);
            if(step.sentences.length)conditional=true;
            if(variable)countConditional=true;
          }
          const restrictions=openingRestrictions(step);
          if(step.rules!=null&&!Array.isArray(step.rules)||restrictions.length>16)throw Error('Use at most 16 card requirements in one deal.');
          for(const spec of restrictions){
            if(!spec||typeof spec!=='object')throw Error('Invalid card requirement.');
            for(const [key,values] of Object.entries({target:['table','hands','wholeTable'],condition:['exclude','require','limit'],action:['replace','move','aside','restart'],timing:['before','after']}))if(!values.includes(spec[key]??(key==='timing'?'before':null)))throw Error('Invalid card requirement '+key+'.');
            if(spec.condition==='limit'&&(!Number.isSafeInteger(spec.limit)||spec.limit<0))throw Error('Requirement limits must be nonnegative whole numbers.');
            if(spec.action==='replace'&&!['buried','bottom','shuffle'].includes(spec.placement||'bottom'))throw Error('Choose where replaced cards return to stock.');
            if(spec.action==='replace'&&!['retry','restart'].includes(spec.replacementFailure||'retry'))throw Error('Choose whether a rejected replacement is replaced again or restarts the opening.');
            if(spec.action==='move'&&openingSeat(r,dealer,spec.recipient,flow)==null)throw Error('Choose an existing player to receive corrected cards.');
            if(spec.action==='move'&&spec.target==='hands'&&checkedRecipients.includes(openingSeat(r,dealer,spec.recipient,flow)))throw Error('A hand correction cannot give cards back to the same checked player.');
            if(played&&(spec.action==='restart'||spec.replacementFailure==='restart'||spec.target==='wholeTable'))throw Error('Whole-opening restarts and whole-table corrections must precede the opening play.');
            if(spec.condition==='require'&&['move','aside'].includes(spec.action))throw Error('A missing required card needs replacement or a restart.');
            const matches=openingSelector(spec),size=spec.target==='table'?planned.toTable:spec.target==='wholeTable'?table+planned.toTable:null;
            if(spec.condition==='require'&&(!deck.some(matches)||size===0||spec.target==='hands'&&(!checkedRecipients.length||checkedRecipients.some(i=>hands[i]+planned.allocation[i]===0))))throw Error('The selected cards cannot satisfy this requirement.');
            if(spec.condition==='require'&&spec.target==='hands'&&deck.filter(matches).length<checkedRecipients.length)throw Error('The deck has too few required cards for every selected hand.');
            if(spec.condition==='exclude'&&spec.action!=='aside'&&size!=null&&size>deck.filter(c=>!matches(c)).length)throw Error('The deck has too few allowed cards to satisfy this requirement.');
          }
          for(let i=0;i<n;i++){hands[i]+=planned.allocation[i];allotted[i]+=planned.allocation[i];}
          if(table!=null)table+=planned.toTable;stock-=planned.total;
          if(slots.some(slot=>slot.onTable&&!slot.up))warnings.push('Blind cards are preview-only. During play they enter the owner’s private hand.');
          visibility.push(...slots.filter(slot=>slot.group==='table').map(slot=>slot.up));hidden=visibility.filter(v=>!v).length;
          if(restrictions.length){conditional=true;countConditional=countConditional||restrictions.some(s=>['move','aside'].includes(s.action));warnings.push('Step '+step.id+': card requirements are checked against the actual dealt cards. Later quantities are provisional until corrections finish.');}
          result.after=stock;result.text=planned.allocation.filter((_,i)=>recipients.includes(i)).join(' / ')+' to selected hands · '+planned.toTable+' to table · '+stock+' in stock';
          result.conditional=conditional;
        }else if(step.kind==='bid'){
          if(!Number.isSafeInteger(step.min)||!Number.isSafeInteger(step.max)||step.min<1||step.max<step.min||step.max>30)throw Error('Use a bid range of whole numbers from 1 to 30.');
          if(typeof step.held!=='boolean')throw Error('Choose whether the bid must match a held card.');
          if(!hands[flow.opener])throw Error('The opening player needs a hand before bidding.');
          if(step.held&&!deck.some(c=>openingBidValues(c,r).some(v=>v>=step.min&&v<=step.max)))throw Error('No card in this deck can satisfy the bid.');
          hasBid=true;flow.bidder=flow.opener;result.text='Opening player bids '+step.min+'–'+step.max+(step.held?' using a held value':'');
        }else if(step.kind==='reveal'){
          if(!['all','top','count','until'].includes(step.amount))throw Error('Choose how many table cards to reveal.');
          if(step.amount==='count'&&(!Number.isSafeInteger(step.count)||step.count<1||!countConditional&&step.count>hidden))throw Error('Choose a positive reveal count no greater than the hidden table cards.');
          if(step.amount==='all')visibility.fill(true);
          else if(step.amount==='count'){let left=step.count;for(let i=visibility.length-1;i>=0&&left;i--)if(!visibility[i]){visibility[i]=true;left--;}}
          else if(visibility.length)visibility[visibility.length-1]=true;
          hidden=visibility.filter(v=>!v).length;
          if(step.amount==='until')conditional=true;
          result.text=step.amount==='all'?'Reveal all table cards':step.amount==='until'?'Reveal through the first non-jack':'Reveal '+(step.amount==='top'?'the top card':step.count+' hidden cards');
        }else if(step.kind==='play'){
          if(played)throw Error('Only one opening play is supported. Use hand replenishment for subsequent deals during play.');
          if(!['normal','bid'].includes(step.ruleType))throw Error('Choose normal play or following the bid.');
          if(step.ruleType==='bid'&&!hasBid)throw Error('Add a bid before the opening play that follows it.');
          if(!hands[flow.opener])throw Error('The opening player needs a card for the opening turn.');
          if(hidden&&r.tableMode!=='stack')throw Error('Reveal the face-down table cards before the opening play.');
          hands[flow.opener]--;played=true;table=null;conditional=true;result.text='Opening player takes one turn';
        }else if(step.kind==='begin'){
          ended=true;
          if(hands.every(h=>h===0))throw Error('Deal at least one playable hand before normal play begins.');
          if(hidden&&r.tableMode!=='stack')throw Error('Reveal the face-down table cards before normal play begins.');
          result.text='Begin normal play';
        }else throw Error('Unknown opening step: '+step.kind+'.');
      }catch(error){fail('Step '+step.id+': '+error.message,result);break;}
    }
    if(!errors.length&&assigned.size){
      const allNamed=new Set();
      for(const step of sequence){
        for(const id of [...(step.source?.kind==='cards'?step.source.cards||[]:[]),...Object.values(step.visual?.slots||{}).map(slot=>slot?.card).filter(Boolean)]){
          if(allNamed.has(id)){fail('The specified card '+id+' is assigned to more than one opening slot.');break;}
          allNamed.add(id);
        }
        if(errors.length)break;
      }
      if(!errors.length){
        for(const result of results){
          if(result.kind!=='deal')continue;
          const step=sequence.find(s=>s.id===result.id),future=visualAssignedIds(sequence,sequence.indexOf(step)+1);
          if(result.after<future.size){fail('Earlier allocations leave too few cards for later specified opening cards.',result);break;}
        }
      }
    }
    if(r.openingSequence!=null&&(r.familyCalls!=='none'||r.profileEconomy==='papillon'||r.profileOpening==='chkobba'))fail('This named opening has additional game-specific decisions. Keep its established opening or explicitly disable that protocol before replacing it.');
    if(r.openingSequence!=null&&r.openingCapture!=='none')fail('Opening capture awards require the established opening protocol.');
    if(r.openingSequence!=null&&sequence.some(s=>s.kind==='play')&&(r.sequenceResponse!=='none'||r.familyCalls!=='none'||r.multiHandCapture||r.orangeClaims||r.handDeclaration!=='none'))fail('This opening turn cannot share a response, declaration, multi-card, or heart-and-diamond claim protocol.');
    const refill=getReplenishment(r);
    if(!errors.length&&!countConditional){const conflict=replenishmentConflict(stock,n,refill);if(conflict)fail(conflict);}
    if(!errors.length){const conflict=openingDeclarationConflict(r,countConditional?null:hands,refill);if(conflict)fail(conflict);}
    if(!errors.length&&r.stockTurn&&!countConditional&&stock!==hands.reduce((a,b)=>a+b,0))fail('A stock-card second action needs one remaining stock card for every hand card at the end of the opening.');
    return {sequence,results,stock,table,hands,allotted,errors,warnings:[...new Set(warnings)],error:errors[0]||null,valid:!errors.length,playable:!errors.length,conditional,legacy:false};
  }
  function validateOpeningSettings(r,issue){
    if(r.openingSequence!=null){
      const preview=openingSequencePreview(r);
      if(preview.legacy)issue('error','An established opening descriptor cannot run as a custom sequence. Keep the established opening or replace it with explicit steps.',['openingSequence']);
      for(const message of preview.errors)issue('error',message,['openingSequence','replenishment','playerCount',r.deckCounts!=null?'deckCounts':'deckMode']);
      for(const message of preview.warnings)issue('warning',message,['openingSequence']);
    }
    if(r.replenishment!=null){
      const p=r.replenishment;
      if(!p||typeof p!=='object'||!['empty','turn','never'].includes(p.when)||!['equal','uneven','strict','table'].includes(p.final)||!['regular','zwicker','krypkasino'].includes(p.schedule)||p.when!=='never'&&(!Number.isSafeInteger(p.count)||p.count<1))issue('error','Choose a valid replenishment trigger, positive count, final-deal policy and schedule.',['replenishment']);
      if(r.familyCalls!=='none'||r.drawBeforePlay||r.stockTurn&&p.when!=='never')issue('error','This game-specific stock or turn protocol retains its established replenishment.',['replenishment','familyCalls','drawBeforePlay','stockTurn']);
      if(p.schedule==='zwicker'&&(r.playerCount!==4||makeDeck(r).length!==55||p.when!=='empty'))issue('error','The Zwicker replenishment schedule needs four players, 55 cards and empty-hand batches.',['replenishment','playerCount','deckMode']);
      if(p.schedule==='krypkasino'&&(makeDeck(r).length!==104||p.when!=='empty'))issue('error','The Krypkasino replenishment schedule needs 104 cards and empty-hand batches.',['replenishment','deckMode']);
      const declarationConflict=openingDeclarationConflict(r,null,p);if(declarationConflict)issue('error',declarationConflict,['replenishment','handDeclaration']);
      if(r.openingSequence==null){const preview=openingSequencePreview(r);if(!preview.legacy)for(const message of preview.errors)issue('error',message,['replenishment','playerCount','initialTableSize']);}
    }
  }
  function replenishmentConflict(stock,players,p,batch=0){
    if(p?.when!=='empty'||!Number.isSafeInteger(p.count)||p.count<1||!Number.isInteger(players)||players<1)return null;
    while(stock>0){
      const size=p.schedule==='zwicker'?(batch===0?4:5):p.schedule==='krypkasino'?4:p.count,full=players*size;
      if(stock>=full){stock-=full;batch++;continue;}
      if(p.final==='strict')return 'The remaining stock cannot be exhausted in complete replenishment batches.';
      if(p.final==='equal'&&stock%players)return 'The remaining stock cannot be divided into equal final hands. Choose another final-deal policy.';
      break;
    }
    return null;
  }
  function openingDeclarationConflict(r,hands,p){
    if(r.handDeclaration==='none')return null;
    const count=r.handDeclaration==='cirullone'?9:3;
    if(hands?.some(n=>n!==count))return 'The selected hand declaration requires every initial hand to contain '+count+' cards.';
    if(r.handDeclaration==='cirullone'&&p.when!=='never')return 'Cirullone declarations require nine-card hands dealt in full without replenishment.';
    if(p.when!=='never'&&p.when!=='legacy'&&(p.count!==count||p.schedule!=='regular'))return 'The selected hand declaration requires replenishment in '+count+'-card hands.';
    return null;
  }
  function openingRandom(state){
    const flow=state.openingFlow;flow.rngState=(Math.imul(flow.rngState>>>0,1664525)+1013904223)>>>0;
    return flow.rngState/4294967296;
  }
  function openingTableEntries(state){
    const entries=[...state.table,...(state.hiddenTable||[])],order=state.openingFlow?.tableOrder||[];
    return entries.slice().sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  }
  function exposeOpeningEntries(state,entries){
    const ids=new Set(entries.map(e=>e.id));
    state.table.push(...(state.hiddenTable||[]).filter(e=>ids.has(e.id)));
    state.hiddenTable=(state.hiddenTable||[]).filter(e=>!ids.has(e.id));
    const order=state.openingFlow?.tableOrder||[];state.table.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  }
  function openingCredit(state,card,seat){
    const flow=state.openingFlow,old=flow.credits[card.id];
    if(old!=null)flow.allotted[old]--;
    if(seat==null)delete flow.credits[card.id];
    else {flow.credits[card.id]=seat;flow.allotted[seat]++;}
  }
  function applyOpeningRequirement(state,spec,newEntries,recipients){
    const flow=state.openingFlow,matches=openingSelector(spec),ids=new Set(newEntries.map(e=>e.id));
    const scopes=spec.target==='hands'?recipients:[null];
    for(const seat of scopes){
      const refs=()=>seat!=null?state.players[seat].hand.map(card=>({card,seat})):openingTableEntries(state).filter(e=>e.type==='loose'&&(spec.target==='wholeTable'||ids.has(e.id))).map(entry=>({card:entry.card,entry}));
      let satisfied=false;
      for(let tries=0;tries<512;tries++){
        const current=refs(),selected=current.filter(ref=>matches(ref.card));
        const bad=spec.condition==='exclude'?selected:spec.condition==='limit'?selected.slice(spec.limit):selected.length?[]:current.slice(-1);
        if(spec.condition==='require'&&!current.length)throw Error('An empty card group cannot contain a required card.');
        if(!bad.length){satisfied=true;break;}
        if(spec.action==='restart'){const error=Error('Restart opening');error.openingRestart=true;throw error;}
        for(const ref of bad){
          const old=ref.card,wasPublic=ref.entry?state.table.some(e=>e.id===ref.entry.id):(state.players[ref.seat].exposedCardIds||[]).includes(old.id);
          if(ref.seat!=null){const p=state.players[ref.seat];p.hand=p.hand.filter(c=>c.id!==old.id);p.exposedCardIds=(p.exposedCardIds||[]).filter(id=>id!==old.id);openingCredit(state,old,null);}
          else if(spec.action==='aside'){state.table=state.table.filter(e=>e.id!==ref.entry.id);state.hiddenTable=(state.hiddenTable||[]).filter(e=>e.id!==ref.entry.id);}
          if(spec.action==='replace'){
            const index=spec.placement==='buried'&&state.stock.length>1?1+Math.floor(openingRandom(state)*(state.stock.length-1)):0;
            state.stock.splice(index,0,old);if(spec.placement==='shuffle')state.stock=shuffle(state.stock,()=>openingRandom(state));
          }else if(spec.action==='move'){
            const recipient=openingSeat(state.rules,state.dealer,spec.recipient,flow);state.players[recipient].hand.push(old);
            if(spec.credit!==false)openingCredit(state,old,recipient);
            if(wasPublic){const p=state.players[recipient];p.exposedCardIds=[...new Set([...(p.exposedCardIds||[]),old.id])];}
          }else {state.setAside.push(old);if(!wasPublic||(spec.timing||'before')==='before')(state.hiddenAsideIds??=[]).push(old.id);}
          if(spec.action!=='aside'){
            if(!state.stock.length)throw Error('The card correction needs a replacement, but the stock is empty.');
            const replacement=takeOpeningRandom(state,visualAssignedIds(state.rules.openingSequence,flow.index+1));
            if(spec.replacementFailure==='restart'&&(spec.condition==='require'?!matches(replacement):matches(replacement))){const error=Error('Restart opening');error.openingRestart=true;throw error;}
            if(ref.seat!=null){const p=state.players[ref.seat];p.hand.push(replacement);openingCredit(state,replacement,ref.seat);if(wasPublic)(p.exposedCardIds??=[]).push(replacement.id);}
            else ref.entry.card=replacement;
          }
          const visibility=(spec.timing||'before')==='after'&&wasPublic;
          flow.events.push({step:flow.index,action:spec.action,...(visibility?{card:cardName(old)}:{}),message:(visibility?cardName(old):'A card')+(spec.action==='replace'?' was returned to stock and replaced.':spec.action==='move'?' was transferred and replaced.':' was set aside.')});
          if(flow.events.length>100)flow.events.shift();
        }
      }
      if(!satisfied)throw Error('The opening card requirement could not be satisfied after 512 corrections.');
    }
  }
  function executeOpeningDeal(state,step){
    const flow=state.openingFlow,recipients=openingRecipients(state.rules,state.dealer,step,flow);
    const plan=openingAllocation(step,state.stock.length,recipients,flow.allotted,state.players.length),source=step.source||{kind:'stock'};
    const slots=openingDealSlots(step,plan,openingOrder(state.rules,state.dealer),recipients),checkedRecipients=step.visual?.counts?recipients.filter(i=>plan.allocation[i]>0):recipients;
    if(source.kind==='cards'&&source.cards.length!==plan.total)throw Error('The specified card list does not match this step’s actual allocation.');
    if(Object.keys(step.visual?.slots||{}).some(key=>!slots.some(slot=>slot.key===key)))throw Error('A visual card assignment no longer fits this deal.');
    const reserved=visualAssignedIds(state.rules.openingSequence,flow.index);
    for(const slot of slots)if(slot.card)reserved.add(slot.card);
    const take=slot=>{
      if(!state.stock.length)throw Error('The opening deal has exhausted its stock.');
      if(!slot.card)return takeOpeningRandom(state,reserved);
      const id=slot.card,exact=state.stock.findIndex(c=>c.id===id),index=exact>=0?exact:String(id).includes('@')||step.visual?.slots?.[slot.key]?.card?-1:state.stock.findIndex(c=>cardKey(c)===id);
      if(index<0)throw Error('The specified card '+id+' is no longer in stock.');
      return state.stock.splice(index,1)[0];
    };
    const entries=[],exposedIds=new Set();state.hiddenTable=state.hiddenTable||[];
    for(const slot of slots){
      const card=take(slot);
      if(slot.group==='table'){
        const entry={id:'t'+state.nextId++,type:'loose',card};entries.push(entry);state.hiddenTable.push(entry);flow.tableOrder.push(entry.id);
        if(slot.up)exposedIds.add(entry.id);
      }else{
        const player=state.players[slot.seat];player.hand.push(card);openingCredit(state,card,slot.seat);
        if(slot.up)(player.exposedCardIds??=[]).push(card.id);
        else if(slot.onTable)(flow.privateTable??=[]).push(card.id);
      }
    }
    for(const spec of openingRestrictions(step))if((spec.timing||'before')==='before')applyOpeningRequirement(state,spec,entries,checkedRecipients);
    const present=entries.filter(e=>state.table.includes(e)||state.hiddenTable.includes(e));
    if(!step.visual?.slots&&step.visible==='count'&&step.exposed>present.length)throw Error('Card corrections left fewer table cards than the requested face-up count.');
    const expose=step.visual?.slots?present.filter(e=>exposedIds.has(e.id)):present.slice(present.length-(step.visible==='up'?present.length:step.visible==='top'?Math.min(1,present.length):step.visible==='count'?step.exposed:0));
    if(expose.length)exposeOpeningEntries(state,expose);
    for(const spec of openingRestrictions(step))if(spec.timing==='after')applyOpeningRequirement(state,spec,entries,checkedRecipients);
    applyDealSentences(state,step);
    // Later corrections must not silently undo an earlier requirement.
    for(const spec of openingRestrictions(step)){
      const matches=openingSelector(spec),groups=spec.target==='hands'?checkedRecipients.map(i=>state.players[i].hand):[openingTableEntries(state).filter(e=>e.type==='loose'&&(spec.target==='wholeTable'||entries.some(x=>x.id===e.id))).map(e=>e.card)];
      if(groups.some(cards=>{const count=cards.filter(matches).length;return spec.condition==='exclude'?count>0:spec.condition==='require'?count===0:count>spec.limit;}))throw Error('The opening card requirements conflict after correction.');
    }
    state.dealNumber=1;state.pluckUsed=state.players.map(()=>false);
  }
  function executeOpeningReveal(state,step){
    const ordered=openingTableEntries(state).slice().reverse(),hidden=new Set((state.hiddenTable||[]).map(e=>e.id));let entries=[];
    if(step.amount==='all')entries=ordered;
    else if(step.amount==='top')entries=ordered.slice(0,1);
    else if(step.amount==='count'){
      entries=ordered.filter(e=>hidden.has(e.id)).slice(0,step.count);
      if(entries.length!==step.count)throw Error('There are fewer hidden table cards than the reveal count.');
    }else for(const entry of ordered){entries.push(entry);if(entry.type!=='loose'||entry.card.rank!==11)break;}
    exposeOpeningEntries(state,entries);
  }
  function openingBidValues(card,rules){const values=cardValues(card,rules,'hand');return values.length?values:card.suit==='X'?[]:[card.rank];}
  function legalOpeningBids(state){
    if(state.openingFlow&&state.opening?.stage==='bid'){
      const step=state.rules.openingSequence[state.openingFlow.index],hand=state.players[state.opening.bidder].hand;
      return Array.from({length:step.max-step.min+1},(_,i)=>step.min+i).filter(value=>!step.held||hand.some(c=>openingBidValues(c,state.rules).includes(value))).map(value=>({kind:'bid',value}));
    }
    return legalSeepBids(state);
  }
  function restartOpeningSequence(state){
    const flow=state.openingFlow;
    if(flow.played)throw Error('The opening cannot restart after a card has been played.');
    if(++flow.attempts>512)throw Error('Unable to satisfy the opening requirements after 512 complete deals.');
    state.stock=shuffle(makeDeck(state.rules),()=>openingRandom(state));state.table=[];state.hiddenTable=[];state.setAside=[];state.hiddenAsideIds=[];
    flow.privateTable=[];state.unclaimed=[];
    for(const player of state.players){player.hand=[];player.exposedCardIds=[];player.captured=[];}
    flow.index=0;flow.allotted=state.players.map(()=>0);flow.credits={};flow.tableOrder=[];flow.bid=null;flow.bidder=null;
    state.opening=null;state.turn=flow.opener;state.dealNumber=0;state.nextId=1;
  }
  function continueOpeningSequence(state){
    const flow=state.openingFlow,steps=state.rules.openingSequence;
    while(flow.index<steps.length){
      const step=steps[flow.index];
      try{
        if(step.kind==='deal')executeOpeningDeal(state,step);
        else if(step.kind==='reveal')executeOpeningReveal(state,step);
        else if(step.kind==='bid'){
          flow.bidder=flow.opener;state.turn=flow.bidder;state.opening={stage:'bid',bidder:flow.bidder,bid:flow.bid,sequence:true,hiddenTableCount:(state.hiddenTable||[]).length};
          if(!legalOpeningBids(state).length)throw Error('The opening player has no legal bid. Add a hand requirement before bidding.');
          state.lastAction='Opening player must bid '+step.min+'–'+step.max+'.';return;
        }else if(step.kind==='play'){
          if(flow.played)throw Error('Only one opening play is allowed.');
          if(!state.players[flow.opener].hand.length)throw Error('The opening player has no card to play.');
          if((state.hiddenTable||[]).length&&state.rules.tableMode!=='stack')throw Error('Reveal the table before the opening play.');
          state.turn=flow.opener;state.opening={stage:'play',bidder:flow.bidder??flow.opener,bid:flow.bid,sequence:true,ruleType:step.ruleType,hiddenTableCount:(state.hiddenTable||[]).length};
          if(step.ruleType==='bid'&&flow.bid==null)throw Error('The opening turn needs a previous bid.');
          state.lastAction='Opening player takes one turn'+(step.ruleType==='bid'?' following the bid of '+flow.bid:'')+'.';return;
        }else if(step.kind==='begin'){
          if((state.hiddenTable||[]).length&&state.rules.tableMode!=='stack')throw Error('Reveal the table before normal play begins.');
          if(state.players.every(p=>!p.hand.length))throw Error('Normal play cannot begin with every hand empty.');
          const conflict=replenishmentConflict(state.stock.length,state.players.length,getReplenishment(state.rules));if(conflict)throw Error(conflict);
          const declarationConflict=openingDeclarationConflict(state.rules,state.players.map(p=>p.hand.length),getReplenishment(state.rules));if(declarationConflict)throw Error(declarationConflict);
          if(state.rules.stockTurn&&state.stock.length!==state.players.reduce((sum,p)=>sum+p.hand.length,0))throw Error('The remaining stock must contain one card for every hand card in this stock-action game.');
          state.openingAllotments=flow.allotted.slice();state.openingEvents=flow.events.slice();
          state.turn=flow.played?flow.turnAfterPlay:flow.opener;state.opening=null;state.openingFlow=null;state.replenishmentNumber=0;
          for(let i=0;i<state.players.length&&!state.players[state.turn].hand.length;i++)state.turn=seatAfter(state.rules,state.turn);
          if(captureFamilyEnabled(state.rules)){state.family.batch=1;familyPrepareTurn(state);}
          return;
        }else throw Error('This opening step cannot be executed.');
        flow.index++;
      }catch(error){if(error.openingRestart){restartOpeningSequence(state);continue;}throw Error('Opening step '+step.id+': '+error.message);}
    }
    throw Error('The opening sequence needs a final Begin normal play step.');
  }
  function beginOpeningSequence(state,random){
    state.openingFlow={index:0,opener:seatAfter(state.rules,state.dealer),bidder:null,bid:null,played:false,turnAfterPlay:null,allotted:state.players.map(()=>0),credits:{},tableOrder:[],events:[],attempts:0,rngState:Math.floor(random()*4294967296)>>>0};
    state.hiddenTable=[];
    if(captureFamilyEnabled(state.rules))state.family={bonus:state.players.map(()=>0),stage:'play',hiddenCapturedIds:state.players.map(()=>[]),captureSets:state.players.map(()=>[]),batch:0};
    continueOpeningSequence(state);
  }
  function completeOpeningTurn(state,playerIndex){
    if(!state.openingFlow||state.opening?.stage!=='play')return false;
    const flow=state.openingFlow;flow.played=true;flow.turnAfterPlay=seatAfter(state.rules,playerIndex);flow.index++;
    state.opening=null;state.buildingTurn=null;continueOpeningSequence(state);return true;
  }
  function useCustomReplenishment(state){return state.rules.replenishment!=null||state.rules.openingSequence!=null;}
  function hasPlayableStock(state){
    if(!state.stock.length)return false;
    if(state.openingFlow||state.rules.stockTurn||state.rules.drawBeforePlay)return true;
    return !useCustomReplenishment(state)||getReplenishment(state.rules).when!=='never';
  }
  function replenishHands(state,playerIndex=null){
    if(state.openingFlow)return false;
    const p=getReplenishment(state.rules),n=state.players.length;
    if(p.when==='never'||p.when==='legacy'||!state.stock.length)return false;
    if(p.when==='turn'){
      if(playerIndex==null)return false;
      const hand=state.players[playerIndex].hand;let dealt=false;
      while(state.stock.length&&hand.length<p.count){hand.push(state.stock.pop());dealt=true;}
      if(state.knownStockBottom&&!state.stock.some(c=>c.id===state.knownStockBottom.id))state.knownStockBottom=null;
      return dealt;
    }
    if(state.players.some(player=>player.hand.length))return false;
    const batch=state.replenishmentNumber||0,size=p.schedule==='zwicker'?(batch===0?4:5):p.schedule==='krypkasino'?4:p.count;
    let count=Math.min(state.stock.length,n*size);
    if(p.final==='strict'&&count<n*size)throw Error('The remaining stock does not form a complete replenishment batch.');
    if(p.final==='equal'&&count%n)throw Error('The remaining stock cannot form equal final hands.');
    if(p.final==='table')count-=count%n;
    for(const player of state.players){player.declarationBlocked=false;player.declaredGroup=[];player.exposedCardIds=[];}
    for(let i=0;i<count;i++)state.players[seatAfter(state.rules,state.dealer,i+1)].hand.push(state.stock.pop());
    if(p.final==='table'&&state.stock.length<n)while(state.stock.length)state.table.push({id:'t'+state.nextId++,type:'loose',card:state.stock.pop()});
    if(state.knownStockBottom&&!state.stock.some(c=>c.id===state.knownStockBottom.id))state.knownStockBottom=null;
    state.replenishmentNumber=batch+1;state.dealNumber=(state.dealNumber||0)+1;state.pluckUsed=state.players.map(()=>false);
    if(state.rules.removeCourtsOnDeal){const courts=state.table.filter(e=>e.type==='loose'&&e.card.rank>=11&&e.card.rank<=13);state.setAside.push(...courts.flatMap(cardsInElement));state.table=state.table.filter(e=>!courts.includes(e));}
    if(state.family)state.family.batch=(state.family.batch||0)+1;
    return count>0;
  }
  function makeState(rules = rulesFor(), dealer = null, scores = [], round = 1, random = Math.random) {
    rules=normalizeRules(rules);
    const validation=validateRules(rules);
    if(!validation.playable)throw new Error([...validation.errors,...validation.unavailable].join(' '));
    const n=rules.playerCount;
    dealer=dealer==null?(rules.turnDirection===-1?1:n-1):((dealer%n)+n)%n;
    const state = {
      rules: { ...rules }, players: Array.from({length:n},(_,i)=>({
        name:i===0?'You':'Bot '+i,
        hand:[],captured:[],sweeps:0,captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0,identical:0,sweepSetup:0},score:scores[i]||0,...(rules.seepRules?{sweepPoints:0}:{})
      })), table: [], stock: shuffle(makeDeck(rules), random),
      dealer, turn: seatAfter(rules,dealer), lastCapture: null, nextId: 1, extraTurnFor: null, lastActor: null, unclaimed: [],
      previousPlay:null, scoreCarry:{cards:0},dealNumber:0,setAside:[],buildSignals:[],
      round, phase: 'playing', result: null, lastAction: 'New hand dealt.',
      log: [], moveNumber: 0
    };
    if(rules.openingSequence!=null){if(rules.seepRules)state.seepLead=(scores[0]||0)-(scores[1]||0);beginOpeningSequence(state,random);}
    else if(captureFamilyEnabled(rules)){beginCaptureFamily(state,random);}
    else if(rules.seepRules){
      state.seepLead=(scores[0]||0)-(scores[1]||0);
      beginSeepOpening(state,random);
    }else if(!dealProfileOpening(state,random))drawCards(state, true, random);
    if(rules.profileEconomy==='papillon'){
      state.profilePool=20*n;state.papillonCandidates=[];state.lastSpread=null;state.papillonCardCarry=1;
      for(const p of state.players)p.profilePoints=-20;
    }
    if(!rules.seepRules&&rules.openingCapture==='total15'){
      const cards=state.table.map(e=>e.card);let sums=new Set([0]);
      for(const card of cards){const next=new Set();for(const n of sums)for(const v of rules.profileOpening==='cirulla'&&cardKey(card)==='H7'?Array.from({length:10},(_,i)=>i+1):tableCardValues(card,rules))if(n+v<=30)next.add(n+v);sums=next;}
      const sweeps=sums.has(30)?2:sums.has(15)?1:0;
      if(sweeps){
        state.players[dealer].captured.push(...cards);state.players[dealer].sweeps+=sweeps;state.table=[];state.lastCapture=dealer;
        state.lastAction=state.players[dealer].name+' captured the opening table for '+sweeps+' sweep'+(sweeps===1?'':'s')+'.';
        state.log.push(state.lastAction);
      }
    }
    if(rules.replenishment!=null&&!state.openingFlow){const conflict=replenishmentConflict(state.stock.length,n,getReplenishment(rules));if(conflict)throw Error(conflict);}
    return state;
  }
  function newMatch(rules = rulesFor(), random = Math.random, dealer = null) {
    return makeState(rules, dealer, [], 1, random);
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
    const schedule=state.rules.dealSchedule||'regular';
    const batch=state.dealNumber||0;
    state.dealNumber=batch+1;state.pluckUsed=state.players.map(()=>false);
    if(initial&&['basra','pasur'].includes(state.rules.initialTableRule)){
      specialOpeningDeal(state,random);return;
    }
    if (initial) {
      const rule=state.rules.initialTableRule||'any',deferred=[];
      for(let i=0;i<(state.rules.initialTableSize??4);i++){
        let card;
        while(state.stock.length){
          const c=state.stock.pop(),same=state.table.filter(e=>e.card.rank===c.rank).length;
          const bad=rule==='distinct-nonpoints'?(same>0||c.rank===1||cardKey(c)==='D10'||cardKey(c)==='S2'):
            rule==='no-three-faces'?(c.rank>=11&&c.rank<=13&&same>=2):rule==='no-three-kings'?(c.rank===13&&same>=2):false;
          if(bad){deferred.push(c);continue;}card=c;break;
        }
        if(!card)throw Error('Unable to deal a legal starting table.');
        state.table.push({id:`t${state.nextId++}`,type:'loose',card});
      }
      state.stock.unshift(...deferred);
    }
    const size=schedule==='zwicker'?[4,4,5][batch]||5:schedule==='krypkasino'?(initial?state.rules.handSize:4):state.rules.handSize||4;
    let count=state.rules.dealMode==='full'?state.stock.length:Math.min(state.stock.length,state.players.length*size);
    if(state.rules.remainderMode==='table')count-=count%state.players.length;
    for(const p of state.players){p.declarationBlocked=false;p.declaredGroup=[];p.exposedCardIds=[];}
    // Alternate from the nondealer, including a legal smaller/unequal final batch.
    for(let i=0;i<count;i++)state.players[seatAfter(state.rules,state.dealer,1+i)].hand.push(state.stock.pop());
    if(state.rules.remainderMode==='table'&&state.stock.length<state.players.length)
      while(state.stock.length)state.table.push({id:`t${state.nextId++}`,type:'loose',card:state.stock.pop()});
    if(state.rules.profileEconomy==='papillon')state.turn=seatAfter(state.rules,state.dealer);
    if(state.rules.removeCourtsOnDeal){const courts=state.table.filter(e=>e.type==='loose'&&e.card.rank>=11&&e.card.rank<=13);state.setAside=(state.setAside||[]).concat(courts.flatMap(cardsInElement));state.table=state.table.filter(e=>!courts.includes(e));}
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
    let own=table.filter(element=>element.type==='build'&&buildOwners(element).includes(player));
    if(state.rules.mutableBuilds)own=own.filter((b,i)=>own.findIndex(x=>x.value===b.value)===i);
    const values = hand.map(card => cardValues(card, state.rules));
    const obligations = own.map(element => ({
      value: element.value,
      choices: values.flatMap((possible, index) => (element.protected?canCaptureProtected(element,hand[index],state.rules):possible.includes(element.value)) ? [index] : [])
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
    if(power==='jackSweep'&&card.rank===11||power==='jokerSweep'&&card.suit==='X')return table.length?[table.map(e=>e.id)]:[];
    if(power==='cirullaAce'&&profileCardValue(card,rules)===1&&!loose.some(e=>profileCardValue(e.card,rules)===1))return table.length?[table.map(e=>e.id)]:[];
    if(power==='basra'){
      if(card.rank===11||cardKey(card)==='D7')return table.length?[table.map(e=>e.id)]:[];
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
      for(const value of tableCardValues(item.card,rules))for(const sum of sums)if(sum+value<=maximum)next.add(sum+value);
      sums=next;if(!sums.size)break;
    }
    const value=targets.find(target=>sums.has(target));
    return value===undefined?{ok:false,reason:'The played card and selected table cards must total '+rules.captureTotal+'.'}:{ok:true,value,captureRule:'total'};
  }
  function describeCapture(selection,card,rules,table=selection){
    if(!selection.length)return {ok:false,reason:'Select at least one table card to capture.'};
    if(selection.some(e=>e.protected))return selection.length===1&&canCaptureProtected(selection[0],card,rules)?{ok:true}:{ok:false,reason:'A protected pile must be captured whole and alone by a legal matching or additive partition.'};
    if(rules.distinctCaptureRanks&&selection.flatMap(cardsInElement).length>1){
      const ranks=[card,...selection.flatMap(cardsInElement)].map(c=>c.declaredValue??c.rank);
      if(new Set(ranks).size!==ranks.length)return {ok:false,reason:'A multi-card Yorùbá capture must contain distinct ranks, different from the played card.'};
    }
    if((rules.profileCapture||'standard')!=='standard'){
      const ids=selection.map(e=>e.id).sort().join(',');
      return profileCaptureOptions(table,card,rules).some(option=>option.slice().sort().join(',')===ids)?{ok:true}:{ok:false,reason:'The selection does not form a legal '+rules.profileCapture+' capture.'};
    }
    if(rules.allMatchingFaces&&!cardValues(card,rules).length&&selection.every(e=>e.type==='loose'&&rankMatch(e.card,card,rules)))return {ok:true};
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
  function rankCaptureValid(selection,card,rules){
    return !!selection.length&&selection.every(e=>e.type==='loose'&&rankMatch(e.card,card,rules))&&
      (selection.length===1||rules.allMatchingFaces||rules.rankCaptureCount==='odd'&&rules.captureGroups!=='one'&&selection.length%2===1);
  }
  function* rankCaptureMoves(table,card,rules,stop=()=>false){
    const matching=table.filter(e=>e.type==='loose'&&rankMatch(e.card,card,rules));
    for(const item of matching){if(stop())return;yield {kind:'capture',cardId:card.id,targetIds:[item.id]};}
    if(rules.allMatchingFaces||rules.rankCaptureCount==='odd'&&rules.captureGroups!=='one')for(const set of handSelections(matching,rules.allMatchingFaces?2:3,matching.length,stop))if(rules.allMatchingFaces||set.length%2===1)yield {kind:'capture',cardId:card.id,targetIds:set.map(e=>e.id)};
  }
  function profileCaptureOptions(table,card,rules,stop=()=>false){
    const result=[],seen=new Set(),loose=table.filter(e=>e.type==='loose'),matches=loose.filter(e=>e.card.rank===card.rank);
    const add=ids=>{const key=ids.slice().sort().join(',');if(ids.length&&!seen.has(key)){seen.add(key);result.push(ids);}};
    const subsets=items=>Array.from({length:1<<items.length},(_,bits)=>items.filter((_,i)=>bits&(1<<i)).map(e=>e.id));
    if(rules.profileCapture==='papillon'){
      for(const item of matches)add([item.id]);
      if(matches.length===3)add(matches.map(e=>e.id));
      if(card.rank>=2&&card.rank<=9){
        const entries=loose.filter(e=>e.card.rank<10).map(e=>({id:e.id,values:[e.card.rank]}));
        for(const ids of exactSumSelections(entries,card.rank,stop))add(ids);
      }
      return result;
    }
    for(const ids of subsets(matches))add(ids);
    if(card.rank<=10)for(const total of [8,10]){
      const entries=loose.filter(e=>e.card.rank<total).map(e=>({id:e.id,values:[e.card.rank]}));
      const equal=loose.filter(e=>e.card.rank===total);
      for(const ids of exactSumSelections(entries,total-card.rank,stop)){
        if(rules.profileCapture==='snitchems')add(ids);
        for(const extras of subsets(equal))if(extras.length)add([...ids,...extras]);
      }
    }
    return result;
  }
  function papillonCanCapture(state){
    if(state.papillonForcedSpread===state.turn)return false;
    const hand=state.players[state.turn].hand;
    if(hand.length===3&&hand.every(c=>c.rank===hand[0].rank)&&state.table.some(e=>e.type==='loose'&&e.card.rank===hand[0].rank))return true;
    return hand.some(card=>profileCaptureOptions(state.table,card,state.rules).length>0);
  }
  function canCaptureProtected(element,card,rules){
    const loose=cardsInElement(element).map((c,i)=>({id:'esun-'+i,type:'loose',card:c}));
    return describeCapture(loose,card,{...rules,protectedBuilds:false,allMatchingFaces:!rules.distinctCaptureRanks}).ok;
  }
  function describeProtectedBuild(selection,card,remainingHand,rules,value){
    if(!selection.length||selection.some(e=>e.type!=='loose'))return {ok:false,reason:'Form a protected pile from a hand card and loose table cards; existing protected piles cannot be changed.'};
    const cards=[card,...selection.flatMap(cardsInElement)],element={type:'build',value,groups:[cards],protected:true};
    const witness=remainingHand.find(c=>(cardValues(c,rules).length?cardValues(c,rules):[c.rank]).includes(value)&&canCaptureProtected(element,c,rules));
    if(!witness)return {ok:false,reason:'Keep a card that can legally capture the whole protected pile.'};
    return {ok:true,build:{value,groups:[cards],protected:true,operation:'create',kind:'protected'}};
  }
  function* protectedBuildMoves(state,card,stop=()=>false){
    const loose=state.table.filter(e=>e.type==='loose'),rules=state.rules,seen=new Set();
    const remainingHand=state.players[state.turn].hand.filter(c=>c.id!==card.id);
    if(!remainingHand.length)return;
    function* emit(ids){
      if(!ids.length||stop())return;
      const key=ids.slice().sort().join(',');if(seen.has(key))return;seen.add(key);
      yield* legalBuildOptions(state,card.id,ids);
    }
    // For ordinary Esun, enumerate unions of genuine capture groups. A
    // modulo-sum or arbitrary subset search would examine billions of
    // impossible piles on a crowded table (for example many sixes for a
    // seven), although each individual complete group is easy to find.
    if((rules.captureRule||'match')==='match'&&(rules.cardPowers||'none')==='none'&&(rules.profileCapture||'standard')==='standard'){
      for(const witness of remainingHand){
        if(stop())return;
        const targets=cardValues(witness,rules),playedValues=cardValues(card,rules,'table');
        if(!targets.length){
          if(rules.distinctCaptureRanks||!rules.directCapture||!rankMatch(card,witness,rules))continue;
          const matches=loose.filter(e=>rankMatch(e.card,witness,rules));
          function* faces(start,ids){
            yield* emit(ids);
            for(let i=start;i<matches.length&&!stop();i++)yield* faces(i+1,[...ids,matches[i].id]);
          }
          yield* faces(0,[]);continue;
        }
        if(rules.distinctCaptureRanks&&card.rank===witness.rank)continue;
        for(const target of targets){
          const entries=loose.filter(e=>!rules.distinctCaptureRanks||e.card.rank!==witness.rank&&e.card.rank!==card.rank)
            .map(e=>({id:e.id,values:cardValues(e.card,rules,'table').filter(v=>v<=target)})).filter(e=>e.values.length);
          const validRanks=ids=>!rules.distinctCaptureRanks||new Set([card.rank,...ids.map(id=>loose.find(e=>e.id===id).card.rank)]).size===ids.length+1;
          function* wholeGroups(available){
            for(const ids of exactSumSelections(available,target,stop))
              if((ids.length===1?rules.directCapture:rules.additiveCapture)&&validRanks(ids))yield ids;
          }
          function* extend(ids,previous=''){
            if(stop()||!validRanks(ids))return;
            yield* emit(ids);
            if(rules.captureGroups==='one')return;
            const available=entries.filter(e=>!ids.includes(e.id));
            for(const group of wholeGroups(available)){
              const key=group.slice().sort().join(',');if(key<=previous)continue;
              yield* extend([...ids,...group],key);
            }
          }
          for(const value of playedValues){
            if(value===target&&rules.directCapture)yield* extend([]);
            else if(value<target&&rules.additiveCapture)
              for(const ids of exactSumSelections(entries,target-value,stop))yield* extend(ids);
          }
        }
      }
      return;
    }
    // Custom card powers can have non-additive capture semantics.
    function* walk(start,ids){
      yield* emit(ids);
      for(let i=start;i<loose.length&&!stop();i++)yield* walk(i+1,[...ids,loose[i].id]);
    }
    yield* walk(0,[]);
  }
  function describeMatchingCapture(selection, card, rules) {
    if (!selection.length) return { ok:false, reason:'Select at least one table card to capture.' };
    if(rules.directCapture===false||rules.additiveCapture===false||rules.captureGroups==='one'||rules.additiveBuilds){
      return describeCustomCapture(selection,card,rules);
    }
    const playedValues = cardValues(card, rules);
    if (!playedValues.length) {
      if(!rankCaptureValid(selection,card,rules)) {
        return { ok:false, reason:'Select the permitted number of matching non-numerical rank cards.' };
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
    if(!played.length)return direct&&rankCaptureValid(selection,card,rules)
      ?{ok:true}:{ok:false,reason:'Non-numerical face cards require a direct rank match.'};
    for(const target of played){
      const fixed=selection.filter(e=>e.type==='build'&&(!rules.additiveBuilds||e.groups.length!==1));
      if(fixed.some(e=>e.value!==target))continue;
      const entries=selection.filter(e=>!fixed.includes(e));
      const choices=entries.map(e=>{
        const vals=e.type==='build'?[e.value]:tableCardValues(e.card,rules);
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
    for(const item of state.table)if(item.protected&&canCaptureProtected(item,card,state.rules))yield {kind:'capture',cardId:card.id,targetIds:[item.id]};
    if((state.rules.profileCapture||'standard')!=='standard'){
      for(const ids of profileCaptureOptions(state.table,card,state.rules,stop))yield {kind:'capture',cardId:card.id,targetIds:ids};
      return;
    }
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
        const entries=state.table.filter(e=>e.type==='loose').map(e=>({id:e.id,values:tableCardValues(e.card,state.rules).filter(v=>v<=target)})).filter(e=>e.values.length);
        for(const ids of exactSumSelections(entries,target,stop)){
          const key=ids.slice().sort().join(',');if(seen.has(key))continue;seen.add(key);
          yield {kind:'capture',cardId:card.id,targetIds:ids};
        }
      }
      if(captureRule==='total')return;
    }
    const vals=cardValues(card,state.rules);
    if(!vals.length){
      yield* rankCaptureMoves(state.table,card,state.rules,stop);
      return;
    }
    for(const target of vals){
      const entries=[...state.table.filter(x=>x.type==='build'&&(x.value===target||state.rules.additiveBuilds&&x.groups.length===1&&x.value<target)).map(x=>({id:x.id,values:[x.value]})),
        ...state.table.filter(x=>x.type==='loose').map(x=>({id:x.id,values:tableCardValues(x.card,state.rules).filter(v=>v<=target)})).filter(x=>x.values.length)];
      for(const ids of hintSubsets(entries,target,[0],false,stop)){
        const key=ids.slice().sort().join(',');if(seen.has(key))continue;seen.add(key);
        yield {kind:'capture',cardId:card.id,targetIds:ids};
      }
    }
  }
  function capturePolicy(state,action,card,selected){
    const rules=state.rules;
    if(action.kind==='trail'&&rules.profileEconomy==='papillon')return 'Papillon uses a whole-hand spread when no capture is possible.';
    if(action.kind==='trail'&&rules.captureFromAnyHand){
      for(const held of state.players[state.turn].hand)for(const move of rawCaptureMoves(state,held))
        if(validateAction(state,move,true).ok)return 'A card in your hand can capture; choose a legal capture.';
    }
    if(action.kind==='capture'&&rules.requireAllDirect){
      const values=cardValues(card,rules),ids=new Set(selected.map(e=>e.id));
      if(state.table.some(e=>e.type==='loose'&&!ids.has(e.id)&&(values.length?tableCardValues(e.card,rules).some(v=>values.includes(v)):rankMatch(e.card,card,rules))))return 'Include every matching loose table card.';
    }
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
  function redSuit(card){
    if(card.suit!=='X')return card.suit==='H'||card.suit==='D';
    if(card.jokerColor==='red'||card.jokerColor==='black')return card.jokerColor==='red';
    return ['X2','X4','X6'].includes(cardKey(card));
  }
  function constructionValues(card,rules,context='hand'){
    const sign=rules.colorArithmetic&&redSuit(card)?-1:1;
    return cardValues(card,rules,context).map(v=>v*sign);
  }
  function signedTotals(cards,rules){
    let totals=new Set([0]);
    for(const {card,context='table'} of cards){
      const vals=constructionValues(card,rules,context);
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
    if(cards.length===1)return cardValues(cards[0].card,rules,cards[0].context||'table').includes(target)?target:null;
    if(!cards.length)return null;
    const red=cards.filter(x=>redSuit(x.card)).length,black=cards.length-red;
    if(red&&!rules.subtractiveBuilds||black>1&&rules.additiveBuilding===false)return null;
    const totals=signedTotals(cards,rules);
    return totals.has(target)?target:rules.negativeBuilds&&rules.subtractiveBuilds&&totals.has(-target)?-target:null;
  }
  function coloredPartition(cards,target,desired,rules){
    if(!cards.length||cards.some(x=>!cardValues(x.card,rules,x.context||'table').length))return null;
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
    if(!cards.length||cards.some(x=>!cardValues(x.card,rules,x.context||'table').includes(target)))return null;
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
    if (loose.some(x => !cardValues(x.card,rules,x.context||'table').length)) {
      return {ok:false,reason:'Face cards need numerical Royal values to form builds.'};
    }
    if(rules.raiseWithTableCards&&loose.length&&rules.additiveBuilding!==false&&!rules.colorArithmetic){
      const changed=builds.filter(b=>b.value!==requestedValue),matching=builds.filter(b=>b.value===requestedValue);
      if(changed.length===1&&changed[0].groups.length===1&&requestedValue>changed[0].value&&(!matching.length||rules.multipleBuilds)&&requestedMode!=='extend'&&requestedMode!=='multiple'){
        const additions=constructionPartition([{card,context:'hand'},...loose],requestedValue-changed[0].value,'single',rules);
        if(additions)return {ok:true,build:{value:requestedValue,groups:[[...cardsInElement(changed[0]),...additions[0]],...matching.flatMap(b=>b.groups)],kind:matching.length?'multiple':'single',operation:matching.length?'merge':'raise'}};
      }
    }
    if (builds.length > 1) {
      // One contributed hand card must raise exactly one single build.
      // Other selected builds may join only at their unchanged value.
      if(requestedMode!=='merge'||!rules.multipleBuilds)
        return {ok:false,reason:'A raise-and-merge requires Multiple Builds.'};
      const lower=builds.filter(b=>b.value!==requestedValue);
      const matching=builds.filter(b=>b.value===requestedValue);
      if(!lower.length&&rules.mergeSameValue){
        const extra=constructionPartition([{card,context:'hand'},...loose],requestedValue,'any',rules);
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
      let groups = constructionPartition([{card,context:'hand'}, ...loose], requestedValue,
        requestedMode === 'single' ? 'single' : requestedMode === 'multiple' ? 'multiple' : 'any', rules);
      let signed=requestedValue;
      if(groups&&groups.length===1&&rules.colorArithmetic)signed=coloredGroupValue(groups[0].map(card=>({card})),requestedValue,rules)??requestedValue;
      if(!groups&&loose.length===1&&requestedMode!=='multiple'){
        const difference=subtractionValue(playedValues,tableCardValues(loose[0].card,rules),requestedValue,rules);
        if(difference!==null){groups=[[card,loose[0].card]];signed=difference;}
      }
      if (!groups) return {ok:false,reason:'Selected cards do not form the requested build.'};
      if (groups.length > 1 && !rules.multipleBuilds) return {ok:false,reason:'Multiple builds are disabled.'};
      return signedBuildResult(requestedValue,groups,'create',signed);
    }
    const current = builds[0];
    if (requestedValue === current.value && requestedMode !== 'raise') {
      if (!rules.multipleBuilds) return {ok:false,reason:'Multiple builds are disabled.'};
      const groups = constructionPartition([{card,context:'hand'}, ...loose], current.value, 'any', rules);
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
      const extra=findValuePartition([{card,context:'hand'},...loose],value,'any',rules);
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
  function profileCardValue(card,rules){return card.declaredValue??cardValue(card,rules)??0;}
  function threeCardGroups(cards){
    const groups=[];
    for(let i=0;i<cards.length-2;i++)for(let j=i+1;j<cards.length-1;j++)for(let k=j+1;k<cards.length;k++)groups.push([cards[i],cards[j],cards[k]]);
    return groups;
  }
  function handDeclarationOptions(state){
    const rule=state.rules.handDeclaration||'none',player=state.players[state.turn];
    if(state.phase!=='playing'||rule==='none'||state.opening||state.orangeWindow||player.declarationBlocked||player.declaredGroup?.length)return [];
    if(rule!=='cirullone'&&player.hand.length!==3)return [];
    const options=[];
    for(const cards of threeCardGroups(player.hand)){
      const wild=rule==='cirulla'||rule==='cirullone'?cards.find(c=>c.id==='H7'):null;
      for(const wildValue of wild?Array.from({length:10},(_,i)=>i+1):[null]){
        const values=cards.map(c=>c===wild?wildValue:profileCardValue(c,state.rules)),sum=values.reduce((n,v)=>n+v,0);
        let points=0,names=[];
        if(rule==='cirulla'||rule==='cirullone'){
          if(values.every(v=>v===values[0])){points=10;names=['Three of a kind'];}
          else if(sum<=9){points=3;names=['Low hand'];}
        }else{
          if(cards.every(c=>c.suit===cards[0].suit)){points+=3;names.push('Flor');}
          const sorted=values.slice().sort((a,b)=>a-b);
          if(sorted[1]===sorted[0]+1&&sorted[2]===sorted[1]+1){points+=3;names.push('Escalera');}
          if(values.every(v=>v===values[0])){points+=20;names.push('Chorizo');}
          if(rule==='baciga'&&sum<=9){points+=2;names.push('Báciga');}
          if(rule==='chorizo'&&sum===9){points+=3;names.push('Tres de nueve');}
          if(rule==='chorizo'&&sum<=7){points+=2;names.push('Dos de miseria');}
        }
        const base={kind:'handDeclare',cardIds:cards.map(c=>c.id),targetIds:[],...(wild?{wildValue}:{}),points};
        if(points)options.push({...base,label:names.join(' + ')+' · '+points+' points'+(wild?' · 7♥ as '+wildValue:'')});
        if(state.rules.declarationBank15&&sum===15)options.push({...base,bank:true,points:points+1,label:[...names,'Bank a hand totaling 15'].join(' + ')+' · '+(points+1)+' points'});
      }
    }
    return options;
  }
  function sameProfileAction(a,b){
    return a.kind===b.kind&&a.destination===b.destination&&a.wildValue===b.wildValue&&!!a.bank===!!b.bank&&a.playerIndex===b.playerIndex&&
      (a.cardIds||[]).slice().sort().join(',')===(b.cardIds||[]).slice().sort().join(',');
  }
  function profileActions(state,cardId){
    if(!state||state.phase!=='playing')return [];
    if(state.opening?.stage==='keepOrTable')return [
      {kind:'openingChoice',destination:'hand',targetIds:[],label:'Keep the drawn card'},
      {kind:'openingChoice',destination:'table',targetIds:[],label:'Place the drawn card on the table'}];
    if(state.orangeWindow)return [
      {kind:'orangeClaim',playerIndex:state.turn,targetIds:[],label:'Claim hearts and diamonds · 10 points'},
      {kind:'orangePass',playerIndex:state.turn,targetIds:[],label:'Pass the bonus claim'}];
    const actions=handDeclarationOptions(state).filter(a=>!cardId||a.cardIds.includes(cardId));
    if(state.rules.profileEconomy==='papillon'){
      if(!papillonCanCapture(state))actions.push({kind:'spreadHand',cardIds:state.players[state.turn].hand.map(c=>c.id),targetIds:[],label:'Spread your hand on the table'});
      const hand=state.players[state.turn].hand;
      if(state.papillonForcedSpread!==state.turn&&hand.length===3&&hand.every(c=>c.rank===hand[0].rank))for(const item of state.table)
        if(item.type==='loose'&&item.card.rank===hand[0].rank)actions.push({kind:'papillonTriple',cardIds:hand.map(c=>c.id),targetIds:[item.id],label:'Capture with all three matching cards'});
    }
    if(claimStatus(state).ok)actions.push({kind:'claim',playerIndex:state.turn,targetIds:[],label:'Announce the target and win'});
    return actions;
  }
  function profileMandatoryActions(state){
    return state.opening?.stage==='keepOrTable'||state.orangeWindow||state.rules.profileEconomy==='papillon'&&!papillonCanCapture(state);
  }
  function profileStatus(state,viewer=0){
    if(state.openingFlow&&state.opening?.stage==='bid')return {title:'Opening bid',message:'Choose one of the allowed bids before the opening continues.',handSelectable:false,tableSelectable:false};
    if(state.openingFlow&&state.opening?.stage==='play')return {title:'Opening turn',message:state.opening.ruleType==='bid'?'Build '+state.opening.bid+' or play a matching card.':'Play one turn before the opening sequence continues.',handSelectable:true,tableSelectable:true};
    if(state.opening?.stage==='keepOrTable')return {title:'Chkobba opening',message:state.turn===viewer?'Keep your drawn card, or place it in the four-card opening layout.':'The first player is choosing where to place the drawn card.',handSelectable:false,tableSelectable:false};
    if(state.orangeWindow)return {title:'Heart-and-diamond bonus',message:'The captured table cards included hearts and diamonds. Claim 10 points or pass.',handSelectable:false,tableSelectable:false};
    if(state.players[state.turn]?.declaredGroup?.length)return {title:'Declared group',message:'Play the remaining declared cards before selecting another card.',handSelectable:true,tableSelectable:true};
    if(state.rules.profileEconomy==='papillon'&&(state.papillonForcedSpread===state.turn||state.turn===viewer&&!papillonCanCapture(state)))return {title:'Spread the hand',message:state.papillonForcedSpread===state.turn?'After a sauterelle, spread the whole hand and pay one counter per card to the pool.':'No legal capture is available. Spread the whole hand and pay one counter per card to the pool.',handSelectable:false,tableSelectable:false};
    if(state.turn===viewer&&(state.rules.handDeclaration||'none')!=='none'&&handDeclarationOptions(state).length)return {title:'Declaration available',message:'You may expose a qualifying three-card combination for its bonus before playing.',handSelectable:true,tableSelectable:true};
    return null;
  }
  function preferredProfileAction(state){
    const options=profileActions(state);
    const claim=options.find(a=>a.kind==='claim');if(claim)return claim;
    const declarations=options.filter(a=>a.kind==='handDeclare');
    if(declarations.length)return declarations.reduce((a,b)=>b.points>a.points?b:a);
    if(profileMandatoryActions(state))return options.find(a=>a.kind==='orangeClaim')||options.find(a=>a.destination==='hand')||options[0]||null;
    return null;
  }
  function lockedClaimPoints(state){
    const points=scoreHand(state).map(p=>({...p})),sides=scoringSides(state),deck=makeDeck(state.rules),spec=scoreSpec(state.rules);
    const captured=new Set(sides.flatMap(side=>side.captured.map(card=>card.id))),uncaptured=deck.filter(card=>!captured.has(card.id));
    for(let i=0;i<points.length;i++){
      const counts=sides.map(p=>p.captured.length),suits=sides.map(p=>p.captured.filter(c=>c.suit===spec.suit).length);
      const remaining=deck.length-counts.reduce((n,v)=>n+v,0),remainingSuit=deck.filter(c=>c.suit===spec.suit).length-suits.reduce((n,v)=>n+v,0);
      if(state.rules.scoreProfile!=='haitian'&&!counts.every((v,j)=>j===i||counts[i]>v+remaining)){const secured=counts.every((v,j)=>j===i||counts[i]>=v+remaining)?spec.tieCards?1:spec.splitCards?spec.cards/2:0:0;const kept=Math.min(points[i].cards||0,secured);points[i].total-=(points[i].cards||0)-kept;points[i].cards=kept;}
      if(!spec.perSpade&&!spec.overSpades&&!spec.suitMinimum&&!suits.every((v,j)=>j===i||suits[i]>v+remainingSuit)){const kept=spec.tieSuit&&suits.every((v,j)=>j===i||suits[i]>=v+remainingSuit)?Math.min(points[i].spades||0,1):0;points[i].total-=(points[i].spades||0)-kept;points[i].spades=kept;}
      if(spec.prime&&uncaptured.length&&!sides.every((side,j)=>j===i||primeValue(sides[i].captured,spec)>primeValue([...side.captured,...uncaptured],spec))){points[i].total-=points[i].prime||0;points[i].prime=0;}
      // Last capture is not secure until the deal has ended.
      if(state.phase==='playing'){points[i].total-=points[i].last||0;points[i].last=0;}
    }
    return points;
  }
  function claimStatus(state,playerIndex=state?.turn){
    if(state?.phase==='playing'&&['cassino','hungarian'].includes(state.rules.claimRule)){
      if(!Number.isInteger(playerIndex)||!state.players[playerIndex])return {ok:false,reason:'Choose a valid claimant.'};
      if(state.opening||state.orangeWindow)return {ok:false,reason:'Resolve the opening or bonus claim first.'};
      const sides=scoringSides(state),points=lockedClaimPoints(state),scores=sides.map((side,i)=>side.score+points[i].total),winner=sideFor(state.rules,playerIndex);
      return scores[winner]>=state.rules.winningScore?{ok:true,points,scores,winner,playerIndex}:{ok:false,reason:'Your secured captured points have not reached '+state.rules.winningScore+'.',points,scores,playerIndex};
    }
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

  function hasBuildingTurns(rules){return rules.actionsPerTurn==='multiple'||!!rules.pluck;}
  function buildingTurn(state){return state.buildingTurn||{player:state.turn,played:false,pendingCaptureIds:[]};}
  function sharedPileSeat(state,seat){
    return state.rules.africanRules==='swazi'?state.players.findIndex((_,i)=>sameSide(state.rules,i,seat)):seat;
  }
  function exposedPileTops(state){
    const seen=new Set(),tops=[];
    for(let seat=0;seat<state.players.length;seat++){
      const pilePlayer=sharedPileSeat(state,seat);if(seen.has(pilePlayer))continue;seen.add(pilePlayer);
      if(state.rules.africanRules==='swazi'?sameSide(state.rules,seat,state.turn):seat===state.turn)continue;
      const card=state.players[pilePlayer].captured.at(-1);
      if(card)tops.push({id:'pile:'+pilePlayer+':'+card.id,type:'loose',card,pilePlayer});
    }
    return tops;
  }
  function firstAfricanPhase(state){return state.players.length===2&&(state.dealNumber||1)===1;}
  function africanTrailForbidden(state){
    return state.rules.africanRules==='swazi'?firstAfricanPhase(state):state.rules.africanRules==='southAfrican'?state.players.length!==2||firstAfricanPhase(state):false;
  }
  function describeAfricanBuild(state,selection,card,remainingHand,value,borrowed=[]){
    const r=state.rules,player=state.turn,swazi=r.africanRules==='swazi',south=r.africanRules==='southAfrican';
    if(!r.builds)return {ok:false,reason:'Building is disabled.'};
    if(!Number.isInteger(value)||!buildTargets(r).includes(value))return {ok:false,reason:'Choose a permitted build capture value.'};
    if(!card&&!r.tableOnlyBuild)return {ok:false,reason:'Table-only building is disabled.'};
    const builds=selection.filter(e=>e.type==='build'),loose=selection.filter(e=>e.type==='loose');
    const untouched=state.table.filter(e=>!selection.some(x=>x.id===e.id));
    if(!swazi&&!south&&!r.pirateBuilds&&state.table.some(e=>e.type==='build'&&e.owner===player)&&!builds.some(b=>b.owner===player))return {ok:false,reason:'Finish or extend your current build first.'};
    if(swazi&&untouched.some(e=>e.type==='build'&&e.value===value))return {ok:false,reason:'Include the existing build of this value; duplicate values cannot remain on the table.'};
    const reserve=r.buildAnything||hasValue(remainingHand,value,r),partner=r.buildForPartner?signalledPartners(state,value)[0]:undefined;
    const promised=reserve?player:partner;
    const changed=builds.filter(b=>b.value!==value);
    let groups,owner=player,operation='create',pendingCapture=false;
    if(changed.length){
      if(changed.length!==1||!card||borrowed.length||loose.length)return {ok:false,reason:'Raise one opposing single build using only the played hand card.'};
      const base=changed[0];
      if(base.groups.length!==1||sameSide(r,base.owner,player)||r.raiseOpponentBuild===false||r.additiveBuilding===false||!cardValues(card,r).some(v=>base.value+v===value))return {ok:false,reason:'Only an opposing single build may be increased by your hand card.'};
      if(promised===undefined)return {ok:false,reason:'Retain a matching card for the raised value.'};
      if(builds.some(b=>b!==base&&(!sameSide(r,b.owner,player)||b.value!==value)))return {ok:false,reason:'Only friendly equal-value builds can merge into the raised build.'};
      groups=[[...cardsInElement(base),card],...builds.filter(b=>b!==base).flatMap(b=>b.groups)];owner=promised;operation='raise';
    }else if(builds.length){
      if(builds.some(b=>b.value!==value))return {ok:false,reason:'Builds cannot be combined into a different total.'};
      const opposing=builds.filter(b=>!sameSide(r,b.owner,player));
      if(opposing.length){
        if(!swazi||card||buildingTurn(state).played||!hasValue(remainingHand,value,r))return {ok:false,reason:'An opposing build can only be augmented before you capture it in this same turn.'};
        pendingCapture=true;owner=opposing[0].owner;
      }else owner=builds[0].owner;
      if(south&&borrowed.length&&(!card||!builds.some(b=>b.owner===player)))return {ok:false,reason:'South African pile borrowing requires your existing build and a hand card added at the same time.'};
      const additions=[...(card?[{card,context:'hand'}]:[]),...loose.map(e=>({card:e.card,context:'table'})),...borrowed.map(e=>({card:e.card,context:'table'}))];
      const extra=constructionPartition(additions,value,'any',r);
      if(!extra||!r.multipleBuilds)return {ok:false,reason:'The added cards must form one or more groups equal to the existing build.'};
      groups=[...builds.flatMap(b=>b.groups),...extra];operation='extend';
      if(owner===player&&!reserve)return {ok:false,reason:'Keep a matching card for your augmented build.'};
    }else{
      if(promised===undefined)return {ok:false,reason:'Keep a matching card, or use a publicly proved partner reserve.'};
      owner=promised;
      if(borrowed.length){
        if(south)return {ok:false,reason:'Captured cards cannot start a South African build.'};
        const base=loose.find(e=>tableCardValues(e.card,r).includes(value));
        if(!base)return {ok:false,reason:'An exposed captured card can only augment a matching base already on the table.'};
        const additions=[...(card?[{card,context:'hand'}]:[]),...loose.filter(e=>e!==base).map(e=>({card:e.card,context:'table'})),...borrowed.map(e=>({card:e.card,context:'table'}))];
        const extra=constructionPartition(additions,value,'any',r);
        if(!extra||!r.multipleBuilds)return {ok:false,reason:'The borrowed cards and additions must match the existing base.'};
        groups=[[base.card],...extra];operation='extend';
      }else{
        const additions=[...(card?[{card,context:'hand'}]:[]),...loose.map(e=>({card:e.card,context:'table'}))];
        if(additions.length<2)return {ok:false,reason:'Choose at least two cards to make a new build.'};
        groups=constructionPartition(additions,value,r.multipleBuilds?'any':'single',r);
        if(!groups)return {ok:false,reason:'The selected cards do not make the declared build value.'};
      }
    }
    const build={value,groups,owner,kind:groups.length>1?'multiple':'single',operation,...(pendingCapture?{pendingCapture:true}:{})};
    const table=[...untouched,{id:'preview',type:'build',...build}];
    if(r.buildLimit&&r.buildLimit!=='unlimited'&&table.filter(e=>e.type==='build'&&e.owner===player).length>Number(r.buildLimit))return {ok:false,reason:'The independent build limit has been reached.'};
    const obligation=ownBuildObligation(state,table,remainingHand,player);if(obligation)return {ok:false,reason:obligation};
    if(swazi&&firstAfricanPhase(state)){
      const own=table.filter(e=>e.type==='build'&&e.owner===player).length;
      if(own>(card||buildingTurn(state).played?1:2))return {ok:false,reason:'Finish this first-phase turn with no more than one owned build.'};
    }
    return {ok:true,build,remainingTable:untouched};
  }
  function validateBuildingAction(state,action,skipPolicies=false){
    const r=state.rules,turn=buildingTurn(state),player=state.turn,hand=state.players[player].hand;
    if(action.kind==='endTurn'){
      if(!hasBuildingTurns(r)||!turn.played)return {ok:false,reason:'Play exactly one hand card before ending your turn.'};
      if((turn.pendingCaptureIds||[]).some(id=>state.table.some(e=>e.id===id)))return {ok:false,reason:'Capture the opposing build you augmented before ending your turn.'};
      if(r.africanRules==='swazi'&&firstAfricanPhase(state)&&state.table.filter(e=>e.type==='build'&&e.owner===player).length>1)return {ok:false,reason:'End the first-phase turn with at most one owned build.'};
      if(!skipPolicies&&r.africanRules==='swazi'){
        const addition=africanExtraActions(state,null,null,1,true)[0];
        if(addition)return {ok:false,reason:'Your opponents require the available augmentation of your side’s build before this turn ends.'};
      }
      return {ok:true};
    }
    if(action.kind==='pluck'){
      if(!r.pluck)return {ok:false,reason:'Plucking is disabled.'};
      if(state.pluckUsed?.[player])return {ok:false,reason:'You have used your pluck in this batch.'};
      if(action.cardId||action.cardIds?.length||action.targetIds?.length!==1)return {ok:false,reason:'Pluck one loose table card without playing a hand card.'};
      const selected=state.table.find(e=>e.id===action.targetIds[0]);
      if(!selected||selected.type!=='loose')return {ok:false,reason:'A build cannot be plucked.'};
      if(state.table.length<2)return {ok:false,reason:'The last table card cannot be plucked.'};
      if(cardPoints(selected.card,r)!==0)return {ok:false,reason:'A point-scoring card cannot be plucked.'};
      if(turn.playedCardId===selected.card.id)return {ok:false,reason:'You cannot pluck the card you just trailed.'};
      return {ok:true,selected:[selected],remainingTable:state.table.filter(e=>e!==selected)};
    }
    if(!['tableBuild','pileBuild','pileCapture'].includes(action.kind))return {ok:false,reason:'Unknown extra action.'};
    const isCapture=action.kind==='pileCapture';
    if(isCapture&&!(r.africanRules==='southAfrican'&&['capture','both'].includes(r.pileAccess)))return {ok:false,reason:'Direct captured-top captures are not enabled.'};
    if(action.kind==='tableBuild'&&(!r.tableOnlyBuild||r.actionsPerTurn!=='multiple'))return {ok:false,reason:'Table-only building requires multiple-action turns.'};
    if(action.kind==='pileBuild'&&!['build','both'].includes(r.pileAccess))return {ok:false,reason:'Captured-top building is disabled.'};
    const ids=action.targetIds||[],pilePlayers=action.pilePlayers||[];
    if(new Set(ids).size!==ids.length||new Set(pilePlayers).size!==pilePlayers.length)return {ok:false,reason:'Choose each table object and exposed pile at most once.'};
    const selected=ids.map(id=>state.table.find(e=>e.id===id));
    if(selected.some(e=>!e))return {ok:false,reason:'A selected table card is no longer available.'};
    const tops=exposedPileTops(state),borrowed=pilePlayers.map(seat=>tops.find(e=>e.pilePlayer===seat));
    if(borrowed.some(e=>!e)||action.kind!=='tableBuild'&&!borrowed.length)return {ok:false,reason:'Choose currently exposed cards from eligible opposing piles.'};
    if(action.kind==='tableBuild'&&(pilePlayers.length||action.cardId))return {ok:false,reason:'A table-only build uses only cards already on the table.'};
    const card=action.cardId?hand.find(c=>c.id===action.cardId):null;
    if(action.cardId&&!card||isCapture&&!card)return {ok:false,reason:'Choose a hand card for this action.'};
    if(action.cardIds?.length>1)return {ok:false,reason:'This action spends at most one hand card.'};
    if(card&&turn.played)return {ok:false,reason:'You already played the one hand card for this turn.'};
    if(!card&&!r.tableOnlyBuild)return {ok:false,reason:'This ruleset requires adding a hand card.'};
    const remainingHand=hand.filter(c=>c!==card),remainingTable=state.table.filter(e=>!ids.includes(e.id));
    let outcome;
    if(isCapture){
      outcome=describeCapture([...selected,...borrowed],card,r,[...state.table,...tops]);
      if(outcome.ok){const obligation=ownBuildObligation(state,remainingTable,remainingHand,player);if(obligation)return {ok:false,reason:obligation};}
    }else outcome=describeAfricanBuild(state,selected,card,remainingHand,action.value,borrowed);
    if(!outcome.ok)return outcome;
    if(card&&(turn.pendingCaptureIds||[]).some(id=>state.table.some(e=>e.id===id)&&(!isCapture||!ids.includes(id))))return {ok:false,reason:'Your hand card must capture every opposing build augmented this turn.'};
    return {...outcome,card,playedCards:card?[card]:[],selected:isCapture?[...selected,...borrowed]:selected,borrowed,remainingTable:outcome.remainingTable||remainingTable,effectiveKind:isCapture?'capture':'build'};
  }
  function africanExtraActions(state,cardIds=null,targetIds=null,limit=160,mandatoryOnly=false,stop=()=>false){
    const r=state.rules,swazi=r.africanRules==='swazi',south=r.africanRules==='southAfrican',turn=buildingTurn(state);
    if(!swazi&&!south&&!r.tableOnlyBuild)return [];
    const moves=[],seen=new Set(),hand=state.players[state.turn].hand,tops=exposedPileTops(state);
    const selectedHand=cardIds===null?hand:cardIds.map(id=>hand.find(c=>c.id===id)).filter(Boolean);
    const filter=targetIds?.length?new Set(targetIds):null;
    const offer=move=>{
      if(filter&&(move.targetIds.length!==filter.size||move.targetIds.some(id=>!filter.has(id))))return;
      const key=JSON.stringify([move.kind,move.cardId,move.targetIds.slice().sort(),move.pilePlayers,move.value]);if(seen.has(key))return;seen.add(key);
      const check=validateAction(state,move,true);if(!check.ok)return;
      const names=move.targetIds.map(id=>{const e=state.table.find(x=>x.id===id);return e.type==='build'?'build '+e.value:cardName(e.card);}).join(' + ');
      const piles=(move.pilePlayers||[]).map(seat=>state.players[seat].name+'’s '+cardName(state.players[seat].captured.at(-1))).join(' + ');
      move.label=(move.kind==='pileCapture'?'Capture ':move.kind==='tableBuild'?'Build '+move.value+' from ':'Augment '+move.value+' with ')+[names,piles].filter(Boolean).join(' + ')+(move.cardId?' using '+cardName(hand.find(c=>c.id===move.cardId)):'');
      moves.push(move);
    };
    if(!mandatoryOnly&&south&&!turn.played&&['capture','both'].includes(r.pileAccess)){
      for(const card of selectedHand){
        const virtual={...state,table:[...state.table,...tops]};
        for(const candidate of rawCaptureMoves(virtual,card)){
          const pilePlayers=tops.filter(t=>candidate.targetIds.includes(t.id)).map(t=>t.pilePlayer);if(!pilePlayers.length)continue;
          offer({kind:'pileCapture',cardId:card.id,targetIds:candidate.targetIds.filter(id=>!tops.some(t=>t.id===id)),pilePlayers});
          if(moves.length>=limit||stop())return moves;
        }
      }
    }
    if(!r.builds)return moves;
    if(!mandatoryOnly&&r.tableOnlyBuild){
      const values=[...new Set([...hand.flatMap(c=>cardValues(c,r)),...(r.buildForPartner?(state.buildSignals||[]).filter(s=>s.player!==state.turn&&sameSide(r,s.player,state.turn)).map(s=>s.value):[])])];
      for(const value of values)for(const group of valueGroups(state,value,40)){
        if(group.length<2||group.some(id=>state.table.find(e=>e.id===id).type!=='loose'))continue;
        offer({kind:'tableBuild',targetIds:group,value});if(moves.length>=limit||stop())return moves;
      }
    }
    for(const base of state.table){
      if(mandatoryOnly&&(base.type!=='build'||!sameSide(r,base.owner,state.turn)))continue;
      const values=base.type==='build'?[base.value]:tableCardValues(base.card,r);
      for(const value of values){
        const entries=[...state.table.filter(e=>e!==base&&e.type==='loose'),...(['build','both'].includes(r.pileAccess)?tops:[])].map(e=>({id:e.id,values:tableCardValues(e.card,r)}));
        const playedOptions=[...(r.tableOnlyBuild?[null]:[]),...(!mandatoryOnly&&!turn.played?selectedHand:[])];
        for(const card of playedOptions){
          const cv=card?cardValues(card,r):[0];
          for(const v of cv){
            const selections=value===v?[[],...exactSumSelections(entries,value)]:exactSumSelections(entries,value-v);
            for(const extra of selections){
              const pilePlayers=tops.filter(t=>extra.includes(t.id)).map(t=>t.pilePlayer),ids=[base.id,...extra.filter(id=>!tops.some(t=>t.id===id))];
              // Normal hand builds already use the ordinary build panel.
              if(!pilePlayers.length&&card)continue;
              if(!pilePlayers.length&&extra.length===0)continue;
              if(!card&&!r.tableOnlyBuild)continue;
              offer({kind:pilePlayers.length?'pileBuild':'tableBuild',...(card?{cardId:card.id}:{}),targetIds:ids,value,...(pilePlayers.length?{pilePlayers}:{})});
              if(moves.length>=limit||stop())return moves;
            }
          }
        }
      }
    }
    return moves;
  }
  function applyPluckOrEndTurn(state,action,checked){
    const player=state.turn;
    if(action.kind==='endTurn'){
      const turn=buildingTurn(state);state.buildingTurn=null;advanceAfterHandPlay(state,player,!!turn.swept);
      return {ok:true,description:state.lastAction};
    }
    state.table=checked.remainingTable;
    state.players[sharedPileSeat(state,player)].captured.push(checked.selected[0].card);
    state.pluckUsed=(state.pluckUsed||state.players.map(()=>false)).slice();state.pluckUsed[player]=true;
    state.lastAction=state.players[player].name+' plucked '+cardName(checked.selected[0].card)+'.';state.log.push(state.lastAction);
    return {ok:true,description:state.lastAction};
  }

  function combinedHandCard(cards,rules){
    let sums=new Set([0]);
    for(const c of cards){const vals=cardValues(c,rules);if(!vals.length)return null;const next=new Set();for(const sum of sums)for(const value of vals)next.add(sum+value);sums=next;}
    return {id:cards[0].id,suit:'Z',rank:0,combinedValues:[...sums]};
  }
  function signalledPartners(state,value){
    return (state.buildSignals||[]).filter(s=>s.value===value&&s.player!==state.turn&&sameSide(state.rules,s.player,state.turn)&&(!state.rules.africanRules||state.rules.africanRules!=='swazi'||s.released)).map(s=>s.player);
  }
  function updateBuildSignals(state,checked,playedCards,player){
    if(!state.rules.buildForPartner&&!state.rules.mutableBuilds&&state.rules.africanRules!=='swazi')return;
    const values=new Set(playedCards.flatMap(c=>cardValues(c,state.rules)));
    let signals=(state.buildSignals||[]).filter(s=>s.player!==player||!values.has(s.value));
    for(const old of checked.selected||[])if(old.type==='build'&&old.owner!==player&&(!checked.build||checked.build.value!==old.value||(checked.build.owner??player)!==old.owner)){
      const oldSignal=signals.find(s=>s.player===old.owner&&s.value===old.value);
      if(oldSignal)oldSignal.released=true;else signals.push({player:old.owner,value:old.value,released:true});
    }
    if(checked.build){const owner=checked.build.owner??player;if(!signals.some(s=>s.player===owner&&s.value===checked.build.value))signals.push({player:owner,value:checked.build.value,released:false});}
    state.buildSignals=signals;
  }
  function describeMutableBuild(state,selection,card,remainingHand,value,ownerChoice){
    const r=state.rules;
    if(!r.builds||!r.mutableBuilds)return {ok:false,reason:'Mutable building is disabled.'};
    if(!Number.isInteger(value)||!buildTargets(r).includes(value))return {ok:false,reason:'Choose a capture value available in this pack.'};
    const self=r.buildAnything||hasValue(remainingHand,value,r),partners=r.buildForPartner?signalledPartners(state,value):[],partner=partners[0];
    if(ownerChoice!==undefined&&(ownerChoice===state.turn?!self:!partners.includes(ownerChoice)))return {ok:false,reason:'Choose yourself with a reserve, or a publicly signalled partner.'};
    if(!self&&partner===undefined)return {ok:false,reason:'Keep a matching capture card, or build for a partner whose earlier build proves the value.'};
    if(selection.length>1)return {ok:false,reason:'A mutable build can modify only one existing card or pile.'};
    const played=cardValues(card,r);let operation='create',ok=false;
    if(!selection.length)ok=r.singleCardBuild&&played.includes(value);
    else{
      const base=selection[0],old=base.type==='build'?[base.value]:tableCardValues(base.card,r);
      for(const before of old)for(const v of played){
        if(r.additiveBuilding!==false&&before+v===value){ok=true;operation='raise';}
        if(r.subtractiveBuilds&&before-v===value){ok=true;operation='lower';}
        if(r.multipleBuilds&&before===v&&value===before){ok=true;operation='extend';}
      }
      if(base.type==='build'&&base.value!==value&&(sameSide(r,base.owner,state.turn)?r.raiseOwnBuild===false:r.raiseOpponentBuild===false))return {ok:false,reason:'Changing that owner’s build is disabled.'};
    }
    if(!ok)return {ok:false,reason:'Add or subtract the played value from one pile, or stack an equal value.'};
    return {ok:true,build:{value,groups:[[...selection.flatMap(cardsInElement),card]],kind:'single',operation,owner:ownerChoice??(self?state.turn:partner)}};
  }
  function* handSelections(hand,min=2,max=hand.length,stop=()=>false){
    function* choose(start,cards,wanted){
      if(stop())return;
      if(cards.length===wanted){yield cards;return;}
      for(let i=start;i<=hand.length-(wanted-cards.length)&&!stop();i++)yield* choose(i+1,cards.concat(hand[i]),wanted);
    }
    for(let size=min;size<=Math.min(max,hand.length)&&!stop();size++)yield* choose(0,[],size);
  }
  function* multiHandMoves(state,cardIds=null,targetIds=null,stop=()=>false){
    if(!state.rules.multiHandCapture||state.phase!=='playing'||!state.table.length)return;
    const hand=state.players[state.turn].hand;
    const upper=state.table.reduce((n,e)=>n+(e.type==='build'?e.value:Math.max(0,...tableCardValues(e.card,state.rules))),0);
    const numeric=hand.filter(c=>cardValues(c,state.rules).length);
    const min=numeric.length?Math.min(...numeric.flatMap(c=>cardValues(c,state.rules))):1;
    const sets=cardIds?[(cardIds||[]).map(id=>hand.find(c=>c.id===id)).filter(Boolean)]:handSelections(numeric,2,Math.min(numeric.length,Math.floor(upper/min)),stop);
    for(const cards of sets){
      if(stop())return;if(cards.length<2)continue;
      const proxy=combinedHandCard(cards,state.rules);if(!proxy||Math.min(...proxy.combinedValues)>upper)continue;
      const offered=targetIds?[{targetIds}]:rawCaptureMoves(state,proxy,stop);
      for(const candidate of offered){
        if(stop())return;
        const move={kind:'capture',cardId:cards[0].id,cardIds:cards.map(c=>c.id),targetIds:candidate.targetIds,label:'Capture with '+cards.map(cardName).join(' + ')};
        if(validateAction(state,move).ok)yield move;
      }
    }
  }
  function multiHandActions(state,cardIds=null,targetIds=null,limit=500){
    const moves=[];let visits=0;const stop=cardIds?()=>false:()=>++visits>20000;
    for(const move of multiHandMoves(state,cardIds,targetIds,stop)){moves.push(move);if(moves.length>=limit)break;}return moves;
  }
  function buildingFamilyActions(state,cardIds=null,targetIds=null){
    if(!state||state.phase!=='playing')return [];
    const moves=multiHandActions(state,cardIds,targetIds);
    moves.push(...africanExtraActions(state,cardIds,targetIds));
    if(state.rules.pluck&&(!cardIds||!cardIds.length))for(const item of state.table){
      if(targetIds?.length&&(targetIds.length!==1||targetIds[0]!==item.id))continue;
      const move={kind:'pluck',targetIds:[item.id],label:'Pluck '+(item.type==='loose'?cardName(item.card):'build')};if(validateAction(state,move).ok)moves.push(move);
    }
    if(hasBuildingTurns(state.rules)){
      const move={kind:'endTurn',targetIds:[],label:'Finish turn'};if(validateAction(state,move).ok)moves.push(move);
    }
    return moves;
  }
  function buildingFamilyStatus(state){
    if(hasBuildingTurns(state.rules)){
      const turn=buildingTurn(state),pending=(turn.pendingCaptureIds||[]).some(id=>state.table.some(e=>e.id===id));
      return {title:turn.played?'Finish your turn':'One hand card this turn',message:pending?'Capture the opposing build you augmented before ending this turn.':turn.played?'Your hand card has been played. Make any permitted table actions, then finish your turn.':'You may make permitted table actions before or after playing exactly one hand card.',handSelectable:!turn.played,tableSelectable:true};
    }
    return state.rules.multiHandCapture?{title:'Combined captures',message:'Select one or more hand cards. Their total must match each captured table group.',handSelectable:true,tableSelectable:true}:null;
  }

  function validateAction(state, action, skipPolicies = false) {
    if (!state || state.phase !== 'playing') return { ok: false, reason: 'This hand has ended.' };
    if(state.openingFlow&&state.opening?.stage==='bid')return action?.kind==='bid'&&state.turn===state.opening.bidder&&legalOpeningBids(state).some(b=>b.value===action.value)?{ok:true}:{ok:false,reason:'Choose an allowed opening bid.'};
    if(state.openingFlow&&state.opening?.stage==='play'&&['claim','handDeclare','openingChoice','orangeClaim','orangePass','spreadHand','papillonTriple'].includes(action?.kind))return {ok:false,reason:'Complete the opening play before normal-play declarations.'};
    if(state.openingFlow&&state.opening?.stage==='play'&&state.opening.ruleType==='bid'&&captureFamilyEnabled(state.rules)){
      const card=state.players[state.turn].hand.find(c=>c.id===action?.cardId);
      if(!card||!openingBidValues(card,state.rules).includes(state.opening.bid))return {ok:false,reason:'Play a card matching the opening bid.'};
    }
    if(captureFamilyEnabled(state.rules))return validateFamilyAction(state,action);
    if(['handDeclare','openingChoice','orangeClaim','orangePass','spreadHand','papillonTriple'].includes(action?.kind)){
      const option=profileActions(state).find(a=>sameProfileAction(a,action)&&((a.targetIds||[]).slice().sort().join(',')===(action.targetIds||[]).slice().sort().join(',')));
      if(!option&&action.kind==='orangeClaim'&&state.rules.orangeClaims&&!state.orangeWindow&&!state.opening&&
        (action.playerIndex??state.turn)===state.turn&&!(action.targetIds||[]).length)
        return {ok:true,profileAction:{kind:'orangeClaim',playerIndex:state.turn,falseOrange:true}};
      return option?{ok:true,profileAction:option}:{ok:false,reason:'That declaration or special action is not available now.'};
    }
    if(state.opening?.stage==='keepOrTable'||state.orangeWindow)return {ok:false,reason:'Resolve the opening choice or bonus claim first.'};
    if(state.rules.seepRules&&state.opening?.stage==='bid'){
      if(state.turn!==state.opening.bidder||action?.kind!=='bid'||!legalSeepBids(state).some(b=>b.value===action.value))
        return {ok:false,reason:'Bid the value of a 9, 10, jack, queen or king in your opening hand.'};
      return {ok:true};
    }
    if(action&&['tableBuild','pileBuild','pileCapture','pluck','endTurn'].includes(action.kind))return validateBuildingAction(state,action,skipPolicies);
    if(action?.kind==='claim'){
      const result=claimStatus(state,action.playerIndex??state.turn);
      if(!result.ok&&state.rules.claimRule!=='none'&&state.rules.claimFailure==='lose'&&state.players.length===2&&result.scores)
        return {...result,ok:true,wrongClaim:true,winner:1-sideFor(state.rules,result.playerIndex)};
      return result;
    }
    if (!action || !['capture', 'trail', 'build'].includes(action.kind)) return { ok: false, reason: 'Unknown move.' };
    if(hasBuildingTurns(state.rules)&&buildingTurn(state).played)return {ok:false,reason:'You already played your hand card; finish the turn or make a permitted table action.'};
    const player = state.turn;
    const hand = state.players[player].hand;
    const cardIds=Array.isArray(action.cardIds)?action.cardIds:action.cardId?[action.cardId]:[];
    if(!cardIds.length||new Set(cardIds).size!==cardIds.length)return {ok:false,reason:'Choose distinct cards from your hand.'};
    const playedCards=cardIds.map(id=>hand.find(c=>c.id===id));
    if(playedCards.some(c=>!c))return {ok:false,reason:'A selected hand card is no longer available.'};
    if(cardIds.length>1&&(!state.rules.multiHandCapture||state.rules.handCardsPerTurn!=='multiple'||action.kind!=='capture'))return {ok:false,reason:'Only an enabled multi-card capture can spend several hand cards.'};
    const card=cardIds.length===1?playedCards[0]:combinedHandCard(playedCards,state.rules);
    if (!card) return { ok: false, reason: 'Choose a card from your hand.' };
    if(state.players[player].declaredGroup?.length&&!state.players[player].declaredGroup.includes(card.id))return {ok:false,reason:'Play the three declared cards before using another card.'};
    if(state.rules.profileEconomy==='papillon'&&state.papillonForcedSpread===player)return {ok:false,reason:'After a sauterelle you must spread the whole hand.'};
    const selectedIds = action.targetIds || [];
    if (new Set(selectedIds).size !== selectedIds.length) return { ok: false, reason: 'Duplicate table selection.' };
    const selected = selectedIds.map(id => state.table.find(e => e.id === id));
    if (selected.some(x => !x)) return { ok: false, reason: 'That table selection is no longer available.' };
    const remainingHand=hand.filter(c=>!cardIds.includes(c.id));
    // An owner without a matching card under Build To Anything must not be trapped.
    const own = state.table.filter(e => e.type === 'build' && buildOwners(e).includes(player) &&
      (!state.rules.buildAnything || hasValue(hand, e.value, state.rules)));
    const remainingTable = state.table.filter(e => !selectedIds.includes(e.id));
    let outcome;
    if (action.kind === 'trail') {
      if (selected.length) return { ok: false, reason: 'Deselect table cards before trailing.' };
      if((!state.rules.protectedBuilds&&!state.rules.allowTrailWithOwnBuild||africanTrailForbidden(state))&&own.length){
        return { ok: false, reason: 'You cannot trail while owning an active build.' };
      }
      outcome = { ok: true };
    } else if (action.kind === 'capture') {
      // The reference app calls these relaxed restrictions Pirate Captures.
      if (!state.rules.protectedBuilds&&own.length && !state.rules.pirateCaptures && !own.some(e => selectedIds.includes(e.id))) {
        return {ok:false,reason:'Capture your own build first, or enable Pirate Captures.'};
      }
      outcome = describeCapture(selected, card, state.rules, state.table);
    } else {
      if(state.rules.lockedRankBuilds){
        const locked=selected.filter(e=>e.type==='build'&&e.lockedRank);
        if(locked.some(e=>e.lockedRank!==card.rank)||locked.length&&selected.flatMap(cardsInElement).some(c=>c.rank!==card.rank))return {ok:false,reason:'Only another equal-rank card may extend a locked equal-rank pile.'};
        const cards=[card,...selected.flatMap(cardsInElement)];
        if(cards.length>1&&cards.every(c=>c.rank===card.rank)&&!cardValues(card,state.rules).includes(action.value))return {ok:false,reason:'Equal ranks form a locked equal-rank pile at their matching value, not their sum.'};
      }
      if (!state.rules.protectedBuilds&&own.length && !state.rules.pirateBuilds && !own.some(e => selectedIds.includes(e.id))) {
        return {ok:false,reason:'Finish your current build first, or enable Pirate Builds.'};
      }
      outcome = state.rules.protectedBuilds?describeProtectedBuild(selected,card,remainingHand,state.rules,action.value):state.rules.africanRules&&state.rules.africanRules!=='none'?describeAfricanBuild(state,selected,card,remainingHand,action.value):state.rules.mutableBuilds?describeMutableBuild(state,selected,card,remainingHand,action.value,action.buildOwner):state.rules.seepRules?describeSeepBuild(state,selected,card,remainingHand,action.value)
        :describeBuild(selected, card, remainingHand, state.rules, action.value, action.mode);
      if(outcome.ok&&!state.rules.seepRules){
        if(state.rules.lockedRankBuilds&&[card,...selected.flatMap(cardsInElement)].every(c=>c.rank===card.rank))outcome.build.lockedRank=card.rank;
        const changed=selected.filter(e=>e.type==='build'&&(e.value!==outcome.build.value||selected.filter(x=>x.type==='build').length===1&&['raise','lower'].includes(outcome.build.operation)));
        if(changed.some(e=>e.owner===player?state.rules.raiseOwnBuild===false:state.rules.raiseOpponentBuild===false))
          return {ok:false,reason:'Raising or lowering the selected single build is disabled.'};
        if(state.rules.mergeSameValue&&remainingTable.some(e=>e.type==='build'&&e.value===outcome.build.value))
          return {ok:false,reason:'Combine all same-value builds in this move.'};
        if(state.rules.absorbMatching&&remainingTable.some(e=>e.type==='loose'&&tableCardValues(e.card,state.rules).includes(outcome.build.value)))
          return {ok:false,reason:'Combine all individual table cards with the same value as the build.'};
        if(state.rules.buildLimit&&state.rules.buildLimit!=='unlimited'&&remainingTable.filter(e=>e.type==='build'&&e.owner===player).length+1>Number(state.rules.buildLimit))
          return {ok:false,reason:'The independent build limit has been reached.'};
      }
    }
    if (!outcome.ok) return outcome;
    if((buildingTurn(state).pendingCaptureIds||[]).some(id=>state.table.some(e=>e.id===id)&&(action.kind!=='capture'||!selectedIds.includes(id))))return {ok:false,reason:'Your hand card must capture every opposing build augmented this turn.'};
    if(state.opening?.stage==='play'&&(state.openingFlow?state.opening.ruleType==='bid':state.rules.seepRules)){
      if(action.kind==='build'?action.value!==state.opening.bid:!openingBidValues(card,state.rules).includes(state.opening.bid))
        return {ok:false,reason:`The opening play must build ${state.opening.bid}, or play a card of that value.`};
    }
    if(action.kind==='capture'&&!outcome.power&&state.rules.captureRule!=='total'&&state.rules.directPriority&&state.rules.directCapture!==false){
      const vals=cardValues(card,state.rules);
      const matching=state.table.filter(x=>x.type==='loose'&&(vals.length?tableCardValues(x.card,state.rules).some(v=>vals.includes(v)):rankMatch(x.card,card,state.rules)));
      const legalMatching=matching.filter(x=>(!own.length||state.rules.pirateCaptures)&&
        !ownBuildObligation(state,state.table.filter(e=>e.id!==x.id),remainingHand,player));
      if(legalMatching.length&&(selected.length!==1||!legalMatching.some(x=>x.id===selected[0].id)))return {ok:false,reason:'A legal direct matching card takes priority over sums.'};
    }
    const resultTable = action.kind === 'trail'
      ? [...state.table, { id: 'preview', type: 'loose', card }]
      : action.kind === 'capture' ? remainingTable
      : [...remainingTable, { id: 'preview', type: 'build', value: outcome.build.value, groups: outcome.build.groups, owner: outcome.build.owner??player,
        ...(outcome.build.protected?{protected:true}:{}),...(outcome.build.lockedRank?{lockedRank:outcome.build.lockedRank}:{}),...(outcome.build.owners?{owners:outcome.build.owners}:{}),...(outcome.build.signedValue<0?{signedValue:outcome.build.signedValue}:{}) }];
    if(action.captureOrder!==undefined){const won=selected.flatMap(cardsInElement);if(state.rules.africanRules!=='swazi'||action.kind!=='capture'||!Array.isArray(action.captureOrder)||action.captureOrder.length!==won.length||new Set(action.captureOrder).size!==won.length||action.captureOrder.some(id=>!won.some(c=>c.id===id)))return {ok:false,reason:'Capture order must contain every captured table card exactly once.'};}
    const obligation = ownBuildObligation(state, resultTable, remainingHand, player);
    if (obligation) return { ok: false, reason: obligation };
    if(!skipPolicies&&state.rules.forcedSweep&&state.table.length){
      const all=state.table.map(e=>e.id);
      const sweep=state.players[player].hand.some(c=>validateAction(state,{kind:'capture',cardId:c.id,targetIds:all},true).ok);
      if(sweep&&(action.kind!=='capture'||selected.length!==state.table.length))return {ok:false,reason:'A card in your hand can sweep: you must capture the entire table.'};
    }
    if(!skipPolicies){const policy=capturePolicy(state,action,card,selected);if(policy)return {ok:false,reason:policy};}
    return { ...outcome, card, playedCards, selected, remainingTable };
  }
  // Label the resulting stack, never the rank of the card being played.
  // All currently legal builds have numerical targets. If a future rule
  // supports non-numerical face-rank builds, their target can be J, Q or K.
  function buildActionLabel(_card, value, build, _rules) {
    if(build.protected)return 'Create protected pile';
    const title = build.operation === 'lower' ? 'Lower to' : build.operation === 'raise' ? 'Raise to'
      : build.kind === 'multiple' ? 'Multiple Build' : 'Build';
    return `${title} ${build.signedValue??value}`;
  }
  function legalBuildOptions(state, cardId, targetIds) {
    if (!state.rules.builds || !cardId) return [];
    if(state.rules.protectedBuilds){
      const hand=state.players[state.turn].hand,values=[...new Set(hand.filter(c=>c.id!==cardId).flatMap(c=>cardValues(c,state.rules).length?cardValues(c,state.rules):[c.rank]))];
      return values.map(value=>({kind:'build',cardId,targetIds:targetIds||[],value,mode:'protected',label:'Create protected pile'})).filter(action=>validateAction(state,action).ok);
    }
    if(state.rules.seepRules)return state.opening?.stage==='bid'?[]:seepBuildOptions(state,cardId,targetIds);
    const hand = state.players[state.turn].hand;
    const values=state.rules.buildAnything?buildTargets(state.rules):[...new Set([...hand.filter(c=>c.id!==cardId).flatMap(c=>cardValues(c,state.rules)),...(state.rules.buildForPartner?(state.buildSignals||[]).filter(s=>s.player!==state.turn&&sameSide(state.rules,s.player,state.turn)).map(s=>s.value):[])])];
    const selection = (targetIds || []).map(id => state.table.find(e => e.id === id));
    const buildCount=selection.filter(e=>e&&e.type==='build').length;
    const possibilities = [];
    for (const value of values) {
      for(const mode of state.rules.mutableBuilds?[undefined]:buildCount>1?['merge']:buildCount?['extend','raise']:['single','multiple'])for(const buildOwner of [undefined,...(state.rules.mutableBuilds&&state.rules.buildForPartner&&hasValue(hand.filter(c=>c.id!==cardId),value,state.rules)?signalledPartners(state,value):[])]){
        const action={kind:'build',cardId,targetIds:targetIds||[],value,...(mode?{mode}:{}),...(buildOwner!==undefined?{buildOwner}:{})};
        const check = validateAction(state, action);
        if (check.ok) {
          const label=buildActionLabel(hand.find(c=>c.id===cardId),value,check.build,state.rules)+(check.build.owner!==undefined&&check.build.owner!==state.turn?' for '+state.players[check.build.owner].name:'');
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
    if(rules.ignoreOpeningSweep&&state.moveNumber===0||rules.ignoreFinalSweep&&!hasPlayableStock(state)&&handCards===0||rules.ignoreLastBatchSweep&&!hasPlayableStock(state))return false;
    if(rules.sweepScoreLimit&&player.score>=rules.sweepScoreLimit)return false;
    if(rules.cardPowers==='pasur'&&card.rank===11||rules.cardPowers==='aceNoSweep'&&card.rank===1||rules.cardPowers==='jackSweep'&&rules.sweepValue==='sum'&&card.rank===11)return false;
    if(rules.cardPowers==='basra'){
      if(card.rank===11)return false;
      if(cardKey(card)==='D7'){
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
  function captureBonusPoints(state,played,selected,captureValue=null){
    if(!state.rules.sameSuitBonus&&!state.rules.largeCaptureBonus&&!state.rules.previousCardBonus&&(!state.rules.identicalCaptureBonus||state.rules.identicalCaptureBonus==='none'))return {sameSuit:0,largeCapture:0,previousCard:0};
    const cards=selected.flatMap(cardsInElement),rules=state.rules,previous=state.previousPlay;
    const identical=cards.some(c=>cardKey(c)===cardKey(played));
    const usedValue=captureValue??(rules.identicalCaptureBonus==='playedValue'?describeCapture(selected,played,rules,state.table).value:null)??0;
    return {
      ...(rules.identicalCaptureBonus&&rules.identicalCaptureBonus!=='none'?{identical:identical?(rules.identicalCaptureBonus==='exactFive'?(cards.length===1?5:0):usedValue):0}:{}),
      sameSuit:cards.length&&cards.every(c=>c.suit===played.suit)?rules.sameSuitBonus||0:0,
      largeCapture:cards.length>=(rules.largeCaptureMinimum??3)?rules.largeCaptureBonus||0:0,
      previousCard:previous?.kind==='trail'&&previous.playerIndex!==state.turn&&previous.rank===played.rank&&cards.some(c=>c.id===previous.cardId)?rules.previousCardBonus||0:0
    };
  }
  function transferProfileCounters(state,recipient,amount){
    if(!amount)return;
    state.players[recipient].profilePoints=(state.players[recipient].profilePoints||0)+amount*(state.players.length-1);
    for(let i=0;i<state.players.length;i++)if(i!==recipient)state.players[i].profilePoints=(state.players[i].profilePoints||0)-amount;
  }
  function recordProfileCapture(state,played,selection,swept,playedCards=[played]){
    const rules=state.rules,seat=state.turn,player=state.players[seat],tableCards=selection.flatMap(cardsInElement),cards=[...playedCards,...tableCards];
    if(swept&&(rules.sweepValue||'fixed')!=='fixed'){
      let summedValue=0;
      if(rules.sweepValue==='sum')for(const value of cardValues(played,rules)){
        const partition=findValuePartition(tableCards.map(card=>({card})),value,'any',rules);
        if(partition)summedValue=Math.max(summedValue,value*(partition.length+1));
      }
      const amount=rules.sweepValue==='sum'?summedValue:rules.sweepValue==='bellaDonna'?cards.reduce((n,c)=>n+(redSuit(c)?2:1),0):tableCards.length>=4?10:5;
      player.profileSweepPoints=(player.profileSweepPoints||0)+amount;
    }
    if(rules.scoreProfile==='bellaDonna'&&state.previousPlay?.kind==='trail'&&state.previousPlay.playerIndex!==seat&&state.previousPlay.rank===played.rank&&tableCards.some(c=>c.id===state.previousPlay.cardId))
      player.profilePoints=(player.profilePoints||0)+cards.reduce((n,c)=>n+(redSuit(c)?2:1),0);
    if(rules.profileEconomy==='papillon'){
      const aces=tableCards.filter(c=>c.rank===1).length;
      let amount=aces;
      if(playedCards.length===3&&played.rank===1&&aces===1)amount=4;
      else if(played.rank===1&&aces===3)amount=4;
      else if(played.rank===1&&aces===1)amount=2;
      else if(playedCards.length===1&&played.rank===aces&&aces>=2&&tableCards.length===aces)amount=2*aces;
      if(playedCards.length===1&&tableCards.length===3&&tableCards.every(c=>c.rank===played.rank))amount++;
      if(swept){amount++;state.papillonForcedSpread=seatAfter(rules,seat);}
      if(!player.hand.length){amount++;if(!state.stock.length)state.papillonCandidates=[...(state.papillonCandidates||[]),seat];}
      transferProfileCounters(state,seat,amount);
    }
    if(rules.endgameRule==='dominican'){
      const sides=scoringSides(state),counts=sides.map(p=>p.captured.length),spades=sides.map(p=>p.captured.filter(c=>c.suit==='S').length),deck=makeDeck(rules);
      state.dominicanEvents=state.dominicanEvents||[];
      for(let i=0;i<sides.length;i++){
        const before=sides[i].score,remaining=deck.length-counts.reduce((n,v)=>n+v,0),remainingS=deck.filter(c=>c.suit==='S').length-spades.reduce((n,v)=>n+v,0);
        const qualified=before===18?counts.every((v,j)=>j===i||counts[i]>v+remaining):before===19?sides[i].captured.some(c=>c.id==='D10'):before===20?spades.every((v,j)=>j===i||spades[i]>v+remainingS):false;
        if(qualified&&!state.dominicanEvents.some(e=>e.side===i))state.dominicanEvents.push({side:i,move:state.moveNumber});
      }
    }
  }
  function finishProfileImmediate(state){
    const rules=state.rules,sides=scoringSides(state);
    if(rules.endgameRule==='callabra'){
      const total=rules.initialTableSize+rules.handSize*state.players.length,winner=sides.findIndex(p=>p.captured.length>total/2);
      if(winner>=0||state.players.some(p=>!p.hand.length)||!state.table.length){
        const points=scoreHand(state),scores=sides.map((side,i)=>side.score+points[i].total);
        state.phase='gameOver';state.result={points,scores,winner:winner<0?null:winner,categories:scoreCategories(rules),finishedRound:state.round,winReason:winner<0?'noMajority':'firstMajority'};
        for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(rules,i)];
        return true;
      }
    }
    let winner=-1;
    if(rules.completeSuitWin&&(rules.handDeclaration||'').startsWith('cirull'))winner=sides.findIndex(p=>scoreSequences(p.captured,rules).completeSuit);
    if(rules.orangeClaims){const points=lockedClaimPoints(state);winner=sides.findIndex((p,i)=>p.score+points[i].total>=rules.winningScore);}
    if(winner<0)return false;
    const points=rules.orangeClaims?lockedClaimPoints(state):scoreHand(state),scores=sides.map((side,i)=>side.score+points[i].total);
    state.phase='gameOver';state.result={points,scores,winner,categories:scoreCategories(rules),finishedRound:state.round,winReason:rules.orangeClaims?'immediateTarget':'completeSuit'};
    for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(rules,i)];
    return true;
  }
  function applyProfileAction(state,option){
    const seat=state.turn,player=state.players[seat],kind=option.kind;
    if(kind==='openingChoice'){
      completeChkobbaOpening(state,option.destination);state.log.push(state.lastAction);return {ok:true,description:state.lastAction};
    }
    if(kind==='orangeClaim'||kind==='orangePass'){
      if(option.falseOrange){
        player.profilePoints=(player.profilePoints||0)-10;
        state.lastAction=player.name+' made an incorrect heart-and-diamond claim and lost 10 points.';state.log.push(state.lastAction);
        return {ok:true,description:state.lastAction};
      }
      const window=state.orangeWindow;
      if(kind==='orangeClaim'){player.profilePoints=(player.profilePoints||0)+10;state.lastAction=player.name+' claimed the heart-and-diamond bonus for 10 points.';}
      else {window.passed.push(seat);state.lastAction=player.name+' passed the heart-and-diamond claim.';}
      state.log.push(state.lastAction);
      if(kind==='orangePass'&&window.passed.length<state.players.length){state.turn=seatAfter(state.rules,seat);return {ok:true,description:state.lastAction};}
      state.turn=window.nextTurn;state.orangeWindow=null;completePlayedTurn(state,window.resume.playerIndex,window.resume.swept);
      return {ok:true,description:state.lastAction};
    }
    if(kind==='handDeclare'){
      player.profilePoints=(player.profilePoints||0)+option.points;
      if(option.wildValue!==undefined)player.hand=player.hand.map(c=>c.id==='H7'?{...c,declaredValue:option.wildValue}:c);
      player.exposedCardIds=[...new Set([...(player.exposedCardIds||[]),...option.cardIds])];
      player.declaredGroup=state.rules.handDeclaration==='cirullone'?option.cardIds.slice():[];
      if(state.rules.handDeclaration!=='cirullone')player.declarationBlocked=true;
      state.lastAction=player.name+' declared '+option.label+'.';state.log.push(state.lastAction);
      if(!option.bank)return {ok:true,description:state.lastAction};
      player.captured.push(...player.hand);player.hand=[];player.exposedCardIds=[];
    }else if(kind==='spreadHand'){
      const cards=player.hand;player.hand=[];
      for(const card of cards)state.table.push({id:`t${state.nextId++}`,type:'loose',card});
      player.profilePoints=(player.profilePoints||0)-cards.length;state.profilePool=(state.profilePool||0)+cards.length;
      transferProfileCounters(state,seat,cards.filter(c=>c.rank===1).length);
      state.lastSpread=seat;state.papillonForcedSpread=null;
      state.lastAction=player.name+' spread '+cards.length+' cards and paid '+cards.length+' counters to the pool.';
    }else if(kind==='papillonTriple'){
      const cards=player.hand,selection=state.table.filter(e=>option.targetIds.includes(e.id));
      player.hand=[];state.table=state.table.filter(e=>!option.targetIds.includes(e.id));
      player.captured.push(...cards,...selection.flatMap(cardsInElement));state.lastCapture=seat;
      recordProfileCapture(state,cards[0],selection,state.table.length===0,cards);
      state.lastAction=player.name+' captured with three matching cards.';
    }
    state.previousPlay=null;state.lastActor=seat;state.moveNumber++;state.log.push(state.lastAction);state.turn=seatAfter(state.rules,seat);
    completePlayedTurn(state,seat,kind==='papillonTriple'&&!state.table.length);
    return {ok:true,description:state.lastAction};
  }
  function completePlayedTurn(state,playerIndex,swept=false){
    if(completeOpeningTurn(state,playerIndex))return;
    const player=state.players[playerIndex],count=state.players.length;
    if(finishProfileImmediate(state))return;
    const repeat=state.rules.extraAfterSweep&&!swept&&state.extraTurnFor===playerIndex;
    if(repeat)state.extraTurnFor=null;
    else if(state.extraTurnFor===playerIndex)state.extraTurnFor=null;
    // Draw Cassino: the player who just played immediately replenishes their hand.
    // Ordinary Cassino waits until both four-card hands have been played.
    if(useCustomReplenishment(state)){
      if(getReplenishment(state.rules).when==='turn'&&replenishHands(state,playerIndex))state.lastAction+=' Replacement cards drawn.';
    }else if ((state.rules.drawMode || state.rules.dealMode==='draw') && state.stock.length && player.hand.length < (state.rules.handSize||4)) {
      player.hand.push(state.stock.pop());
      state.lastAction += ' Replacement card drawn.';
    }

    if (state.players.every(p=>!p.hand.length)) {
      if (state.stock.length&&(!useCustomReplenishment(state)||getReplenishment(state.rules).when==='empty')) {
        if(useCustomReplenishment(state))replenishHands(state);else drawCards(state);
        if(state.rules.multiHandCapture)state.turn=seatAfter(state.rules,state.dealer);
        state.lastAction += ' New cards dealt.';
        if(state.players.every(p=>!p.hand.length))finishHand(state);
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
  }
  function applyAction(state,action){
    // A correction can be impossible for the actual shuffled cards. Keep a
    // failed interactive opening action atomic, including its RNG and credits.
    if(!state?.openingFlow)return applyActionInternal(state,action);
    const snapshot=openingCopy(state);
    try{return applyActionInternal(state,action);}catch(error){for(const key of Object.keys(state))delete state[key];Object.assign(state,snapshot);return {ok:false,reason:error.message};}
  }
  function applyActionInternal(state, action) {
    if(state?.openingFlow&&state.opening?.stage==='bid'){
      const checked=validateAction(state,action);if(!checked.ok)return checked;
      const actor=state.turn,flow=state.openingFlow;flow.bid=action.value;flow.bidder=actor;flow.index++;
      state.lastActor=actor;state.opening=null;state.lastAction=state.players[actor].name+' bid '+action.value+'.';state.log.push(state.lastAction);
      continueOpeningSequence(state);return {ok:true,description:state.players[actor].name+' bid '+action.value+'.'};
    }
    if(state&&captureFamilyEnabled(state.rules)){
      if(state.openingFlow){const checked=validateAction(state,action);if(!checked.ok)return checked;}
      return applyFamilyAction(state,action);
    }
    const checked = validateAction(state, action);
    if (!checked.ok) return { ok: false, reason: checked.reason };
    if(checked.profileAction)return applyProfileAction(state,checked.profileAction);
    if(action.kind==='pluck'||action.kind==='endTurn')return applyPluckOrEndTurn(state,action,checked);
    const effectiveKind=checked.effectiveKind||action.kind;
    if(action.kind==='claim'){
      const sides=scoringSides(state),description=checked.wrongClaim?state.players[checked.playerIndex].name+' made an incorrect victory claim and lost.':state.players[checked.playerIndex].name+' claimed the game with '+checked.scores[checked.winner]+' points.';
      for(let i=0;i<state.players.length;i++)state.players[i].score=checked.scores[sideFor(state.rules,i)];
      state.phase='gameOver';state.lastActor=checked.playerIndex;state.lastAction=description;state.log.push(description);
      state.result={points:checked.points,scores:checked.scores,winner:checked.winner,finishedRound:state.round,categories:scoreCategories(state.rules),claimed:true,wrongClaim:!!checked.wrongClaim,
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
    const playedCards=checked.playedCards||[checked.card];
    const playedIds=new Set(playedCards.map(c=>c.id));
    player.hand=player.hand.filter(c=>!playedIds.has(c.id));
    if(playedCards.length&&state.rules.handDeclaration!=='cirullone')player.declarationBlocked=true;
    player.declaredGroup=(player.declaredGroup||[]).filter(id=>!playedIds.has(id));
    player.exposedCardIds=(player.exposedCardIds||[]).filter(id=>!playedIds.has(id));
    const played=checked.card;
    for(const top of checked.borrowed||[])state.players[top.pilePlayer].captured.pop();
    updateBuildSignals(state,checked,playedCards,playerIndex);
    let description, swept=false;
    if(effectiveKind==='trail'){
      state.table.push({ id: `t${state.nextId++}`, type: 'loose', card: played });
      description = `${player.name} trailed ${cardName(played)}.`;
    }else if(effectiveKind==='capture'){
      state.table=checked.remainingTable;
      const won=[...playedCards,...checked.selected.flatMap(cardsInElement)];
      if(state.rules.africanRules==='swazi'){const taken=checked.selected.flatMap(cardsInElement);let ordered=taken;if(Array.isArray(action.captureOrder))ordered=action.captureOrder.map(id=>taken.find(c=>c.id===id));state.players[sharedPileSeat(state,playerIndex)].captured.push(...ordered,...playedCards);}
      else if(state.rules.africanRules==='southAfrican')player.captured.push(...won.slice().sort((a,b)=>b.rank-a.rank));
      else player.captured.push(...won);
      const bonuses=captureBonusPoints(state,played,checked.selected,checked.value);
      player.captureBonuses={...player.captureBonuses};
      for(const [key,points] of Object.entries(bonuses))player.captureBonuses[key]=(player.captureBonuses[key]||0)+points;
      state.lastCapture = playerIndex;
      swept = state.table.length === 0;
      const scoredSweep=swept&&sweepEligible(state,played,checked.selected);
      const sweepCount=scoredSweep&&(state.rules.doubleIdenticalSweep&&checked.selected.length===1&&checked.selected[0].type==='loose'&&playedCards.length===1&&cardKey(played)===cardKey(checked.selected[0].card))?2:1;
      if(scoredSweep){
        for(let n=0;n<sweepCount;n++)recordSweep(state,playerIndex);
        if(state.rules.sweepSetupReward){const setter=state.lastActor??state.dealer;const bonus=state.players[setter].captureBonuses||{};state.players[setter].captureBonuses={...bonus,sweepSetup:(bonus.sweepSetup||0)-sweepCount*state.rules.sweepPoints};}
      }
      if(state.rules.seepRules&&scoredSweep)
        player.sweepPoints=(player.sweepPoints||0)+(state.rules.seepVariant==='thirty'?profileCardValue(played,state.rules):state.moveNumber===0?25:50);
      recordProfileCapture(state,played,checked.selected,scoredSweep,playedCards);
      description = `${player.name} captured ${won.length-playedCards.length} table card${won.length-playedCards.length===1?'':'s'} with ${playedCards.map(cardName).join(' + ')}${scoredSweep ? ' — sweep!' : '.'}`;
    } else {
      state.table = checked.remainingTable;
      const newId=`t${state.nextId++}`;
      state.table.push({id:newId,type:'build',value:checked.build.value, groups: checked.build.groups, owner: checked.build.owner??playerIndex,
        ...(checked.build.protected?{protected:true}:{}),...(checked.build.lockedRank?{lockedRank:checked.build.lockedRank}:{}),...(checked.build.owners?{owners:checked.build.owners}:{}),...(checked.build.signedValue<0?{signedValue:checked.build.signedValue}:{}) });
      if(checked.build.pendingCapture){const turn=buildingTurn(state);state.buildingTurn={...turn,pendingCaptureIds:[...(turn.pendingCaptureIds||[]),newId]};}
      const op = { create: 'built', lower: 'lowered a build to', raise: 'raised a build to', extend: 'extended a build of', merge: 'merged builds of' }[checked.build.operation];
      description = `${player.name} ${op} ${checked.build.signedValue??checked.build.value} (${checked.build.kind}).`;
    }
    if(played){state.previousPlay={playerIndex,cardId:played.id,rank:played.rank,kind:effectiveKind};state.moveNumber++;}
    state.lastAction = description;
    state.log.push(description);
    if (state.log.length > 35) state.log.shift();
    if(hasBuildingTurns(state.rules)){
      const turn=buildingTurn(state);state.buildingTurn={...turn,player:playerIndex,played:turn.played||!!played,playedCardId:played?.id||turn.playedCardId,swept:turn.swept||swept};
      if(played)state.lastActor=playerIndex;
      return {ok:true,description};
    }
    state.lastActor=playerIndex;
    state.turn=seatAfter(state.rules,playerIndex);
    if(!state.openingFlow&&state.rules.seepRules&&state.opening?.stage==='play')completeSeepDeal(state);
    // Resolve an earned capture/sweep win before an optional orange call.
    if(state.rules.orangeClaims&&finishProfileImmediate(state))return {ok:true,description};
    if(effectiveKind==='capture'&&state.rules.orangeClaims&&checked.selected.some(e=>cardsInElement(e).some(c=>c.suit==='H'))&&checked.selected.some(e=>cardsInElement(e).some(c=>c.suit==='D'))){
      state.orangeWindow={actor:playerIndex,nextTurn:state.turn,passed:[],resume:{playerIndex,swept}};state.turn=playerIndex;state.lastAction+=' A heart-and-diamond bonus may be claimed for 10 points.';
    }else completePlayedTurn(state,playerIndex,swept);
    return {ok:true,description};
  }
  function advanceAfterHandPlay(state,playerIndex,swept){
    state.turn=seatAfter(state.rules,playerIndex);
    if(!state.openingFlow&&state.rules.seepRules&&state.opening?.stage==='play')completeSeepDeal(state);
    completePlayedTurn(state,playerIndex,swept);
  }

  function scoreSpec(rules){
    const base={cards:3,suit:'S',suitPoints:1,suitMinimum:0,perSpade:!!rules.spadeScoring,spadeJackBonus:1,big:'D10',bigPoints:2,little:'S2',littlePoints:1,ace:1,face:0,jack:0,tens:0,extra:null,prime:0,primeMode:'sum',last:0,overSpades:0,primeFaces:null,carryCards:false};
    const schemes={
      mulle:{cards:0,suitPoints:1,perSpade:false,last:1},
      mulleGlimne:{cards:0,suitPoints:0,perSpade:true,spadeJackBonus:0,bigPoints:3,littlePoints:1,ace:0,extra:{S1:1}},
      krypkasino:{cards:0,suitPoints:0,perSpade:true,spadeJackBonus:0,bigPoints:3,littlePoints:1,ace:1},
      zwicker:{suitPoints:0,bigPoints:3,littlePoints:1,extra:{S10:1,X1:5,X2:6,X3:7}},
      swazi:{cards:2,suitPoints:2,tieCards:true,tieSuit:true},
      southAfrican:{cards:2,tieCards:true,suitMinimum:5,suitPoints:1},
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
      pasur:{cards:0,suit:'C',suitPoints:7,suitMinimum:7,pasurClubs:true,perSpade:false,big:'D10',bigPoints:3,little:'C2',littlePoints:2,ace:1,jack:1},
      diamond:{cards:1,suit:'D',suitPoints:1,suitMinimum:6,perSpade:false,big:'D7',bigPoints:1,littlePoints:0,ace:0},
      cardCount:{cards:0,suitPoints:0,perSpade:false,bigPoints:0,littlePoints:0,ace:0,eachCard:1},
      chkobba:{cards:1,suit:'D',suitPoints:1,perSpade:false,big:'D7',bigPoints:1,littlePoints:0,ace:0,prime:1,primeMode:'sevensSixes'},
      chorizo:{cards:1,suit:'D',suitPoints:1,perSpade:false,big:'D7',bigPoints:1,little:'C2',littlePoints:4,ace:0,prime:1,primeMode:'numerals',sharedPlurality:true},
      bellaDonna:{cards:0,suitPoints:0,perSpade:false,bigPoints:0,littlePoints:0,ace:0,redCardPoints:true},
      spathi:{cards:2,suit:'C',suitPoints:1,perSpade:false,bigPoints:1,little:'C2',ace:0,splitCards:true},
      tuxedo:{cards:15,suitPoints:0,perSpade:false,bigPoints:0,littlePoints:0,ace:0,extra:{S5:5,H5:5,C5:5,D5:5}},
      haitian:{cards:0,suitPoints:0,perSpade:false,bigPoints:0,littlePoints:0,ace:0},
      ledger:{cards:0,suitPoints:0,perSpade:false,bigPoints:0,littlePoints:0,ace:0},
      skwitz:{cards:1,suitPoints:1,perSpade:false,big:'S10',bigPoints:1,little:'S2',littlePoints:1,ace:0,extra:{S11:1},last:1}
    };
    return {...base,...(schemes[rules.scoreProfile]||{})};
  }
  const symbol=s=>({S:'♠',H:'♥',C:'♣',D:'♦'})[s]||s;
  const bonusLabel=id=>id.slice(1)+symbol(id[0]);
  function scoreCategories(rules){
    if(CAPTURE_SCORE_PROFILES.includes(rules.scoreProfile))return familyScoreCategories(rules);
    if(rules.seepRules)return [['cardPoints','Card points'],...(rules.seepVariant==='thirty'?[['cards','Most cards (4)'],['satthi','All-points bonus']]:[]),['sweeps','Sweep points'],['total','This hand (total)']];
    const s=scoreSpec(rules),rows=[];
    if(rules.scoreProfile==='haitian')rows.push(['cards','Captured-card bands (0–30)']);
    if(rules.haitianSetBonus)rows.push(['haitianSets','Four kings / four aces (10 each)']);
    if(s.cards)rows.push(['cards','Most cards ('+s.cards+(s.carryCards?', ties carry':'')+')']);
    if(rules.customizeCardPoints)rows.push(['cardPoints','Card points']);
    if(!rules.customizeCardPoints&&(s.eachCard||s.redCardPoints))rows.push(['cardPoints',s.eachCard?'Captured cards (1 each)':'Red card points']);
    if((rules.handDeclaration||'none')!=='none'||rules.orangeClaims||(rules.profileEconomy||'none')!=='none'||rules.scoreProfile==='bellaDonna')rows.push(['profilePoints',(rules.profileEconomy||'none')!=='none'?'Counter transfers':'Declarations and capture bonuses']);
    if(rules.completeRankBonus)rows.push(['rankSets','Complete sevens / sixes / aces']);
    if(s.perSpade&&!rules.customizeCardPoints)rows.push(['spades','Spades (1 each'+(s.spadeJackBonus?'; J♠ bonus':'')+')']);
    else if(s.overSpades)rows.push(['spades','Spades beyond '+s.overSpades+' (1 each)']);
    else if(s.suitPoints&&!s.perSpade)rows.push(['spades',(s.suitMinimum?s.suitMinimum+' or more ':'Most ')+({S:'spades',C:'clubs',D:'diamonds',H:'hearts'})[s.suit]+' ('+s.suitPoints+')']);
    if(!rules.customizeCardPoints){
      if(s.bigPoints)rows.push(['big',bonusLabel(s.big)+' ('+s.bigPoints+')']);
      if(s.littlePoints)rows.push(['little',bonusLabel(s.little)+' ('+s.littlePoints+')']);
      if(s.ace)rows.push(['aces','Aces ('+s.ace+' each)']);
      if(s.face)rows.push(['faces','Face cards ('+s.face+' each)']);
      if(s.jack)rows.push(['jacks','Jacks ('+s.jack+' each)']);
      if(s.tens)rows.push(['tens','Other tens ('+s.tens+' each)']);
      if(s.extra)rows.push(['extra',Object.entries(s.extra).map(([id,n])=>cardName(allCards(rules).find(card=>cardKey(card)===id)||{id,suit:id[0],rank:Number(id.slice(1))})+' ('+n+')').join(', ')]);
    }
    if(s.prime)rows.push(['prime',(s.primeMode==='lexicographic'?'Setenta':'Primiera')+' ('+s.prime+')']);
    if(s.last)rows.push(['last','Last capture ('+s.last+')']);
    if(rules.sequenceScoring&&rules.sequenceScoring!=='none')rows.push(['sequenceLow','Low '+symbol(rules.sequenceSuit)+' sequence']);
    if(rules.sequenceScoring==='both')rows.push(['sequenceHigh','High '+symbol(rules.sequenceSuit)+' sequence']);
    for(const [key,setting,label] of [['sameSuit','sameSuitBonus','Same-suit captures'],['largeCapture','largeCaptureBonus','Large captures'],['previousCard','previousCardBonus','Previous-card captures']])if(rules[setting])rows.push([key,label+' ('+rules[setting]+' each)']);
    if(rules.identicalCaptureBonus!=='none')rows.push(['identical','Identical-card captures']);
    if(rules.sweepSetupReward)rows.push(['sweepSetup','Sweeps set up']);
    if(captureFamilyEnabled(rules))rows.push(['events','Capture-family bonuses']);
    rows.push(['sweeps',(rules.sweepValue||'fixed')!=='fixed'?'Variable sweep points':'Sweeps ('+(rules.sweepPoints||0)+(rules.sweepCancel?', net':'')+')'],['total','This hand (total)']);
    return rows;
  }
  function scoreHelp(rules){
    if(CAPTURE_SCORE_PROFILES.includes(rules.scoreProfile))return [['Capture protocol',rules.name],['Score',familyScoreCategories(rules).filter(row=>row[0]!=='total').map(row=>row[1]).join('; ')],['Rules reference','See the documented variation and the live phase instructions.']];
    if(rules.seepRules&&rules.seepVariant==='thirty')return [['Point cards','10♦ = 12; 9♠ = 9; 2♠ and each ace = 1.'],['Most cards','4 points. Taking all 30 card points scores 60.'],['Sweep','The value of the played card; no sweep on the final play.'],['Match victory','Win by a cumulative lead of 30. There is no fewer-than-nine-points loss.']];
    if(rules.seepRules)return [['Spades','Their face value: A=1, J=11, Q=12, K=13.'],
      ['Other aces','1 point each.'],['10♦','6 points.'],['Sweep','50 points; 25 on the opening play; none on the final play.'],
      ['Baazi','Win with a cumulative lead of 100, or when the other team scores fewer than 9 in a deal.']];
    const s=scoreSpec(rules),suitNames={S:'spades',H:'hearts',C:'clubs',D:'diamonds'};
    const points=n=>n+' point'+(n===1?'':'s');
    const lines=[];
    if(rules.scoreProfile==='haitian')lines.push(['Captured-card bands','0–26: 0; 27–32: 10; 33–35: 15; 36–39: 20; 40–47: 25; 48–52: 30.']);
    if(rules.haitianSetBonus)lines.push(['Complete ranks','10 points for all four kings and 10 for all four aces.']);
    if(s.eachCard)lines.push(['Captured cards','1 point each.']);
    if(s.redCardPoints)lines.push(['Red cards','2–9 score 1 each; A, 10 and faces score 2 each. Black cards score no card points.']);
    if((rules.handDeclaration||'none')!=='none')lines.push(['Declarations','Declare and expose qualifying three-card combinations before playing them; the bonus is added to the deal score.']);
    if(rules.orangeClaims)lines.push(['Heart-and-diamond bonus','Capturing at least one heart and one diamond from the table opens a 10-point claim.']);
    if(rules.profileEconomy==='papillon')lines.push(['Counters','All transfers, table payments and the pool are tracked as game counters. Most net counters after the agreed dealer circuits wins.']);
    if(rules.completeRankBonus)lines.push(['Complete ranks',points(rules.completeRankBonus)+' for each complete set of four sevens, sixes, or aces.']);
    if((rules.sweepValue||'fixed')!=='fixed')lines.push(['Sweep values',rules.sweepValue==='sum'?'Sum of all captured card values including the played card; jacks do not score.':rules.sweepValue==='bellaDonna'?'Including the played card: 1 per black card and 2 per red card.':'10 points for four or more table cards, otherwise 5; the played card is excluded.']);
    if(s.cards)lines.push(['Most cards',points(s.cards)+(s.carryCards?'; tied points carry to the next hand.':'')]);
    if(rules.customizeCardPoints){
      const scoring=makeDeck(rules).map(c=>[cardName(c),cardPoints(c,rules)]).filter(([,n])=>n);
      lines.push(['Card points',scoring.length?scoring.map(([name,n])=>name+': '+points(n)).join('; ')+'.':'No individual card points.']);
    }
    if(s.perSpade&&!rules.customizeCardPoints){lines.push(['Each spade','1 point']);if(s.spadeJackBonus)lines.push(['Jack of spades (J♠)',s.spadeJackBonus+' extra point']);}
    else if(s.overSpades)lines.push(['Spades beyond '+s.overSpades,'1 point per additional spade.']);
    else if(s.suitPoints&&!s.perSpade)lines.push([(s.suitMinimum?'At least '+s.suitMinimum+' ':'Most ')+suitNames[s.suit],points(s.suitPoints)]);
    if(!rules.customizeCardPoints){
      if(s.bigPoints)lines.push([bonusLabel(s.big),points(s.bigPoints)]);
      if(s.littlePoints)lines.push([bonusLabel(s.little),points(s.littlePoints)]);
      if(s.ace)lines.push(['Each ace',points(s.ace)]);
      if(s.face)lines.push(['Each face card',points(s.face)]);
      if(s.jack)lines.push(['Each jack',points(s.jack)]);
      if(s.tens)lines.push(['Each other ten',points(s.tens)]);
      for(const [id,n] of Object.entries(s.extra||{}))lines.push([cardName(allCards(rules).find(card=>cardKey(card)===id)||{id,suit:id[0],rank:Number(id.slice(1))}),points(n)]);
    }
    if(s.prime)lines.push(s.primeMode==='sevensSixes'?['Barmīla','Most sevens, then most sixes; a tie in both scores nothing.']:s.primeMode==='numerals'?['Setenta','Sum the highest numeral in each suit (1–7); faces and missing suits count zero.']:s.primeMode==='lexicographic'?['Setenta',points(s.prime)+' for the best card in each suit, comparing sevens first, then sixes, aces, fives, fours, threes, twos and courts. All four suits are required; ties score nothing.']:['Primiera',points(s.prime)+' for the best four-suit combination (7=21, 6=18, A=16, 5=15, 4=14, 3=13, 2=12, '+(s.primeFaces?'J=8, Q=9, K=10':'faces=10')+').']);
    if(s.last)lines.push(['Last capture',points(s.last)]);
    if(s.pasurClubs)lines.push(['Three-player club award','With three scoring sides, most clubs scores 7; if two sides tie, the third side scores 7 even when it has fewer clubs.']);
    if(rules.sequenceScoring&&rules.sequenceScoring!=='none')lines.push(['Low '+suitNames[rules.sequenceSuit]+' sequence','Collect at least three consecutive cards from the lowest rank in this suit: 1 point per card'+(rules.sequenceMax?' (maximum '+rules.sequenceMax+' cards)':'')+'.']);
    if(rules.sequenceScoring==='both'){
      const cap=rules.highSequenceMax??rules.sequenceMax;
      lines.push(['High '+suitNames[rules.sequenceSuit]+' sequence','Collect at least three consecutive cards from the highest rank: 5 points for three'+(cap===3?'':', plus 1 per additional card')+(cap?' (maximum '+cap+' cards)':'')+'.']);
    }
    if(rules.completeSuitWin)lines.push(['Complete '+suitNames[rules.sequenceSuit]+' suit','Collect every card of this suit in the chosen deck to win '+((rules.handDeclaration||'').startsWith('cirull')?'immediately':'at the end of the hand')+', regardless of the cumulative scores.']);
    if(rules.sameSuitBonus)lines.push(['Same-suit capture',points(rules.sameSuitBonus)+' when the played card and every captured table card have the same suit.']);
    if(rules.largeCaptureBonus)lines.push(['Large capture',points(rules.largeCaptureBonus)+' for taking at least '+rules.largeCaptureMinimum+' table cards (excluding the played card).']);
    if(rules.previousCardBonus)lines.push(['Previous-card capture',points(rules.previousCardBonus)+' for capturing the previous player’s just-trailed card with a card of the same rank.']);
    if(rules.identicalCaptureBonus!=='none')lines.push(['Identical-card capture',rules.identicalCaptureBonus==='exactFive'?'5 points for taking exactly one identical unbuilt table card, with no other cards.':'The hand capture value when an identical printed card is included in the capture.']);
    if(rules.sweepSetupReward)lines.push(['Sweep setter','Subtract the sweep points from the preceding player; the dealer receives the opening credit.']);
    if(rules.reverseObjective)lines.push(['Match objective','Lowest cumulative score wins after the selected number of deals.']);
    return lines;
  }
  function primeValue(pile,spec={}){
    if(spec.primeMode==='sevensSixes')return 5*pile.filter(c=>c.rank===7).length+pile.filter(c=>c.rank===6).length;
    if(spec.primeMode==='numerals')return SUITS.reduce((sum,suit)=>sum+Math.max(0,...pile.filter(c=>c.suit===suit&&c.rank<=7).map(c=>c.rank)),0);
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
    if(s.eachCard)return s.eachCard;
    if(s.redCardPoints)return redSuit(card)?card.rank===1||card.rank>=10?2:1:0;
    // Distinct printed joker identities do not assign the old Zwicker scoring
    // roles unless the card actually belongs to that joker set.
    const key=card.suit==='X'&&!card.jokerKind?'Joker':cardKey(card);
    return (key===s.big?s.bigPoints:0)+(key===s.little?s.littlePoints:0)+(card.rank===1?s.ace:card.rank>=11&&card.rank<=13?s.face:card.rank===10&&key!==s.big?s.tens:0)+(card.rank===11?s.jack||0:0)+(s.extra?.[key]||0)+(s.perSpade&&card.suit==='S'?1+(card.rank===11?s.spadeJackBonus:0):0);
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
    const high=rules.sequenceScoring==='both'&&highLength>=3?Math.min(highLength,rules.highSequenceMax??highLength)+2:0;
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
    const totals=baseScoreHand(state);
    if(captureFamilyEnabled(state.rules)&&!CAPTURE_SCORE_PROFILES.includes(state.rules.scoreProfile))return totals.map((points,i)=>{const events=scoringSides(state)[i].members.reduce((sum,seat)=>sum+(state.family?.bonus?.[seat]||0),0);return {...points,events,total:points.total+events};});
    return totals;
  }
  function baseScoreHand(state){
    if(CAPTURE_SCORE_PROFILES.includes(state.rules.scoreProfile))return familyScoreHand(state);
    if(state.rules.seepRules)return scoringSides(state).map(side=>{
      const cardPoints=side.captured.reduce((sum,card)=>sum+seepCardPoints(card,state.rules),0);
      const sweeps=side.members.reduce((sum,seat)=>sum+(state.players[seat].sweepPoints||0),0);
      const cards=state.rules.seepVariant==='thirty'&&side.captured.length>26?4:0,satthi=state.rules.seepVariant==='thirty'&&cardPoints+cards===30?30:0;
      return {cardPoints,cards,satthi,sweeps,total:cardPoints+cards+satthi+sweeps,cardCount:side.captured.length,sweepCount:side.sweeps};
    });
    const s=scoreSpec(state.rules),sides=scoringSides(state),piles=sides.map(p=>p.captured);
    const counts=piles.map(p=>p.length),spades=piles.map(p=>p.filter(c=>c.suit==='S').length);
    const suitCounts=piles.map(p=>p.filter(c=>c.suit===s.suit).length),primes=piles.map(p=>primeValue(p,s));
    const leads=(values,i)=>s.sharedPlurality?values[i]===Math.max(...values)&&values.some(v=>v<values[i]):values.every((v,j)=>j===i||values[i]>v);
    return sides.map((side,i)=>{
      const p=piles[i];
      const custom=state.rules.customizeCardPoints;
      const cards=state.rules.scoreProfile==='haitian'?(counts[i]>=48?30:counts[i]>=40?25:counts[i]>=36?20:counts[i]>=33?15:counts[i]>=27?10:0):leads(counts,i)?s.cards+(s.carryCards?state.scoreCarry?.cards||0:0):s.splitCards&&counts.length===2&&counts[0]===counts[1]?s.cards/2:s.tieCards&&counts[i]===Math.max(...counts)?1:0;
      const suitWinner=s.pasurClubs?pasurClubWinner(suitCounts)===i:
        s.suitMinimum?suitCounts[i]>=s.suitMinimum:leads(suitCounts,i);
      const spadesPoints=s.perSpade?(custom?0:spades[i]+p.filter(c=>cardKey(c)==='S11').length*s.spadeJackBonus):s.overSpades?Math.max(0,spades[i]-s.overSpades):suitWinner?s.suitPoints:s.tieSuit&&suitCounts[i]===Math.max(...suitCounts)?1:0;
      const big=custom?0:p.filter(c=>cardKey(c)===s.big).length*s.bigPoints,little=custom?0:p.filter(c=>cardKey(c)===s.little).length*s.littlePoints;
      const aces=custom?0:p.filter(c=>c.rank===1).length*s.ace,faces=custom?0:p.filter(c=>c.rank>=11&&c.rank<=13).length*s.face;
      const tens=custom?0:p.filter(c=>c.rank===10&&cardKey(c)!==s.big).length*s.tens,jacks=custom?0:p.filter(c=>c.rank===11).length*s.jack;
      const extra=custom?0:p.reduce((sum,c)=>sum+(s.extra?.[cardKey(c)]||0),0),individual=custom||s.eachCard||s.redCardPoints?p.reduce((sum,c)=>sum+cardPoints(c,state.rules),0):0;
      const prime=leads(primes,i)?s.prime:0,last=state.lastCapture!==null&&sideFor(state.rules,state.lastCapture)===i?s.last:0;
      const net=state.rules.sweepCancel?Math.max(0,side.sweeps-(state.rules.endgameRule==='dominican'?Math.min(...sides.map(p=>p.sweeps)):sides.reduce((n,p,j)=>n+(j===i?0:p.sweeps),0))):side.sweeps;
      const sweeps=(!state.rules.sweepValue||state.rules.sweepValue==='fixed')?net*state.rules.sweepPoints:side.members.reduce((n,seat)=>n+(state.players[seat].profileSweepPoints||0),0);
      const identical=side.members.reduce((n,seat)=>n+(state.players[seat].captureBonuses?.identical||0),0),sweepSetup=side.members.reduce((n,seat)=>n+(state.players[seat].captureBonuses?.sweepSetup||0),0);
      const profilePoints=side.members.reduce((n,seat)=>n+(state.players[seat].profilePoints||0),0);
      const haitianSets=state.rules.haitianSetBonus?[1,13].filter(rank=>p.filter(c=>c.rank===rank).length===4).length*10:0;
      const rankSets=(state.rules.completeRankBonus||0)*[1,6,7].filter(rank=>p.filter(c=>c.rank===rank).length===4).length;
      const sequence=scoreSequences(p,state.rules),bonuses=side.captureBonuses;
      return {cards,spades:spadesPoints,big,little,aces,sweeps,profilePoints,rankSets,haitianSets,total:cards+spadesPoints+big+little+aces+sweeps+faces+tens+jacks+extra+individual+prime+last+sequence.total+bonuses.sameSuit+bonuses.largeCapture+bonuses.previousCard+profilePoints+rankSets+haitianSets+identical+sweepSetup,
        ...(state.rules.identicalCaptureBonus!=='none'?{identical}:{}),...(state.rules.sweepSetupReward?{sweepSetup}:{}),cardCount:counts[i],spadeCount:spades[i],sweepCount:side.sweeps,
        ...(custom||s.eachCard||s.redCardPoints?{cardPoints:individual}:{}),...(s.face?{faces}:{}),...(s.tens?{tens}:{}),...(s.jack?{jacks}:{}),...(s.extra?{extra}:{}),...(s.prime?{prime}:{}),...(s.last?{last}:{}),
        ...(state.rules.sequenceScoring&&state.rules.sequenceScoring!=='none'?{sequenceLow:sequence.low}:{}),...(state.rules.sequenceScoring==='both'?{sequenceHigh:sequence.high}:{}),
        ...(state.rules.completeSuitWin?{completeSuit:sequence.completeSuit}:{}),
        ...(state.rules.sameSuitBonus||bonuses.sameSuit?{sameSuit:bonuses.sameSuit}:{}),...(state.rules.largeCaptureBonus||bonuses.largeCapture?{largeCapture:bonuses.largeCapture}:{}),...(state.rules.previousCardBonus||bonuses.previousCard?{previousCard:bonuses.previousCard}:{})};
    });
  }
  function finishPapillonHand(state){
    const n=state.players.length,candidates=state.papillonCandidates||[];
    const winner=Array.from({length:n},(_,i)=>seatAfter(state.rules,state.dealer,-i)).find(seat=>candidates.includes(seat));
    const recipient=winner??state.lastSpread;
    if(recipient!=null)state.players[recipient].captured.push(...state.table.flatMap(cardsInElement));
    else state.unclaimed=[...(state.unclaimed||[]),...state.table.flatMap(cardsInElement)];
    state.table=[];
    if(winner!==undefined){state.players[winner].profilePoints=(state.players[winner].profilePoints||0)+(state.profilePool||0);state.profilePool=0;}
    else if(state.lastSpread!=null)transferProfileCounters(state,state.lastSpread,1);
    const counts=state.players.map(p=>p.captured.length),most=Math.max(...counts),leaders=counts.flatMap((v,i)=>v===most?[i]:[]);
    if(leaders.length===1){transferProfileCounters(state,leaders[0],state.papillonCardCarry||1);state.papillonCardCarry=1;}
    else state.papillonCardCarry=(state.papillonCardCarry||1)+1;
    const totals=scoreHand(state),scores=state.players.map((p,i)=>p.score+totals[i].total);
    for(let i=0;i<n;i++)state.players[i].score=scores[i];
    // The selected published convention continues until a final unclaimed
    // pool is won, instead of splitting an indivisible counter balance.
    const finished=state.round>=(state.rules.matchDeals||n)&&state.profilePool===0;
    const best=Math.max(...scores),overall=scores.flatMap((v,i)=>v===best?[i]:[]);
    state.phase=finished?'gameOver':'roundOver';
    state.result={points:totals,scores,winner:finished&&overall.length===1?overall[0]:null,finishedRound:state.round,categories:scoreCategories(state.rules),
      papillon:{dealWinner:winner??null,pool:state.profilePool,cardCarry:state.papillonCardCarry,continueForPool:state.round>=(state.rules.matchDeals||n)&&state.profilePool>0}};
  }
  function orderedCassinoWinner(state,sides,totals){
    const running=sides.map(side=>side.score),target=state.rules.winningScore;
    const stages=['cards','spades','big','little','S1','C1','H1','D1','sweeps'];
    for(const stage of stages){
      for(let i=0;i<sides.length;i++)running[i]+=stage.endsWith('1')?sides[i].captured.filter(c=>cardKey(c)===stage).length:totals[i][stage]||0;
      const crossed=running.flatMap((v,i)=>v>=target?[i]:[]);
      if(crossed.length===1)return crossed[0];
      if(crossed.length>1){const best=Math.max(...running),leaders=crossed.filter(i=>running[i]===best);return leaders.length===1?leaders[0]:-1;}
    }
    return -1;
  }
  function finishHand(state){
    if(captureFamilyEnabled(state.rules))return familyFinish(state);
    if(state.rules.profileEconomy==='papillon'){finishPapillonHand(state);return;}
    const recipient=state.rules.residueOwner==='dealer'?state.dealer:state.rules.residueOwner==='lastActor'?state.lastActor:state.rules.residueOwner==='none'?null:state.lastCapture;
    if(state.setAside?.length){if(recipient!==null)state.players[recipient].captured.push(...state.setAside);else state.unclaimed=(state.unclaimed||[]).concat(state.setAside);state.setAside=[];}
    if(state.table.length&&recipient!==null){
      state.players[recipient].captured.push(...state.table.flatMap(cardsInElement));
      state.lastAction+=' Remaining table cards awarded to '+state.players[recipient].name+'.';
    }else if(state.table.length){
      state.unclaimed=(state.unclaimed||[]).concat(state.table.flatMap(cardsInElement));
      state.lastAction+=' No player captured; table residue is unclaimed.';
    }
    state.table=[];
    if(state.rules.seepRules){
      const totals=scoreHand(state),sides=scoringSides(state);
      const previousLead=state.seepLead??((state.players[0].score||0)-(state.players[1].score||0));
      const dealDifference=totals[0].total-totals[1].total,lead=previousLead+dealDifference;
      const minimumLoser=state.rules.seepVariant==='thirty'?-1:totals.findIndex(p=>p.total<9);
      const winner=minimumLoser>=0?1-minimumLoser:Math.abs(lead)>=state.rules.winningScore?(lead>0?0:1):null;
      const scores=[Math.max(0,lead),Math.max(0,-lead)];
      state.seepLead=lead;
      for(let seat=0;seat<state.players.length;seat++)state.players[seat].score=scores[sideFor(state.rules,seat)];
      const dealerWinning=lead!==0&&sideFor(state.rules,state.dealer)===(lead>0?0:1);
      let nextDealer=dealerWinning?seatAfter(state.rules,state.dealer):state.dealer;
      if(winner!==null)nextDealer=seatAfter(state.rules,nextDealer,state.players.length===2?1:2);
      state.phase=winner===null?'roundOver':'gameOver';
      state.result={points:totals,scores,winner,finishedRound:state.round,categories:scoreCategories(state.rules),
        sides:sides.map(({id,members,name})=>({id,members,name})),
        seep:{previousLead,dealDifference,lead,baaziWinner:winner,reason:winner===null?null:minimumLoser>=0?'minimum':'lead',nextDealer}};
      return;
    }
    let totals=scoreHand(state);const sides=scoringSides(state),spec=scoreSpec(state.rules);
    let restrictedWinner=-1;
    if(state.rules.endgameRule==='dominican'){
      const eligible=[];
      totals=totals.map((p,i)=>{
        const key=sides[i].score===18?'cards':sides[i].score===19?'big':sides[i].score===20?'spades':null;
        if(!key)return p;
        if(p[key])eligible.push(i);
        const filtered={...p};for(const [name] of scoreCategories(state.rules))if(name!=='total')filtered[name]=0;
        filtered[key]=p[key];filtered.total=p[key];return filtered;
      });
      if(eligible.length)restrictedWinner=(state.dominicanEvents||[]).find(e=>eligible.includes(e.side))?.side??eligible[0];
    }
    if(spec.carryCards)state.scoreCarry={...state.scoreCarry,cards:totals.some(p=>p.cards)?0:(state.scoreCarry?.cards||0)+spec.cards};
    const orderedWinner=state.rules.endgameRule==='orderedCassino'?orderedCassinoWinner(state,sides,totals):-1;
    const scores=sides.map((side,i)=>side.score+totals[i].total),fixed=Number(state.rules.dealsPerPlayer)*state.players.length||Number(state.rules.matchDeals)||0;
    for(let i=0;i<state.players.length;i++)state.players[i].score=scores[sideFor(state.rules,i)];
    const complete=state.rules.completeSuitWin?totals.findIndex(p=>p.completeSuit):-1;
    const reached=complete>=0||(fixed?state.round>=fixed:scores.some(s=>s>=state.rules.winningScore));
    const best=state.rules.reverseObjective?Math.min(...scores):Math.max(...scores),leaders=scores.flatMap((v,i)=>v===best?[i]:[]);
    const winner=restrictedWinner>=0?restrictedWinner:orderedWinner>=0?orderedWinner:complete>=0?complete:reached&&leaders.length===1?leaders[0]:null;
    state.phase=reached&&(fixed||winner!==null)?'gameOver':'roundOver';
    state.result={points:totals,scores,winner,finishedRound:state.round,categories:scoreCategories(state.rules),
      ...(complete>=0?{winReason:'completeSuit',winningSuit:state.rules.sequenceSuit}:{}),
      ...(state.players.length>2?{sides:sides.map(({id,members,name})=>({id,members,name}))}:{})};
  }
  function nextHand(state, random = Math.random) {
    if (state.phase !== 'roundOver') return null;
    let nextDealer=state.rules.seepRules?state.result.seep.nextDealer:seatAfter(state.rules,state.dealer);
    if(state.rules.africanRules==='southAfrican'){const points=state.result.points.map(p=>p.total),low=Math.min(...points);let starter=seatAfter(state.rules,state.dealer);for(let n=0;n<state.players.length&&points[starter]!==low;n++)starter=seatAfter(state.rules,starter);nextDealer=seatAfter(state.rules,starter,state.players.length-1);}
    const next=makeState(state.rules,nextDealer,
      state.players.map(p => p.score), state.round + 1, random);
    next.scoreCarry={...state.scoreCarry,cards:state.scoreCarry?.cards||0};
    if(state.rules.profileEconomy==='papillon'){
      next.profilePool+=(state.profilePool||0);next.papillonCardCarry=state.papillonCardCarry||1;
    }
    return next;
  }
  // All table-card subsets whose sum is value. Pruned by positive card values.
  function valueGroups(state, target, max = 160) {
    const matching = state.table.filter(e => e.type === 'build' && e.value === target).map(e => [e.id]);
    const loose = state.table.filter(e => e.type === 'loose' && tableCardValues(e.card,state.rules).length || state.rules.additiveBuilds&&e.type==='build'&&e.groups.length===1&&e.value<target)
      .map(e => ({id:e.id, vals:e.type==='build'?[e.value]:tableCardValues(e.card,state.rules)}));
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
    if(captureFamilyEnabled(state.rules))return familyActions(state,card.id).filter(a=>a.kind==='capture').slice(0,limit);
    if(state.rules.protectedBuilds||(state.rules.profileCapture||'standard')!=='standard'||state.rules.allMatchingFaces||(state.rules.captureRule||'match')!=='match'||(state.rules.cardPowers||'none')!=='none'){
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
      const moves=[];for(const move of rankCaptureMoves(state.table,card,state.rules)){moves.push(move);if(moves.length>=limit)break;}return moves;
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
    if(state.rules.builds&&state.rules.protectedBuilds){const moves=[];for(const move of protectedBuildMoves(state,card)){moves.push(move);if(moves.length>=max)break;}return moves;}
    if (!state.rules.builds || cardValue(card, state.rules) === null) return [];
    const relevant = state.table.filter(e => e.type === 'loose' && cardValue(e.card,state.rules,'table') !== null);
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
    if(['capture','pileCapture','pluck'].includes(move.kind)&&limits.noCapture)return false;
    if(['build','tableBuild','pileBuild'].includes(move.kind)){
      if(limits.noBuild)return false;
      if(limits.noMultiBuild){
        const check=validateAction(state,move);
        return !!check.ok&&check.build.groups.length===1;
      }
    }
    return true;
  }
  function allComputerMoves(state, limit = 500, limits = {}) {
    if(state.openingFlow&&state.opening?.stage==='bid')return legalOpeningBids(state);
    if(captureFamilyEnabled(state.rules))return familyActions(state).filter(move=>!state.openingFlow||validateAction(state,move).ok).slice(0,limit);
    const profile=profileActions(state);if(profileMandatoryActions(state))return profile;
    if(state.rules.seepRules&&state.opening?.stage==='bid')return legalSeepBids(state);
    const moves=[...profile,...buildingFamilyActions(state)].filter(m=>cpuPlaytestAllowed(state,m,limits));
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
      throw new Error('Bot playtest restrictions leave no legal move. Change the temporary restrictions in Settings to continue.');
    }
    let best=options[0],bestScore=-Infinity;
    for(const move of options){
      const score=moveScore(state,move)+random()*.6;
      if(score>bestScore){best=move;bestScore=score;}
    }
    return best;
  }
  function quickPlaytestMove(state,limits={}){
    if(captureFamilyEnabled(state.rules))return quickLegalMove(state);
    const profile=preferredProfileAction(state);if(profile)return profile;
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
    if(captureFamilyEnabled(state.rules))return familyMoveScore(state,move);
    if(move.kind==='endTurn')return -.05;
    if(move.kind==='pluck')return 1+state.table.filter(e=>move.targetIds.includes(e.id)).length*.1;
    if(move.kind==='tableBuild'||move.kind==='pileBuild'){const check=validateAction(state,move);if(!check.ok)return -1e9;return (move.cardId?1:.3)+(check.borrowed||[]).reduce((n,e)=>n+1+cardPoints(e.card,state.rules)*2,0)+check.build.groups.flat().length*.03;}
    if(move.kind==='pileCapture'){const check=validateAction(state,move);return check.ok?3+check.selected.flatMap(cardsInElement).reduce((n,c)=>n+1+2*cardPoints(c,state.rules),0):-1e9;}
    if(move.kind==='handDeclare')return 1000+(move.points||0)*10;
    if(move.kind==='orangeClaim')return 1000;
    if(move.kind==='orangePass')return -100;
    if(move.kind==='openingChoice')return move.destination==='hand'?1:0;
    if(move.kind==='spreadHand')return -5;
    if(move.kind==='papillonTriple')return 12;
    if(move.kind==='bid')return state.players[state.turn].hand.filter(c=>c.rank===move.value).length*2+move.value*.08;
    if(move.kind==='claim')return 100000;
    const playedCards=(move.cardIds||[move.cardId]).map(id=>state.players[state.turn].hand.find(c=>c.id===id)).filter(Boolean);
    const card=playedCards[0];
    if(state.rules.seepRules){
      if(move.kind==='capture'){
        const selection=state.table.filter(e=>move.targetIds.includes(e.id));
        const value=[card,...selection.flatMap(cardsInElement)].reduce((sum,c)=>sum+seepCardPoints(c,state.rules),0);
        const final=!hasPlayableStock(state)&&state.players.every((p,i)=>p.hand.length===(i===state.turn?1:0));
        return value+(selection.length===state.table.length&&!final?(state.moveNumber===0?25:50):0)+selection.length*.1;
      }
      if(['build','tableBuild','pileBuild'].includes(move.kind)){
        const check=validateAction(state,move),cards=state.table.filter(e=>move.targetIds.includes(e.id)).flatMap(cardsInElement);
        return 1+cards.reduce((sum,c)=>sum+seepCardPoints(c,state.rules),0)*.18+(check.ok&&check.build.groups.length>1?1:0);
      }
      return -.1-seepCardPoints(card,state.rules)*.7-card.rank*.03;
    }
    if (move.kind === 'capture') {
      const selection = state.table.filter(e => move.targetIds.includes(e.id));
      const cards=[...playedCards,...selection.flatMap(cardsInElement)];
      const swept = selection.length === state.table.length;
      const spec=scoreSpec(state.rules);
      const specials=state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino'?cards.reduce((n,c)=>n+2*cardPoints(c,state.rules)+(c.suit===spec.suit&&!spec.perSpade?spec.suitPoints*.55:0)+(spec.prime&&c.rank===7?1.5:0),0):cards.reduce((s, c) => s + (cardKey(c)==='D10' ? 4.1 : 0) + (cardKey(c)==='S2' ? 2.7 : 0) + (c.rank === 1 ? 1.8 : 0) + (c.suit === 'S' ? state.rules.spadeScoring ? 1.2 : 0.55 : 0), 0);
      const bonuses=Object.values(captureBonusPoints(state,card,selection)).reduce((sum,n)=>sum+n,0);
      let sequenceGain=0;
      if(state.rules.sequenceScoring&&state.rules.sequenceScoring!=='none'||state.rules.completeSuitWin){
        const own=scoringSides(state)[sideFor(state.rules,state.turn)].captured;
        const before=scoreSequences(own,state.rules),after=scoreSequences([...own,...cards],state.rules);
        sequenceGain=after.total-before.total+(state.rules.completeSuitWin&&after.completeSuit&&!before.completeSuit?100:0);
      }
      if(state.rules.reverseObjective)return -cards.reduce((sum,c)=>sum+cardPoints(c,state.rules),0)-2*(swept?state.rules.sweepPoints*(state.rules.doubleIdenticalSweep&&selection.length===1&&selection[0].type==='loose'&&cardKey(card)===cardKey(selection[0].card)?2:1):0)-cards.length*.01;
      return 3 + (cards.length - 1) * 1.3 + specials + 2*(bonuses+sequenceGain) + (swept ? 3.2 + (sweepEligible(state,card,selection)?state.rules.sweepPoints*2:0) : 0) + selection.filter(e => e.type === 'build').length * 1.1;
    }
    if (move.kind === 'build') {
      const chosen = state.table.filter(e => move.targetIds.includes(e.id));
      const consumed = chosen.flatMap(cardsInElement);
      const risk = 1.2 + Math.max(0,...state.players.filter((p,i)=>!sameSide(state.rules,i,state.turn)).map(p=>p.hand.length-2)) * 0.3;
      const valuable=state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino'?consumed.reduce((sum,c)=>sum+cardPoints(c,state.rules)*.75,0):(consumed.some(c=>cardKey(c)==='D10')?1.5:0);
      return 1.5 + consumed.length * 0.6 + valuable - risk;
    }
    const v=cardValue(card,state.rules)||11;
    if(state.rules.reverseObjective)return .1+v*.01+cardPoints(card,state.rules)*.05;
    if(state.rules.customizeCardPoints||state.rules.scoreProfile&&state.rules.scoreProfile!=='cassino')return -.1-2*cardPoints(card,state.rules)-(v>=8?.35:0);
    return -0.1 - (cardKey(card)==='D10' ? 4 : 0) - (cardKey(card)==='S2' ? 2 : 0) - (card.rank === 1 ? 1.1 : 0) - (v >= 8 ? 0.35 : 0);
  }
  function chooseComputerMove(state, random = Math.random) {
    if(state.openingFlow&&state.opening?.stage==='bid')return quickLegalMove(state);
    if(captureFamilyEnabled(state.rules)){
      if(state.rules.difficulty==='hard'||state.rules.difficulty==='expert')return analyzeComputerMove(publicPosition(state),{random}).move;
      const options=familyOutcomes(state).filter(option=>!state.openingFlow||validateAction(state,option.action).ok);if(!options.length)throw Error('No legal capture-family action.');
      if(state.rules.difficulty==='casual'&&state.rules.familyCalls!=='money'){const captures=options.filter(o=>['capture','steal','stockCapture'].includes(o.action.kind));const choices=captures.length&&random()<.78?captures:options;return choices[Math.floor(random()*choices.length)].action;}
      let best=options[0],bestScore=-Infinity;for(const option of options){const score=familyOutcomeScore(state,option)+random()*.6;if(score>bestScore){best=option;bestScore=score;}}return best.action;
    }
    const profile=preferredProfileAction(state);if(profile)return profile;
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
    if(state?.openingFlow&&state.opening?.stage==='bid'){yield* legalOpeningBids(state);return;}
    if(state&&captureFamilyEnabled(state.rules)){for(const move of familyActions(state))if(!stop()&&(!state.openingFlow||validateAction(state,move).ok))yield move;return;}
    if(!state||state.phase!=='playing')return;
    const special=profileActions(state).filter(move=>move.kind!=='claim');yield* special;if(profileMandatoryActions(state))return;
    if(state.rules.seepRules&&state.opening?.stage==='bid'){yield* legalSeepBids(state);return;}
    if(!visibleOnly&&claimStatus(state).ok)yield {kind:'claim',playerIndex:state.turn};
    for(const move of buildingFamilyActions(state,[])){if(stop())return;if(cpuPlaytestAllowed(state,move,limits))yield move;}
    for(const move of africanExtraActions(state,null,null,Infinity,false,stop)){if(stop())return;if(move.cardId&&cpuPlaytestAllowed(state,move,limits))yield move;}
    if(!limits.noCapture)yield* multiHandMoves(state,null,null,stop);
    const hand=state.players[state.turn].hand;
    const rules=state.rules;
    const loose=state.table.filter(x=>x.type==='loose');
    const builds=state.table.filter(x=>x.type==='build');
    const seen=new Set();
    const key=(cardId,ids)=>JSON.stringify([cardId,[...ids].sort()]);
    function unique(move){
      if(!cpuPlaytestAllowed(state,move,limits))return false;
      const selection=key(move.cardId,move.targetIds||[]);
      const k=visibleOnly?selection:JSON.stringify([selection,move.kind,move.value,move.mode,move.buildOwner]);
      if(seen.has(k))return false;
      seen.add(k);return true;
    }
    const numericEntries=target=>loose.map(x=>({id:x.id,
      values:cardValues(x.card,rules,x.context||'table').filter(v=>v<=target)})).filter(x=>x.values.length);
    if(!limits.noCapture)for(const card of hand){
      if(stop())return;
      for(const move of rawCaptureMoves(state,card,stop))if(validateAction(state,move).ok&&unique(move))yield move;
    }
    if(rules.mutableBuilds&&!limits.noBuild)for(const card of hand)for(const ids of [[],...state.table.map(e=>[e.id])])for(const move of legalBuildOptions(state,card.id,ids)){if(stop())return;if(unique(move))yield move;}
    if(rules.builds&&rules.protectedBuilds&&!limits.noBuild)for(const card of hand)yield* protectedBuildMoves(state,card,stop);
    if(rules.builds&&!rules.protectedBuilds&&!limits.noBuild)for(const card of hand){
      if(stop())return;
      const played=cardValues(card,rules);
      if(!played.length)continue;
      const targets=rules.seepRules?[9,10,11,12,13]:rules.buildAnything
        ? buildTargets(rules)
        : [...new Set([...hand.filter(c=>c.id!==card.id).flatMap(c=>cardValues(c,rules)),...(rules.buildForPartner?(state.buildSignals||[]).filter(s=>s.player!==state.turn&&sameSide(rules,s.player,state.turn)).map(s=>s.value):[])])];
      function* options(ids,target){
        if(stop()||(visibleOnly&&seen.has(key(card.id,ids))))return;
        for(const move of legalBuildOptions(state,card.id,ids)){
          if(move.value===target&&unique(move))yield move;
        }
      }
      for(const target of targets){
        if(stop())return;
        const entries=rules.colorArithmetic?loose.map(x=>({id:x.id,values:constructionValues(x.card,rules,'table')})).filter(x=>x.values.length):numericEntries(target);
        const values=rules.colorArithmetic?constructionValues(card,rules):played.filter(v=>v<=target);
        if(rules.singleCardBuild)yield* options([],target);
        if(rules.subtractiveBuilds)for(const item of loose)yield* options([item.id],target);
        if(!values.length&&!rules.subtractiveBuilds)continue;
        for(const ids of hintSubsets(entries,target,values,false,stop))yield* options(ids,target);
        for(const build of builds){
          if(stop())return;
          if(rules.raiseWithTableCards&&build.groups.length===1&&target>build.value){const difference=target-build.value;for(const ids of hintSubsets(numericEntries(difference),difference,played,false,stop))yield* options([build.id,...ids],target);}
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
  function publicProfileFields(state){
    return {opening:state.opening||null,orangeWindow:state.orangeWindow||null,profilePool:state.profilePool||0,
      papillonCandidates:state.papillonCandidates||[],papillonForcedSpread:state.papillonForcedSpread??null,
      lastSpread:state.lastSpread??null,papillonCardCarry:state.papillonCardCarry||1,dominicanEvents:state.dominicanEvents||[],
      replenishmentNumber:state.replenishmentNumber||0,openingAllotments:state.openingAllotments||null,
      openingEvents:state.openingEvents||[],openingFlow:state.openingFlow?{index:state.openingFlow.index,opener:state.openingFlow.opener,bidder:state.openingFlow.bidder,bid:state.openingFlow.bid,played:state.openingFlow.played,turnAfterPlay:state.openingFlow.turnAfterPlay,allotted:state.openingFlow.allotted.slice(),tableOrder:state.openingFlow.tableOrder.slice(),events:openingCopy(state.openingFlow.events),attempts:state.openingFlow.attempts}:null};
  }
  function restoreSampleOpening(state,view,random){
    Object.assign(state,openingCopy(publicProfileFields(view)));
    if(state.openingFlow){
      state.openingFlow.credits=Object.fromEntries(state.players.flatMap((p,i)=>p.hand.map(c=>[c.id,i])));
      state.openingFlow.rngState=Math.floor(random()*4294967296)>>>0;
    }
    return state;
  }
  function publicProfilePlayer(player){
    return {profilePoints:player.profilePoints||0,profileSweepPoints:player.profileSweepPoints||0,
      declarationBlocked:!!player.declarationBlocked,declaredGroup:player.declaredGroup||[],exposedCardIds:player.exposedCardIds||[]};
  }
  function publicPosition(state){
    const root=state.turn;
    let players=state.players.map((p,i)=>({
      name:p.name,score:p.score,sweeps:p.sweeps,captured:state.rules.africanRules==='swazi'&&!sameSide(state.rules,i,root)&&p.captured.length?[...p.captured.slice(0,-1).sort((a,b)=>a.id.localeCompare(b.id)),p.captured.at(-1)]:p.captured,captureBonuses:p.captureBonuses,...(state.rules.seepRules?{sweepPoints:p.sweepPoints||0}:{}),
      ...publicProfilePlayer(p),exposedCards:p.hand.filter(c=>(p.exposedCardIds||[]).includes(c.id)),
      handCount:p.hand.length,...(i===root?{hand:p.hand}:{})
    }));
    if(captureFamilyEnabled(state.rules))players=familyPublicPlayers(state,root,players);
    return JSON.parse(JSON.stringify({rules:state.rules,players,table:state.table,...(captureFamilyEnabled(state.rules)?familyPublicFields(state,root):{}),
      stockCount:state.stock.length,turn:root,lastCapture:state.lastCapture,extraTurnFor:state.extraTurnFor,lastActor:state.lastActor,previousPlay:state.previousPlay,scoreCarry:state.scoreCarry,
      nextId:state.nextId,moveNumber:state.moveNumber,dealer:state.dealer,
      round:state.round,phase:state.phase,...publicProfileFields(state),unclaimedCount:(state.unclaimed||[]).length,dealNumber:state.dealNumber,setAside:(state.setAside||[]).filter(c=>!(state.hiddenAsideIds||[]).includes(c.id)),hiddenAsideCount:(state.setAside||[]).filter(c=>(state.hiddenAsideIds||[]).includes(c.id)).length,hiddenTableCount:(state.hiddenTable||[]).length,hiddenTableSlots:(state.hiddenTable||[]).map(e=>e.id),buildSignals:state.buildSignals,buildingTurn:state.buildingTurn,pluckUsed:state.pluckUsed,...(state.rules.seepRules?{opening:state.opening||null,
        hiddenTableCount:(state.hiddenTable||[]).length,seepLead:state.seepLead||0}:{})}));
  }
  // Draw a plausible hidden world from the unseen deck. Public build
  // obligations constrain the opponent's hand; reserve distinct cards.
  // With an exhausted stock the remaining unseen cards determine the hand.
  function samplePublicPosition(view,random=Math.random){
    if(captureFamilyEnabled(view.rules))return sampleCapturePublicPosition(view,random);
    const root=view.turn,n=view.players.length;
    const known=new Set([
      ...view.players[root].hand,
      ...view.players.flatMap(p=>p.exposedCards||[]),
      ...view.players.flatMap(p=>p.captured),
      ...view.table.flatMap(cardsInElement),...(view.setAside||[])
    ].map(c=>c.id));
    const future=visualAssignedIds(view.rules.openingSequence,view.openingFlow?view.openingFlow.index+1:Infinity);
    const available=makeDeck(view.rules).filter(c=>!known.has(c.id)),reservedStock=available.filter(c=>future.has(c.id));
    if(reservedStock.length!==future.size||reservedStock.length>view.stockCount)return null;
    const pool=shuffle(available.filter(c=>!future.has(c.id)),random);
    const reservationItems=view.table.filter(b=>b.type==='build').flatMap(b=>buildOwners(b).map(owner=>({owner,value:b.value,protectedElement:b.protected?b:null})));
    if(view.rules.buildForPartner)for(const signal of view.buildSignals||[])if(!reservationItems.some(o=>o.owner===signal.player&&o.value===signal.value))reservationItems.push({owner:signal.player,value:signal.value});
    const obligations=view.rules.buildAnything?[]:reservationItems.filter((o,i,all)=>o.owner!==root&&(!view.rules.mutableBuilds||all.findIndex(x=>x.owner===o.owner&&x.value===o.value)===i)).map(o=>({...o,
      choices:pool.map((c,i)=>(o.protectedElement?canCaptureProtected(o.protectedElement,c,view.rules):cardValues(c,view.rules).includes(o.value))?i:-1).filter(i=>i>=0)})).sort((a,b)=>a.choices.length-b.choices.length);
    const hidden=Array.from({length:n},(_,i)=>i===root?[]:(view.players[i].exposedCards||[]).slice()),reserved=new Set();
    const fixedExposed=hidden.map(cards=>cards.slice()),reservedExposed=new Set();
    function reserve(i){
      if(i===obligations.length)return true;
      const ob=obligations[i];
      // A revealed card still occupies one physical reserve slot. Newly
      // allocated unseen cards cannot satisfy a second independent promise.
      for(const card of fixedExposed[ob.owner]){
        if(reservedExposed.has(card.id)||!(ob.protectedElement?canCaptureProtected(ob.protectedElement,card,view.rules):cardValues(card,view.rules).includes(ob.value)))continue;
        reservedExposed.add(card.id);
        if(reserve(i+1))return true;
        reservedExposed.delete(card.id);
      }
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
    if(remaining.length<view.stockCount-reservedStock.length+hiddenTableCount+(view.hiddenAsideCount||0))return null;
    const hiddenTable=remaining.splice(0,hiddenTableCount).map((card,i)=>({id:view.hiddenTableSlots?.[i]||'seep-hidden-'+i,type:'loose',card}));
    const hiddenAside=remaining.splice(0,view.hiddenAsideCount||0);
    const players=view.players.map((p,i)=>({name:p.name,score:p.score||0,sweeps:p.sweeps||0,
      captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0,...p.captureBonuses},
      ...publicProfilePlayer(p),captured:view.rules.africanRules==='swazi'&&!sameSide(view.rules,i,root)&&p.captured.length?[...shuffle(p.captured.slice(0,-1),random),p.captured.at(-1)]:p.captured.slice(),hand:(i===root?p.hand:hidden[i]).slice(),...(view.rules.seepRules?{sweepPoints:p.sweepPoints||0}:{})}));
    return restoreSampleOpening({rules:view.rules,players,table:view.table.map(e=>({...e})),stock:remaining.slice(0,view.stockCount-reservedStock.length).concat(reservedStock),unclaimed:remaining.slice(view.stockCount-reservedStock.length,view.stockCount-reservedStock.length+(view.unclaimedCount||0)),hiddenTable,
      turn:root,lastCapture:view.lastCapture,extraTurnFor:view.extraTurnFor,lastActor:view.lastActor,previousPlay:view.previousPlay?{...view.previousPlay}:null,scoreCarry:{cards:0,...view.scoreCarry},nextId:view.nextId,moveNumber:view.moveNumber,
      dealer:view.dealer,round:view.round,phase:view.phase,result:null,lastAction:'',log:[],...JSON.parse(JSON.stringify(publicProfileFields(view))),dealNumber:view.dealNumber,setAside:[...(view.setAside||[]),...hiddenAside],hiddenAsideIds:hiddenAside.map(c=>c.id),buildSignals:(view.buildSignals||[]).map(s=>({...s})),buildingTurn:view.buildingTurn?JSON.parse(JSON.stringify(view.buildingTurn)):null,pluckUsed:(view.pluckUsed||[]).slice(),
      ...(view.rules.seepRules?{opening:view.opening?{...view.opening}:null,seepLead:view.seepLead||0}:{})},view,random);
  }
  // Cheap legal safety move: direct captures (including owned builds), then
  // a legal trail. A valid state always permits one or the other. No hidden
  // cards are read, even when the worker is unavailable or times out.
  function quickLegalMove(state){
    if(state.openingFlow&&state.opening?.stage==='bid')return legalOpeningBids(state).reduce((best,move)=>!best||moveScore(state,move)>moveScore(state,best)?move:best,null);
    if(captureFamilyEnabled(state.rules)){const options=familyOutcomes(state).filter(option=>!state.openingFlow||validateAction(state,option.action).ok);if(!options.length)throw Error('No legal family action.');return options.reduce((best,option)=>familyOutcomeScore(state,option)>familyOutcomeScore(state,best)?option:best).action;}
    const profile=preferredProfileAction(state);if(profile)return profile;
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
    if(captureFamilyEnabled(state.rules)||state.openingFlow)return JSON.parse(JSON.stringify({...state,log:[]}));
    // Cards, groups and rules are immutable during applyAction. Only copy
    // the containers it mutates, not the entire serialized match history.
    return {...state,...JSON.parse(JSON.stringify(publicProfileFields(state))),players:state.players.map(p=>({...p,hand:p.hand.slice(),captured:p.captured.slice(),declaredGroup:(p.declaredGroup||[]).slice(),exposedCardIds:(p.exposedCardIds||[]).slice(),captureBonuses:{...p.captureBonuses}})),
      stock:state.stock.slice(),table:state.table.slice(),setAside:(state.setAside||[]).slice(),buildSignals:(state.buildSignals||[]).map(s=>({...s})),buildingTurn:state.buildingTurn?JSON.parse(JSON.stringify(state.buildingTurn)):null,pluckUsed:(state.pluckUsed||[]).slice(),scoreCarry:{...state.scoreCarry},log:[],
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
        const worth=cardsInElement(item).reduce((sum,c)=>sum+seepCardPoints(c,state.rules)+.1,0);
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
    if(state.rules.reverseObjective){const side=sideFor(state.rules,root),sides=scoringSides(state);if(state.phase!=='playing'){const margin=Math.min(...sides.filter(s=>s.id!==side).map(s=>s.score))-sides[side].score;return margin+(state.phase==='gameOver'&&state.result.winner!=null?(state.result.winner===side?100:-100):0);}const points=scoreHand(state),values=sides.map((s,i)=>s.score+points[i].total);return Math.min(...values.filter((_,i)=>i!==side))-values[side];}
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
        if(c.suit==='S'){spades++;if(rules.spadeScoring&&cardKey(c)==='S11')special++;}
        special+=(c.rank===1?1:0)+(cardKey(c)==='D10'?2:0)+(cardKey(c)==='S2'?1:0);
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
        const values=tableCardValues(item.card,rules);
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
    if(!hasPlayableStock(state)&&state.lastCapture!==null){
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
    if(view.openingFlow){const world=samplePublicPosition(view,options.random||Math.random);if(!world)throw Error('No plausible opening position.');const moves=allComputerMoves(world);if(!moves.length)throw Error('No legal opening action.');const move=moves.reduce((best,next)=>moveScore(world,next)>moveScore(world,best)?next:best);return {move,nodes:0,rootMoves:moves.length,rootTruncated:false,completedDepth:0,samplesUsed:1,exact:false};}
    if(captureFamilyEnabled(view.rules)){const world=samplePublicPosition(view,options.random||Math.random);if(!world)throw Error('No plausible capture-family world.');const moves=familyOutcomes(world),ranked=moves.map(option=>({move:option.action,score:familyOutcomeScore(world,option)})).sort((a,b)=>b.score-a.score);if(!ranked.length)throw Error('No legal family action.');return {move:ranked[0].move,nodes:moves.length,rootMoves:moves.length,rootTruncated:false,completedDepth:1,samplesUsed:1,exact:false};}
    const expert=view.rules.difficulty==='expert',root=view.turn;
    const random=options.random||Math.random,now=options.now||Date.now;
    const timeMs=options.timeMs??(expert?1500:650),maxNodes=options.maxNodes??(expert?18000:4800);
    const maxRoots=options.maxRoots??(expert?1800:900);
    const began=now(),deadline=began+timeMs;
    let nodes=0,rootTruncated=false,completedDepth=1,samplesUsed=0;
    const stopped=()=>nodes>=maxNodes||now()>=deadline;
    const hiddenPileOrder=view.rules.africanRules==='swazi'&&view.players.some((p,i)=>!sameSide(view.rules,i,root)&&p.captured.length>2);
    const sampleCount=view.players.length===2&&view.stockCount===0&&!hiddenPileOrder?1:expert?5:3;
    const worlds=[];
    for(let i=0;i<sampleCount;i++){
      const world=samplePublicPosition(view,random);
      if(world)worlds.push(world);
    }
    if(!worlds.length)throw new Error('No plausible hidden hand satisfies the public position.');
    const baseline=worlds[0];
    const fallback=quickLegalMove(baseline);
    if(fallback.kind==='claim'||['handDeclare','openingChoice','orangeClaim','spreadHand'].includes(fallback.kind))return {move:fallback,nodes:0,rootMoves:1,rootTruncated:false,completedDepth:0,samplesUsed:1,exact:true};
    const advance=(state,move)=>{
      if(stopped())return null;
      nodes++;
      const child=simulationCopy(state);
      return applyAction(child,move).ok?child:null;
    };
    const rootKey=m=>JSON.stringify([m.kind,m.cardIds||[m.cardId],[...(m.targetIds||[])].sort(),m.value,m.mode,m.pilePlayers,m.buildOwner,m.wildValue,m.destination,m.bank]);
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
    const exhaustive=perfect&&!hiddenPileOrder&&!hasBuildingTurns(view.rules)&&!rootTruncated&&handLeft<=8&&roots.length<=100;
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
    if(captureFamilyEnabled(state.rules))return move.label||familyActions(state).find(a=>familyMoveKey(a)===familyMoveKey(move))?.label||'Play the selected legal family action.';
    if(['endTurn','pluck','tableBuild','pileBuild','pileCapture'].includes(move.kind))return move.label||({endTurn:'Finish this turn.',pluck:'Pluck a non-scoring loose card.',tableBuild:'Combine table cards into a backed build.',pileBuild:'Use exposed opposing cards to augment a build.',pileCapture:'Capture exposed opposing cards with your hand card.'})[move.kind];
    if(move.kind==='bid')return `Bid ${move.value}, then build that value or play a matching card after the floor is revealed.`;
    if(move.kind==='claim')return 'Claim the game using the points already captured.';
    if (move.kind === 'trail') return `Trail ${cardName(state.players[state.turn].hand.find(c => c.id === move.cardId))} onto the table.`;
    if(move.kind==='capture'&&move.cardIds?.length>1)return `Capture with ${move.cardIds.map(id=>cardName(state.players[state.turn].hand.find(c=>c.id===id))).join(' + ')}.`;
    if (move.kind === 'capture') return `Capture ${move.targetIds.length} table group${move.targetIds.length === 1 ? '' : 's'} with ${cardName(state.players[state.turn].hand.find(c => c.id === move.cardId))}.`;
    return `${move.label || 'Build'} by combining your card with the selected table cards.`;
  }
  function checkInvariants(state){
    const expected=new Set(makeDeck(state.rules).map(c=>c.id));
    const cards=[...state.stock,...state.players.flatMap(p=>[...p.hand,...p.captured]),...state.table.flatMap(cardsInElement),
      ...(state.hiddenTable||[]).flatMap(cardsInElement),...(state.unclaimed||[]),...(state.setAside||[]),...(state.stockCard?[state.stockCard]:[]),...(state.family?.response?.cards||[]),...(state.family?.banks||[]).flat(),...(state.family?.floorBank||[])];
    if(cards.length!==expected.size||new Set(cards.map(c=>c.id)).size!==expected.size||cards.some(c=>!expected.has(c.id)))return 'Card conservation failed.';
    if(state.table.some(b=>b.type==='build'&&(!Number.isInteger(b.value)||b.value<1||b.signedValue!=null&&(b.signedValue>=0||Math.abs(b.signedValue)!==b.value))))return 'Invalid signed build magnitude.';
    if(state.rules.seepRules){
      const houses=state.table.filter(e=>e.type==='build');
      if(new Set(houses.map(b=>b.value)).size!==houses.length)return 'Duplicate Seep house values.';
      if(houses.some(b=>b.value<9||b.value>13||!buildOwners(b).length||buildOwners(b).some(owner=>owner>=state.players.length)))return 'Invalid Seep house.';
      if(houses.some(b=>b.groups.some(group=>group.reduce((sum,c)=>sum+c.rank,0)!==b.value)))return 'Invalid Seep house group.';
      if(state.rules.seepHouseLimit&&houses.length>state.rules.seepHouseLimit)return 'Too many Seep houses.';
      if(!state.openingFlow&&state.opening?.stage==='bid'&&(state.table.length||(state.hiddenTable||[]).length!==4))return 'Invalid hidden Seep opening.';
    }
    if(state.phase==='playing'){
      if(!state.players[state.turn]?.hand.length&&!(hasBuildingTurns(state.rules)&&buildingTurn(state).played)&&!state.orangeWindow&&!state.stockCard&&state.family?.stage!=='response'&&state.family?.stage!=='laughForeplay'&&state.rules.familyCalls!=='money')return 'Active player has no cards.';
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
        const size=makeDeck(state.rules).length,max=state.rules.familyCalls==='money'?20000:hasBuildingTurns(state.rules)?size*size*2:captureFamilyEnabled(state.rules)?size*5:size*3+state.players.length*4;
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
  return { CAPTURE_RULE_OPTIONS, familyActions, familyStatus, captureFamilyEnabled, SUITS, BUILDING_RULE_OPTIONS, exposedPileTops, tableCardValues, buildingFamilyActions, buildingFamilyStatus, DEFAULT_RULES, PRESETS, PRESET_CATALOG, DIFFICULTY_INFO, scoreCategories, scoreHelp, allCards, deckComposition, cardKey, initialCardValues, standardCardValues, initialCardPoints, cardPoints, captureBonusPoints, scoreSequences, availableValues, buildTargets, ruleActivity, activeRules, teamModesFor, seatAssignments, sideFor, scoringSides, sameSide, rulesFor, normalizeRules, validateRules, checkInvariants, simulateRules, cardValues, makeDeck, makeState, newMatch,
    buildOwners,seepCardPoints,legalSeepBids,legalOpeningBids,seatAfter,
    dealCardLabel,dealMinimum,validateDealRules,dealTest,getOpeningSequence,openingSequencePreview,getReplenishment,normalizeOpeningStep,normalizeOpeningSequence,normalizeReplenishment,
    PROFILE_RULE_OPTIONS,PROFILE_SOURCES,profileActions,profileStatus,handDeclarationOptions,lockedClaimPoints,
    cardName, cardValue, cardsInElement, findPartition, validateAction, claimStatus,
    legalBuildOptions, contextualBuildOptions, legalActions, applyAction, scoreHand, finishHand, nextHand,
    captureChoices, buildChoices, allComputerMoves, chooseComputerMove, cpuPlaytestAllowed, choosePlaytestMove, quickPlaytestMove, hintSelections,
    explainMove, moveScore, buildActionLabel, publicPosition, samplePublicPosition, quickLegalMove, analyzeComputerMove, strategicValue };
});
