const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const E=require('../src/engine.js');
const seed=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/2**32;};
const copy=value=>JSON.parse(JSON.stringify(value));
const ids=rules=>E.makeDeck(rules).map(card=>card.id);
const projection=card=>({id:card.id,suit:card.suit,rank:card.rank,
  ...(card.baseId?{baseId:card.baseId,copy:card.copy}:{}),
  ...(card.jokerKind?{jokerKind:card.jokerKind,jokerCaptureValue:card.jokerCaptureValue,jokerPoints:card.jokerPoints}:{})});

test('The catalog has 58 identities and six separately named joker identities',()=>{
  const cards=E.allCards(),jokers=cards.filter(card=>card.suit==='X');
  assert.equal(cards.length,58);assert.equal(new Set(cards.map(card=>card.id)).size,58);
  assert.deepEqual(jokers.map(card=>[card.id,E.cardName(card),card.jokerSuit,card.jokerColor]),[
    ['X1','Black Joker',null,'black'],['X2','Red Joker',null,'red'],
    ['X3','Spade Joker','S','black'],['X4','Heart Joker','H','red'],
    ['X5','Club Joker','C','black'],['X6','Diamond Joker','D','red']
  ]);
  assert.ok(jokers.every(card=>card.rank===14));
  assert.deepEqual(jokers.map(E.cardKey),['X1','X2','X3','X4','X5','X6']);
  assert.equal(Object.keys(E.initialCardValues(E.rulesFor())).length,58);
  assert.equal(Object.keys(E.initialCardPoints(E.rulesFor())).length,58);
  assert.equal(E.cardName({id:'X6@2',baseId:'X6',suit:'X',rank:14}),'Diamond Joker');
});

test('Standard and legacy packs retain exactly their chosen physical identities',()=>{
  for(const mode of ['40','52','54']){
    const rules=E.rulesFor('classic',{deckMode:mode});
    assert.equal(E.makeDeck(rules).length,Number(mode));
    assert.equal(Object.keys(E.deckComposition(rules)).length,58);
    assert.ok(['X3','X4','X5','X6'].every(id=>E.deckComposition(rules)[id]===0));
  }
  assert.deepEqual(E.makeDeck(E.rulesFor('classic',{deckMode:'54'})).filter(card=>card.suit==='X').map(card=>card.id),['X1','X2']);
  const oldOne=E.normalizeRules({deckSize:52,jokerCount:1});
  assert.equal(oldOne.deckSize,53);assert.equal(oldOne.jokerCount,1);
  assert.deepEqual(E.makeDeck(oldOne).filter(card=>card.suit==='X').map(card=>card.id),['X1']);
  const oldItalian=E.normalizeRules({deckSize:40,jokerCount:1});
  assert.equal(oldItalian.deckSize,41);
  assert.ok(E.makeDeck(oldItalian).every(card=>card.id==='X1'||card.suit!=='X'&&(card.rank<8||card.rank>10)));
  const double=E.rulesFor('classic',{deckMode:'54',packCount:2}),single=ids(E.rulesFor('classic',{deckMode:'54'}));
  assert.deepEqual(ids(double),single.concat(single.map(id=>id+'@2')));
});

test('Authoritative counts support independent quantities and ignore stale legacy pack selectors',()=>{
  const input={deckMode:'custom',deckCards:null,packCount:2,deckCounts:{S1:2,H1:1,D1:0,C1:2,X6:1},initialTableSize:0,handSize:1};
  const before=copy(input),rules=E.normalizeRules(input),counts=E.deckComposition(rules);
  assert.deepEqual(input,before);assert.notEqual(rules.deckCounts,input.deckCounts);
  assert.deepEqual(ids(rules),['S1','H1','C1','X6','S1@2','C1@2']);
  assert.equal(rules.deckSize,6);assert.equal(rules.jokerCount,1);
  assert.equal(counts.D1,0);assert.equal(counts.X1,0);assert.equal(counts.X6,1);
  assert.equal(E.validateRules(rules).playable,true);
  assert.deepEqual(ids({...rules,deckMode:'54',deckCards:['D13'],packCount:1,jokerSet:'zwicker'}),ids(rules));
  counts.S1=0;assert.equal(E.deckComposition(rules).S1,2,'Returned compositions are detached');
  assert.deepEqual(E.normalizeRules(rules),rules,'Repeated normalization is stable');
});

