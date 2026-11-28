const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');
const card=id=>E.allCards().find(c=>c.id===id);
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function position(profile,hand,table,overrides={}){
  const s=E.newMatch(E.rulesFor(profile,overrides),randomFor(71));
  s.turn=0;s.players[0].hand=hand.map(card);s.table=table.map((id,i)=>({id:'t'+i,type:'loose',card:card(id)}));
  s.players.forEach(p=>{p.captured=[];p.sweeps=0;});
  return s;
}
const capture=(id,...indices)=>({kind:'capture',cardId:id,targetIds:indices.map(i=>'t'+i)});
const trail=id=>({kind:'trail',cardId:id,targetIds:[]});
const key=m=>JSON.stringify([m.kind,m.cardId,[...(m.targetIds||[])].sort()]);
function moveCardToPile(s,playerIndex,id){
  s.stock=s.stock.filter(c=>c.id!==id);
  for(const p of s.players){p.hand=p.hand.filter(c=>c.id!==id);p.captured=p.captured.filter(c=>c.id!==id);}
  s.table=s.table.filter(e=>e.card?.id!==id);s.players[playerIndex].captured.push(card(id));
}

test('complementary rules validate settings and remain independent of equal-value switches',()=>{
  const rule=E.rulesFor('classic',{builds:false,captureRule:'total',captureTotal:15,directCapture:false,additiveCapture:false});
  assert.equal(E.validateRules(rule).playable,true);
  for(const delta of [{captureTotal:0},{captureTotal:31},{captureRule:'unknown'},{cardPowers:'joker'},{sweepCancelMode:'later'},{sweepScoreLimit:-1},{builds:true}])
    assert.equal(E.validateRules({...rule,...delta}).playable,false,JSON.stringify(delta));
  assert.equal(E.validateRules(E.rulesFor('basra',{playerCount:3})).playable,false);
  assert.equal(E.validateRules(E.rulesFor('pasur',{playerCount:4,teamMode:'freeForAll'})).playable,false);
  assert.equal(E.validateRules(E.rulesFor('pasur',{playerCount:3})).playable,true);
  const impossible=E.rulesFor('classic',{builds:false,deckMode:'custom',deckCards:['S2','H2','D2','C2'],initialTableSize:0,handSize:2,captureRule:'total',captureTotal:15});
  assert.equal(E.validateRules(impossible).playable,false);
});

test('one complementary total includes the played card and cannot combine several groups',()=>{
  const s=position('escoba',['S5','S2'],['H5','D5','C5','H3','C2']);
  assert.equal(E.validateAction(s,capture('S5',0)).ok,false);
  assert.equal(E.validateAction(s,capture('S5',0,1)).ok,true);
  assert.equal(E.validateAction(s,capture('S5',0,1,2,3,4)).ok,false);
  assert.equal(E.validateAction(s,trail('S5')).ok,false);
  // Capture compulsion applies to the chosen card, not the entire hand.
  const noOther=position('escoba',['S5','S2'],['H5','D5']);
  assert.equal(E.validateAction(noOther,trail('S2')).ok,true);
});

test('legacy saved rules keep ordinary matching captures without the new fields',()=>{
  const s=position('classic',['S7','S5'],['H7','D3','C4']);
  const expected=[...E.legalActions(s)],choices=E.captureChoices(s,card('S7'));
  for(const key of ['captureRule','captureTotal','cardPowers','openingCapture','ignoreLastBatchSweep','sweepScoreLimit','sweepCancelMode'])delete s.rules[key];
  const saved=JSON.parse(JSON.stringify(s));
  assert.deepEqual([...E.legalActions(saved)],expected);assert.deepEqual(E.captureChoices(saved,card('S7')),choices);
});

