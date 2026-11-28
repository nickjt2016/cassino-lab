const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');

function issueFor(rules,message){
  const result=E.validateRules(rules);
  const issue=result.issues.find(item=>item.message===message);
  assert.ok(issue,'Missing issue: '+message);
  return issue;
}
function hasKeys(issue,keys){
  for(const key of keys)assert.ok(issue.keys.includes(key),'Missing conflict field '+key+' for '+issue.message);
}

test('Every validation message has structured severity and existing rule fields, preserving each legacy list',()=>{
  const changes=[
    {playerCount:7,teamMode:'invalid',builds:'yes',sweepPoints:-1,winningScore:0},
    {sameSuitBonus:-1,largeCaptureBonus:1.5,previousCardBonus:-3,largeCaptureMinimum:54,sequenceMax:2,sweepScoreLimit:-1},
    {playerCount:3,teamMode:'pairs',initialTableSize:3},
    {deckMode:'custom',deckCards:['S1','S1','wrong']},
    {customizeCardValues:true,cardValueOverrides:{S1:[31]}},
    {customizeCardPoints:true,cardPointOverrides:{S1:101}},
    {deckMode:'custom',deckCards:['S1','H1'],handSize:2,initialTableSize:4},
    {handSize:8,initialTableSize:0,remainderMode:'strict'},
    {directCapture:false,additiveCapture:false,builds:false},
    {captureRule:'total',cardPowers:'basra',openingCapture:'total15',initialTableSize:0},
    {multiHandCapture:true,tableOnlyBuild:true},
    {mergeSameValue:true,absorbMatching:true,multipleBuilds:false},
    {buildRange:'custom',buildMin:10,buildMax:2},
    {deckMode:'custom',deckCards:['S1','H1','C1','D1'],handSize:1,initialTableSize:0,buildRange:'9-13'},
    {buildRange:'9-13'},
    {additiveBuilding:false,subtractiveBuilds:false,multipleBuilds:false,singleCardBuild:false},
    {builds:false,tableOnlyBuild:true,subtractiveBuilds:true,mergeSameValue:true,absorbMatching:true},
    {buildAnything:true,forcedCapture:'direct',directCapture:false},
    {royal:true,faceValues:'italian'},
    {deckMode:'custom',deckCards:['S11','H11','C11','D11'],initialTableRule:'no-three-faces'},
    {deckMode:'custom',deckCards:['S11','H11','C11','S12'],handSize:1,initialTableSize:0,directCapture:false,sequenceScoring:'low'},
    {builds:false,directCapture:false,additiveCapture:false,matchDeals:1},
    {scoreProfile:'seep'},
    {dealMode:'bid',handCardsPerTurn:'multiple',actionsPerTurn:'multiple',pileAccess:'both'}
  ];
  const inputs=E.PRESET_CATALOG.map(p=>E.rulesFor(p.id)).concat(changes.map(change=>E.rulesFor('classic',change)),[
    E.rulesFor('basra',{playerCount:3}),E.rulesFor('pasur',{playerCount:5}),E.rulesFor('escoba',{playerCount:5}),
    E.rulesFor('seep',{deckMode:'54',winningScore:21,sameSuitBonus:1})
  ]);
  const keys=new Set(Object.keys(E.DEFAULT_RULES));
  for(const rules of inputs){
    const result=E.validateRules(rules);
    for(const [severity,list] of [['error','errors'],['warning','warnings'],['unavailable','unavailable']]){
      assert.deepEqual(result.issues.filter(issue=>issue.severity===severity).map(issue=>issue.message),result[list]);
    }
    assert.equal(result.issues.length,result.errors.length+result.warnings.length+result.unavailable.length);
    for(const issue of result.issues){
      assert.ok(issue.keys.length,issue.message);
      assert.equal(issue.keys.length,new Set(issue.keys).size,issue.message);
      for(const key of issue.keys)assert.ok(keys.has(key),'Unknown rule field '+key);
    }
  }
});

test('Cross-category conflicts identify each contributing capture, build, deal and scoring control',()=>{
  const capture=issueFor(E.rulesFor('classic',{captureRule:'total'}),'Complementary captures and special card powers require building to be disabled.');
  assert.deepEqual(capture.keys,['builds','captureRule']);
  const powered=issueFor(E.rulesFor('classic',{cardPowers:'basra'}),'Complementary captures and special card powers require building to be disabled.');
  assert.deepEqual(powered.keys,['builds','cardPowers']);
  const opening=issueFor(E.rulesFor('classic',{openingCapture:'total15',initialTableSize:0}),'Opening total-15 captures require a four-card starting table.');
  assert.deepEqual(opening.keys,['openingCapture','initialTableSize']);
  const scoring=issueFor(E.rulesFor('basra',{playerCount:3}),'Basra scoring is verified for two players or four players in pairs.');
  hasKeys(scoring,['scoreProfile','playerCount','teamMode']);
  const turn=issueFor(E.rulesFor('classic',{multiHandCapture:true}),'Multi-card captures require spending more than one hand card per turn.');
  assert.deepEqual(turn.keys,['multiHandCapture','handCardsPerTurn']);
});