test('Every identity supports two physical copies, including twelve physical jokers',()=>{
  const deckCounts=Object.fromEntries(E.allCards().map(card=>[card.id,2]));
  const rules=E.rulesFor('classic',{deckCounts}),deck=E.makeDeck(rules);
  assert.equal(deck.length,116);assert.equal(new Set(deck.map(card=>card.id)).size,116);
  assert.equal(rules.deckSize,116);assert.equal(rules.jokerCount,12);
  assert.equal(E.validateRules(rules).playable,true);
  for(const card of deck.filter(card=>card.copy===2)){
    assert.equal(card.id,card.baseId+'@2');assert.equal(E.cardKey(card),card.baseId);
  }
});

test('Malformed count maps report a deck-count conflict without throwing or silently accepting invalid quantities',()=>{
  for(const deckCounts of [[],false,'all',3,{S1:-1},{S1:3},{S1:1.5},{S1:'2'},{S1:Infinity},{Bogus:1},{'S1@2':1}]){
    let validation;
    assert.doesNotThrow(()=>{validation=E.validateRules({deckCounts});});
    assert.equal(validation.playable,false,JSON.stringify(deckCounts));
    assert.ok(validation.issues.some(issue=>issue.keys.includes('deckCounts')&&issue.message.includes('quantities')),JSON.stringify(deckCounts));
  }
  assert.equal(E.validateRules({deckCounts:{}}).playable,false,'An empty pack cannot start');
  assert.equal(E.makeDeck({deckCounts:{}}).length,0);
  assert.deepEqual(ids({deckCounts:null}),ids(E.DEFAULT_RULES));
});

test('Legacy shared Joker values and points remain fallback behind explicit per-identity overrides',()=>{
  const deckCounts=Object.fromEntries(E.allCards().map(card=>[card.id,card.suit==='X'?2:1]));
  const rules=E.rulesFor('classic',{deckCounts,customizeCardValues:true,cardValueOverrides:{Joker:[20,30],X2:[7],X6:[]},
    customizeCardPoints:true,cardPointOverrides:{Joker:2,X2:-3,X6:0}});
  assert.equal(E.validateRules(rules).playable,true);
  for(const card of E.makeDeck(rules).filter(card=>card.suit==='X')){
    const key=E.cardKey(card);
    assert.deepEqual(E.cardValues(card,rules),key==='X2'?[7]:key==='X6'?[]:[20,30]);
    assert.equal(E.cardPoints(card,rules),key==='X2'?-3:key==='X6'?0:2);
  }
  const oldCard={id:'X1',suit:'X',rank:14};
  assert.equal(E.cardName(oldCard),'Black Joker');assert.deepEqual(E.cardValues(oldCard,rules),[20,30]);
  assert.equal(E.cardPoints(oldCard,rules),2);
  const family=E.newMatch(E.rulesFor('shllaat',{customizeCardPoints:true,cardPointOverrides:{Joker:2,X2:9}}),seed(7));
  family.players[0].captured=E.makeDeck(family.rules).filter(card=>card.suit==='X');
  family.players[1].captured=[];
  assert.equal(E.scoreHand(family)[0].cardPoints,11,'Capture-family scoring retains shared Joker overrides too');
});

test('Zwicker keeps its three legacy roles, values and points when the composition becomes explicit',()=>{
  const old=E.rulesFor('zwicker'),rules=E.normalizeRules({...old,deckCounts:E.deckComposition(old)});
  const jokers=E.makeDeck(rules).filter(card=>card.suit==='X');
  assert.equal(E.validateRules(rules).playable,true);assert.equal(E.makeDeck(rules).length,55);
  assert.deepEqual(jokers.map(card=>[card.id,card.jokerKind,E.cardValues(card,rules),E.cardPoints(card,rules)]),[
    ['X1','small',[15],5],['X2','middle',[20],6],['X3','large',[25],7]
  ]);
  assert.deepEqual(jokers.map(E.cardName),['Black Joker (15)','Red Joker (20)','Spade Joker (25)']);
  assert.deepEqual(['X4','X5','X6'].map(id=>E.deckComposition(rules)[id]),[0,0,0]);
  const ordinary=E.rulesFor('classic',{deckMode:'54',scoreProfile:'zwicker'});
  assert.ok(E.makeDeck(ordinary).filter(card=>card.suit==='X').every(card=>E.cardPoints(card,ordinary)===0),
    'Changing printed identity does not assign legacy Zwicker point roles to ordinary jokers');
});