test('matching-or-total captures accept both methods and alternate custom values',()=>{
  const s=position('classic',['S4'],['H1','D3','C4','H7'],{builds:false,captureRule:'matchOrTotal',captureGroups:'one'});
  for(const ids of [[0,1],[2],[2,3]])assert.equal(E.validateAction(s,capture('S4',...ids)).ok,true);
  const r=E.rulesFor('classic',{builds:false,captureRule:'total',customizeCardValues:true,cardValueOverrides:{S1:[1,14],H1:[1],D1:[1]}});
  const dual=position('classic',['S1'],['H1','D1'],r);
  assert.equal(E.validateAction(dual,capture('S1',0)).ok,true);
  assert.equal(E.validateAction(dual,capture('S1',0,1)).ok,false);
});

test('manual validation, exhaustive actions, hints and CPU captures agree on small positions',()=>{
  for(const [profile,hand,table,overrides] of [
    ['escoba',['S4','S5','S7'],['H1','D3','C4','H7','D6','C2'],{}],
    ['classic',['S4','S5'],['H1','D3','C4','H7','D6'],{builds:false,captureRule:'matchOrTotal',captureGroups:'one'}],
    ['basra',['S11','D7','S13'],['H13','D13','H1','D3','C4'],{}],
    ['pasur',['S11','S6','S12'],['H12','D13','H2','D3','C11'],{}],
    ['assoPigliatutto',['S1','S5'],['H1','D3','C2'],{}]
  ]){
    const s=position(profile,hand,table,overrides),expected=new Set();
    for(const id of hand){
      for(let mask=1;mask<2**table.length;mask++){
        const move=capture(id,...table.map((_,i)=>i).filter(i=>mask&(1<<i)));
        if(E.validateAction(s,move).ok)expected.add(key(move));
      }
      if(E.validateAction(s,trail(id)).ok)expected.add(key(trail(id)));
    }
    assert.deepEqual(new Set([...E.legalActions(s)].map(key)),expected,profile+' actions');
    assert.deepEqual(new Set([...E.hintSelections(s)].map(key)),expected,profile+' hints');
    assert.deepEqual(new Set(E.allComputerMoves(s).map(key)),expected,profile+' CPU');
  }
});

test('complementary generation finds large legal sums without enumerating all table subsets',()=>{
  const values=Object.fromEntries(E.allCards().map(c=>[E.cardKey(c),[1]]));
  const s=position('classic',['S1'],E.allCards().filter(c=>c.id!=='S1').map(c=>c.id),{builds:false,deckMode:'54',captureRule:'total',captureTotal:30,customizeCardValues:true,cardValueOverrides:values});
  const first=E.legalActions(s).next().value;
  assert.equal(first.kind,'capture');assert.equal(first.targetIds.length,29);
  assert.equal(E.validateAction(s,first).ok,true);
  assert.equal(E.captureChoices(s,card('S1'),4).length,4);
});

test('Basra powers require full captures and distinguish a clear from a scoring basra',()=>{
  for(const [played,table,expected] of [
    ['S11',['H12','D2','C3'],0],['D7',['H4','C6'],1],['D7',['H5','C6'],0],['D7',['H12'],0]
  ]){
    const s=position('basra',[played,'S1'],table);
    if(table.length>1)assert.equal(E.validateAction(s,capture(played,0)).ok,false);
    assert.equal(E.validateAction(s,trail(played)).ok,false);
    assert.equal(E.applyAction(s,capture(played,...table.map((_,i)=>i))).ok,true);
    assert.equal(s.players[0].sweeps,expected);assert.equal(s.table.length,0);
  }
  const kings=position('basra',['S13','S1'],['H13','D13','C3']);
  assert.equal(E.validateAction(kings,capture('S13',0)).ok,false);
  assert.equal(E.validateAction(kings,capture('S13',0,1)).ok,true);
  const groups=position('basra',['S10'],['H10','D4','C6']);
  assert.equal(E.validateAction(groups,capture('S10',0)).ok,false);
  assert.equal(E.validateAction(groups,capture('S10',0,1,2)).ok,true);
  for(const id of ['S11','D7'])assert.equal(E.validateAction(position('basra',[id],[]),trail(id)).ok,true);
});