test('Deck and value conflicts include the composition and affected range or capture settings',()=>{
  const stock=issueFor(E.rulesFor('classic',{handSize:8,initialTableSize:0,remainderMode:'strict'}),'The stock cannot be exhausted in complete batches.');
  hasKeys(stock,['deckMode','playerCount','handSize','initialTableSize','dealMode','remainderMode']);
  const deck=issueFor(E.rulesFor('classic',{deckMode:'custom',deckCards:['S1','H1'],initialTableSize:4}),'The deck must leave at least one hand card per player after the starting table.');
  hasKeys(deck,['deckMode','deckCards','playerCount','initialTableSize']);
  const range=issueFor(E.rulesFor('classic',{buildRange:'custom',buildMin:10,buildMax:2}),'Custom build minimum and maximum must be available card values, with minimum no greater than maximum.');
  hasKeys(range,['builds','buildRange','buildMin','buildMax','deckMode','customizeCardValues']);
});

test('Scalar validation identifies only invalid fields, not unaffected neighboring controls',()=>{
  const score=issueFor(E.rulesFor('classic',{winningScore:0}),'Score settings must be nonnegative whole numbers, with a positive winning score.');
  assert.deepEqual(score.keys,['winningScore']);
  const bonus=issueFor(E.rulesFor('classic',{previousCardBonus:-1}),'Capture bonuses must be nonnegative whole numbers.');
  assert.deepEqual(bonus.keys,['previousCardBonus']);
  const merge=issueFor(E.rulesFor('classic',{mergeSameValue:true,multipleBuilds:false}),'Mandatory merging and absorption require multiple builds.');
  assert.deepEqual(merge.keys,['builds','multipleBuilds','mergeSameValue']);
});

test('Seep restoration points to its actual changed settings, including new optional extensions',()=>{
  const result=E.validateRules(E.rulesFor('seep',{winningScore:101,turnDirection:1,sameSuitBonus:2,captureExtent:'choice'}));
  const issue=result.issues.find(item=>item.message.startsWith('The selected Seep profile'));
  assert.ok(issue);
  assert.deepEqual(new Set(issue.keys),new Set(['seepRules','winningScore','turnDirection','sameSuitBonus','captureExtent']));
  const deck=issueFor(E.rulesFor('seep',{deckMode:'54'}),'This Seep version requires the ordinary 52-card pack without jokers.');
  hasKeys(deck,['seepRules','deckMode']);
});

test('Unresolved source rules and unspecified pile protocols identify their actual settings',()=>{
  const preview=E.validateRules(E.rulesFor('skwitz'));
  const issue=preview.issues.find(item=>item.message===preview.rules.presetBlocker);
  assert.equal(issue.severity,'unavailable');assert.deepEqual(issue.keys,['presetBlocker']);assert.equal(preview.playable,false);
  const piles=issueFor(E.rulesFor('classic',{pileAccess:'capture'}),'Exposed-top pile access requires a Swazi or South African pile rule.');
  assert.equal(piles.severity,'unavailable');hasKeys(piles,['pileAccess','africanRules']);
});

test('Valid playable presets gain no blocking conflicts, and resolving a conflict removes its metadata',()=>{
  assert.deepEqual(E.validateRules(E.rulesFor('classic')).issues,[]);
  for(const preset of E.PRESET_CATALOG.filter(p=>p.status==='playable')){
    const result=E.validateRules(E.rulesFor(preset.id));
    assert.equal(result.playable,true,preset.name);
    assert.ok(result.issues.every(issue=>issue.severity==='warning'),preset.name);
  }
  const invalid=E.rulesFor('classic',{captureRule:'total'});
  assert.ok(E.validateRules(invalid).issues.some(issue=>issue.keys.includes('captureRule')));
  const resolved=E.validateRules({...invalid,builds:false});
  assert.equal(resolved.playable,true);
  assert.ok(!resolved.issues.some(issue=>issue.severity==='error'&&issue.keys.includes('captureRule')));
});

test('Announced claims identify fixed-length and reversible capture ownership conflicts',()=>{
  const fixed=issueFor(E.rulesFor('twentyOne',{matchDeals:1}),'Announced target claims cannot be combined with a fixed number of deals.');
  hasKeys(fixed,['claimRule','matchDeals']);
  const circuit=issueFor(E.rulesFor('california',{claimRule:'cassino'}),'Announced target claims cannot be combined with a fixed number of deals.');
  hasKeys(circuit,['claimRule','dealsPerPlayer']);
  const transfers=issueFor(E.rulesFor('southAfrican',{claimRule:'cassino',matchDeals:0}),'Announced target claims require captured cards to remain with their capturing side; disable captured-pile access.');
  hasKeys(transfers,['claimRule','pileAccess']);
  assert.equal(E.validateRules(E.rulesFor('southAfrican',{claimRule:'cassino',matchDeals:0,pileAccess:'none'})).playable,true);
});