function position(rules,hands,table){
  const state=E.newMatch(rules,seed(8)),deck=E.makeDeck(rules),card=id=>deck.find(card=>card.id===id);
  state.players.forEach((player,i)=>{player.hand=hands[i].map(card);player.captured=[];player.sweeps=0;});
  state.table=table.map((id,i)=>({id:'t'+i,type:'loose',card:card(id)}));
  const used=new Set([...hands.flat(),...table]);state.stock=deck.filter(card=>!used.has(card.id));
  state.turn=0;state.lastCapture=null;state.moveNumber=3;state.previousPlay=null;
  assert.equal(E.checkInvariants(state),null);return state;
}

test('Red joker ink subtracts in signed builds while black ink adds, including old second-copy cards',()=>{
  const deckCounts=Object.fromEntries(E.allCards().map(card=>[card.id,card.suit==='X'?2:1]));
  const rules=E.rulesFor('classic',{deckCounts,jokerValue:7,colorArithmetic:true,subtractiveBuilds:true,negativeBuilds:true});
  for(const base of ['X1','X2','X3','X4','X5','X6'])for(const legacy of [false,true]){
    const id=base+(legacy?'@2':''),red=['X2','X4','X6'].includes(base),value=red?4:10;
    const state=position(rules,[[id,'C4','C10'],['H5']],['S3']);
    if(legacy){
      const joker=state.players[0].hand[0];delete joker.jokerColor;delete joker.jokerSuit;
      if(base==='X4')delete joker.baseId;
    }
    const action={kind:'build',cardId:id,targetIds:['t0'],value,mode:'single'};
    const checked=E.validateAction(state,action);
    assert.equal(checked.ok,true,id+': '+checked.reason);
    assert.equal(checked.build.signedValue??checked.build.value,red?-4:10,id);
    assert.equal(E.validateAction(state,{...action,value:red?10:4}).ok,false,id+' cannot use the opposite ink arithmetic');
    assert.ok(E.legalBuildOptions(state,id,['t0']).some(move=>move.value===value),id+' appears in legal build choices');
    assert.equal(E.applyAction(state,action).ok,true);state.turn=0;
    const capture={kind:'capture',cardId:red?'C4':'C10',targetIds:[state.table[0].id]};
    assert.equal(E.applyAction(state,capture).ok,true,'The signed build is captured at its absolute value');
    assert.equal(E.checkInvariants(state),null);
  }
});

test('Joker ink consistently controls ordinary and capture-family red/black points without adding a suit',()=>{
  for(const [profile,redPoints,blackPoints] of [['bellaDonna',2,0],['bellaDonnaThief',2,0],['chineseTen',10,0],['mainMerah',10,0],['redFrog',0,10]]){
    const rules=E.rulesFor('classic',{scoreProfile:profile});
    for(const card of E.allCards().filter(card=>card.suit==='X')){
      const red=['X2','X4','X6'].includes(card.id),expected=red?redPoints:blackPoints;
      assert.equal(E.cardPoints(card,rules),expected,profile+' '+card.id);
      const oldCopy={id:card.id+'@2',suit:'X',rank:14};
      assert.equal(E.cardPoints(oldCopy,rules),expected,profile+' old '+oldCopy.id);
    }
  }
  const rules=E.rulesFor('classic',{scoreProfile:'bellaDonna'});
  assert.equal(E.cardPoints({id:'X1',suit:'X',rank:14,jokerColor:'red'},rules),2,'Explicit joker ink is authoritative');
  assert.equal(E.cardPoints({id:'X2',suit:'X',rank:14,jokerColor:'black'},rules),0);
  const spade=E.allCards().find(card=>card.id==='X3'),heart=E.allCards().find(card=>card.id==='X4');
  assert.equal(E.cardPoints(spade,E.rulesFor('spade')),0,'A spade-marked joker remains outside the spade suit');
  assert.equal(E.captureBonusPoints({rules:{sameSuitBonus:3},previousPlay:null},heart,[{type:'loose',card:{id:'H7',suit:'H',rank:7}}]).sameSuit,0,
    'A heart-marked joker does not become a heart for same-suit bonuses');
});

test('Bella Donna capture and sweep awards count red joker ink as two and black ink as one',()=>{
  const rules=E.rulesFor('classic',{deckMode:'54',builds:false,jokerValue:7,scoreProfile:'bellaDonna',sweepValue:'bellaDonna'});
  const state=position(rules,[['X2','S5'],['C5']],['X1']);
  state.previousPlay={kind:'trail',playerIndex:1,rank:14,cardId:'X1'};
  assert.equal(E.applyAction(state,{kind:'capture',cardId:'X2',targetIds:['t0']}).ok,true);
  assert.equal(state.players[0].profileSweepPoints,3);
  assert.equal(state.players[0].profilePoints,3,'The same-rank previous-card capture uses the same ink weights');
  assert.equal(E.scoreHand(state)[0].cardPoints,2);
  assert.equal(E.checkInvariants(state),null);
});