test('Pasur numerals complement eleven, courts pair once, and jacks leave courts',()=>{
  const s=position('pasur',['S11','S6','S12'],['H12','D12','D13','H2','C3','C11']);
  assert.equal(E.validateAction(s,capture('S6',3,4)).ok,true);
  assert.equal(E.validateAction(s,capture('S12',0)).ok,true);
  assert.equal(E.validateAction(s,capture('S12',0,1)).ok,false);
  assert.equal(E.validateAction(s,capture('S11',3,4)).ok,false);
  assert.equal(E.applyAction(s,capture('S11',3,4,5)).ok,true);
  assert.deepEqual(s.table.map(e=>e.card.rank),[12,12,13]);assert.equal(s.players[0].sweeps,0);
  assert.equal(E.validateAction(position('pasur',['S11'],['H12','D13']),trail('S11')).ok,true);
});

test('Pasur sur eligibility excludes the entire final batch and previously scored fifty points',()=>{
  for(const [stock,score,expected] of [[1,49,1],[0,49,0],[1,50,0]]){
    const s=position('pasur',['S6','S1'],['H2','C3']);s.stock=stock?[card('D9')]:[];s.players[0].score=score;
    assert.equal(E.applyAction(s,capture('S6',0,1)).ok,true);assert.equal(s.players[0].sweeps,expected);
  }
  const s=position('pasur',['S6','S1'],['H2','C3']);s.players[0].score=50;s.players[1].sweeps=1;
  E.applyAction(s,capture('S6',0,1));assert.equal(s.players[1].sweeps,1);
});

test('Pasur three-sided sur cancellation follows chronological order',()=>{
  for(const [order,winner] of [[[0,1,1,0,2],2],[[0,2,1,0,1],1]]){
    const s=position('pasur',['S12','S1'],['H12'],{playerCount:3});
    for(const who of order){
      s.turn=who;s.players[who].hand=[card('S12'),card('S1')];s.stock=[card('D9')];s.table=[{id:'t0',type:'loose',card:card('H12')}];
      assert.equal(E.applyAction(s,capture('S12',0)).ok,true);
    }
    assert.deepEqual(s.players.map(p=>p.sweeps),[0,1,2].map(i=>i===winner?1:0));
  }
});

test('ace powers respect existing aces, an empty table and the selected sweep variant',()=>{
  for(const [profile,expected] of [['assoPigliatutto',1],['scopaDassi',0]]){
    const s=position(profile,['S1','S2'],['H3','D4']);
    assert.equal(E.validateAction(s,capture('S1',0)).ok,false);
    assert.equal(E.applyAction(s,capture('S1',0,1)).ok,true);assert.equal(s.players[0].sweeps,expected);
    const ace=position(profile,['S1','S2'],['H1','D4']);
    assert.equal(E.validateAction(ace,capture('S1',0)).ok,true);
    assert.equal(E.validateAction(ace,capture('S1',0,1)).ok,false);
    assert.equal(E.validateAction(position(profile,['S1'],[]),trail('S1')).ok,true);
  }
});

test('special opening layouts, redeals and Escoba fifteen/thirty awards conserve every card',()=>{
  let redealt=false;const openingSweeps=new Set();
  for(let seed=1;seed<=120;seed++){
    for(const profile of ['basra','pasur']){
      const rng=randomFor(seed);let calls=0;const s=E.newMatch(E.rulesFor(profile),()=>{calls++;return rng();});
      assert.equal(E.checkInvariants(s),null);assert.equal(s.table.length,4);
      assert.ok(s.table.every(e=>e.card.rank!==11&&(profile!=='basra'||e.card.id!=='D7')));
      if(profile==='pasur'){
        for(const rank of [12,13])assert.ok(s.table.filter(e=>e.card.rank===rank).length<=2);
        if(calls>51)redealt=true;
      }
    }
    const s=E.newMatch(E.rulesFor('escoba'),randomFor(seed));assert.equal(E.checkInvariants(s),null);
    const dealer=s.players[s.dealer];
    if(dealer.sweeps){
      openingSweeps.add(dealer.sweeps);assert.equal(dealer.captured.length,4);assert.equal(s.table.length,0);
      assert.equal(dealer.captured.reduce((n,c)=>n+E.cardValue(c,s.rules),0),15*dealer.sweeps);
      assert.equal(s.lastCapture,s.dealer);assert.equal(s.moveNumber,0);
    }
  }
  assert.equal(redealt,true);assert.deepEqual(openingSweeps,new Set([1,2]));
});

test('Escoba Setenta compares the best four suits lexicographically and requires all suits',()=>{
  const s=position('escoba',['S3'],[]);
  s.players[0].captured=['S7','H7','D6','C2'].map(card);
  s.players[1].captured=['C7','D7','S1','H1'].map(card);
  assert.deepEqual(E.scoreHand(s).map(p=>p.prime),[1,0]);
  s.players[0].captured=['S7','H7','D7'].map(card);s.players[1].captured=['S2','H2','D2','C2'].map(card);
  assert.deepEqual(E.scoreHand(s).map(p=>p.prime),[0,1]);
});

test('Basra per-card scoring and tied majority carry survive the next hand and public copies',()=>{
  const s=E.newMatch(E.rulesFor('basra'),randomFor(1)),deck=E.makeDeck(s.rules);
  s.players[0].captured=deck;s.players[1].captured=[];s.players[0].sweeps=2;
  assert.equal(E.scoreHand(s)[0].total,63);
  s.players.forEach(p=>{p.hand=[];p.sweeps=0;});s.stock=[];s.table=[];
  s.players[0].captured=deck.slice(0,26);s.players[1].captured=deck.slice(26);
  E.finishHand(s);assert.equal(s.scoreCarry.cards,30);assert.deepEqual(s.result.points.map(p=>p.cards),[0,0]);
  const next=E.nextHand(s,randomFor(3));assert.equal(next.scoreCarry.cards,30);
  const sampled=E.samplePublicPosition(E.publicPosition(next),randomFor(8));assert.equal(sampled.scoreCarry.cards,30);assert.equal(E.checkInvariants(sampled),null);
  next.players[0].captured=deck.slice(0,26);next.players[1].captured=deck.slice(26);
  next.players.forEach(p=>p.hand=[]);next.stock=[];next.table=[];
  E.finishHand(next);assert.equal(next.scoreCarry.cards,60);
  const third=E.nextHand(next,randomFor(4));third.players[0].captured=deck;third.players[1].captured=[];
  third.players.forEach(p=>p.hand=[]);third.stock=[];third.table=[];
  E.finishHand(third);assert.equal(third.result.points[0].cards,90);assert.equal(third.scoreCarry.cards,0);
});

test('Pasur clubs award the untied third side, while incomplete holdings cannot support a claim',()=>{
  const s=position('pasur',['S3'],[],{playerCount:3});
  const clubs=E.makeDeck(s.rules).filter(c=>c.suit==='C');
  s.players[0].captured=clubs.slice(0,5);s.players[1].captured=clubs.slice(5,10);s.players[2].captured=clubs.slice(10);
  assert.deepEqual(E.scoreHand(s).map(p=>p.spades),[0,0,7]);
  const uncertain=E.newMatch(E.rulesFor('pasur',{playerCount:3}),randomFor(1));uncertain.players[0].score=55;
  for(const id of ['C3','C4','C5','C6','C7'])moveCardToPile(uncertain,0,id);
  assert.equal(E.claimStatus(uncertain,0).ok,false);
  for(const id of ['C8','C9'])moveCardToPile(uncertain,0,id);
  assert.equal(E.claimStatus(uncertain,0).ok,true);
});