test('Actual duplicate identities enable identical-card scoring independently of packCount',()=>{
  const base={builds:false,initialTableSize:0,handSize:2,identicalCaptureBonus:'exactFive',doubleIdenticalSweep:true,sweepPoints:1};
  const rules=E.rulesFor('classic',{...base,packCount:1,deckCounts:{S5:2,H3:1,C4:1,X1:1,X2:1}});
  assert.equal(E.validateRules(rules).playable,true);
  const same=position(rules,[['S5@2','H3'],['X2','C4']],['S5']);
  assert.equal(E.applyAction(same,{kind:'capture',cardId:'S5@2',targetIds:['t0']}).ok,true);
  assert.equal(same.players[0].captureBonuses.identical,5);assert.equal(same.players[0].sweeps,2);
  assert.equal(E.checkInvariants(same),null);
  const different=position(rules,[['X2','H3'],['S5@2','C4']],['X1']);
  assert.equal(E.applyAction(different,{kind:'capture',cardId:'X2',targetIds:['t0']}).ok,true);
  assert.equal(different.players[0].captureBonuses.identical,0);assert.equal(different.players[0].sweeps,1);
  const singleton=E.validateRules(E.rulesFor('classic',{...base,packCount:2,deckCounts:{S5:1,H3:1,C4:1,D6:1,X1:1,X2:1}}));
  assert.equal(singleton.playable,false);
  for(const key of ['identicalCaptureBonus','doubleIdenticalSweep'])
    assert.ok(singleton.issues.some(issue=>issue.keys.includes(key)&&issue.keys.includes('deckCounts')));
});

test('A mixed-multiplicity deck completes legal play and preserves saved/public physical cards',()=>{
  const deckCounts={S1:2,H1:1,D1:1,C1:1,S2:1,H2:1,D2:1,C2:1,X1:1,X2:2,X3:1,X4:1,X5:1,X6:1};
  const rules=E.rulesFor('classic',{deckCounts,builds:false,handSize:2,initialTableSize:4,matchDeals:1});
  const state=E.newMatch(rules,seed(19));
  assert.equal(E.checkInvariants(state),null);
  const restored=copy(state);restored.rules=E.normalizeRules(restored.rules);
  assert.equal(E.checkInvariants(restored),null);
  const sampled=E.samplePublicPosition(E.publicPosition(restored),seed(41));
  assert.ok(sampled);assert.equal(E.checkInvariants(sampled),null);
  for(let step=0;restored.phase==='playing'&&step<40;step++){
    const action=E.quickLegalMove(restored);assert.ok(action);
    const result=E.applyAction(restored,action);assert.equal(result.ok,true,result.reason);
    assert.equal(E.checkInvariants(restored),null);
  }
  assert.equal(restored.phase,'gameOver');
});

test('All 83 complete presets retain their v0.12.1 ordered decks, values, points and seeded openings',()=>{
  const presets=E.PRESET_CATALOG.filter(preset=>preset.status==='playable');
  assert.equal(presets.length,83);
  const snapshot=presets.map(preset=>{
    const rules=E.rulesFor(preset.id),state=E.newMatch(rules,seed(1729));
    const explicit=E.normalizeRules({...rules,deckCounts:E.deckComposition(rules)});
    assert.equal(E.validateRules(explicit).playable,true,preset.id);
    assert.deepEqual(E.makeDeck(explicit),E.makeDeck(rules),preset.id+' explicit composition');
    return {id:preset.id,deck:E.makeDeck(rules).map(card=>[projection(card),E.cardValues(card,rules),E.cardPoints(card,rules)]),
      hands:state.players.map(player=>player.hand.map(projection)),table:state.table,stock:state.stock.map(projection),
      aside:(state.setAside||[]).map(projection),hiddenTable:state.hiddenTable,unclaimed:state.unclaimed.map(projection),
      opening:state.opening,turn:state.turn,dealer:state.dealer};
  });
  // Captured from the released v0.12.1 engine before changing the catalog.
  // This fingerprint compares ordered identities, values, points and openings;
  // the new joker identity metadata and ink-based rules have separate tests above.
  const serialized=JSON.stringify(snapshot,(key,value)=>['jokerSuit','jokerColor'].includes(key)?undefined:value);
  assert.equal(crypto.createHash('sha256').update(serialized).digest('hex'),'3728979f79bbe1a09c41b939317f30c677d8a75e853d0d0e91589eecbe236063');
});