test('Pasur can be claimed during another seat’s turn without moving or losing cards',()=>{
  const s=E.newMatch(E.rulesFor('pasur'),randomFor(2));s.players[0].score=60;s.players[1].score=40;s.turn=1;
  moveCardToPile(s,0,'C2');const before=JSON.stringify([s.stock,s.table,s.players.map(p=>[p.hand,p.captured])]);
  const saved=JSON.parse(JSON.stringify(s));assert.equal(E.claimStatus(saved,0).ok,true);
  assert.equal(E.validateAction(s,{kind:'claim',playerIndex:0}).ok,true);
  assert.deepEqual(E.applyAction(s,{kind:'claim',playerIndex:0}),{ok:true,description:'You claimed the game with 62 points.',claimed:true});
  assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,0);assert.equal(s.result.claimed,true);assert.equal(s.lastActor,0);
  assert.equal(JSON.stringify([s.stock,s.table,s.players.map(p=>[p.hand,p.captured])]),before);assert.equal(E.checkInvariants(s),null);
  const tied=E.newMatch(E.rulesFor('pasur'),randomFor(2));tied.players.forEach(p=>p.score=62);moveCardToPile(tied,0,'C2');
  assert.equal(E.claimStatus(tied,0).ok,false);
});

test('Pasur AI takes a certain claim and public analysis does not mutate the live game',()=>{
  const s=E.newMatch(E.rulesFor('pasur'),randomFor(3));s.players[0].score=60;moveCardToPile(s,0,'C2');s.turn=0;
  const before=JSON.stringify(s);
  for(const fn of [E.chooseComputerMove,E.quickLegalMove,E.quickPlaytestMove])assert.equal(fn(s).kind,'claim');
  assert.equal([...E.legalActions(s)][0].kind,'claim');assert.ok([...E.hintSelections(s)].every(m=>m.kind!=='claim'));
  const result=E.analyzeComputerMove(E.publicPosition(s),{random:randomFor(1),maxNodes:100,timeMs:1000});
  assert.equal(result.move.kind,'claim');assert.equal(JSON.stringify(s),before);
});

for(const [profile,overrides] of [
  ['escoba',{}],['escoba',{playerCount:3}],['escoba',{playerCount:4,teamMode:'pairs'}],['escoba',{playerCount:4}],
  ['basra',{}],['basra',{playerCount:4,teamMode:'pairs'}],
  ['pasur',{}],['pasur',{playerCount:3}],['pasur',{playerCount:4,teamMode:'pairs'}],
  ['assoPigliatutto',{}],['scopaDassi',{}],['scopaQuindici',{}]
])test(profile+' '+JSON.stringify(overrides)+' completes full deals and round-trips saved/public state',()=>{
  const rules=E.rulesFor(profile,overrides),result=E.simulateRules(rules,3,31);
  assert.equal(result.completed,3,JSON.stringify(result.failures.map(f=>({seed:f.seed,reason:f.reason}))));
  const rng=randomFor(61),s=E.newMatch(rules,rng);
  for(let step=0;step<10&&s.phase==='playing';step++)assert.equal(E.applyAction(s,E.chooseComputerMove(s,rng)).ok,true);
  const copy=JSON.parse(JSON.stringify(s));assert.deepEqual([...E.legalActions(copy)],[...E.legalActions(s)]);
  assert.equal(E.checkInvariants(copy),null);
  const sample=E.samplePublicPosition(E.publicPosition(s),rng);assert.ok(sample);assert.equal(E.checkInvariants(sample),null);
});

test('new fishing families complete target-score matches, including mid-hand Pasur claims',()=>{
  let claims=0;
  for(const [profile,overrides] of [['escoba',{}],['basra',{}],['pasur',{}],['pasur',{playerCount:3}],['pasur',{playerCount:4,teamMode:'pairs'}]]){
    const rng=randomFor(731),rules=E.rulesFor(profile,overrides);let s=E.newMatch(rules,rng),steps=0;
    while(s.phase!=='gameOver'&&steps++<2000){
      if(s.phase==='roundOver'){s=E.nextHand(s,rng);continue;}
      const move=E.chooseComputerMove(s,rng);if(move.kind==='claim')claims++;
      assert.equal(E.applyAction(s,move).ok,true);assert.equal(E.checkInvariants(s),null);
    }
    assert.equal(s.phase,'gameOver',profile+' '+JSON.stringify(overrides));assert.notEqual(s.result.winner,null);
    assert.ok(s.result.scores[s.result.winner]>=rules.winningScore);
  }
  assert.ok(claims>0);
});
