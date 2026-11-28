const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const card=id=>E.allCards().find(c=>c.id===id);
const loose=(id,key)=>({id,type:'loose',card:card(key)});
const house=(id,owner,value,groups,owners=[owner])=>({id,type:'build',owner,owners,value,groups:groups.map(g=>g.map(card))});
const move=(cardId,targetIds,value)=>({kind:'build',cardId,targetIds,value,mode:'seep'});
function position(hands,table,overrides={}){
  const s=E.newMatch(E.rulesFor('seep',overrides),seeded(12));
  s.opening=null;s.hiddenTable=[];s.stock=[];s.table=table;s.turn=0;s.moveNumber=12;s.nextId=100;
  s.players.forEach((p,i)=>{p.hand=(hands[i]||[]).map(card);p.captured=[];});
  const used=new Set([...s.players.flatMap(p=>p.hand),...table.flatMap(E.cardsInElement)].map(c=>c.id));
  s.players[3].captured=E.makeDeck(s.rules).filter(c=>!used.has(c.id));
  return s;
}
function opening(hands,floor,bid){
  const s=position([hands,[],[],[]],floor.map((id,i)=>loose('f'+i,id)));
  s.players.forEach(p=>{p.captured=[];});
  const used=new Set([...s.players[0].hand,...s.table.flatMap(E.cardsInElement)].map(c=>c.id));
  s.stock=E.makeDeck(s.rules).filter(c=>!used.has(c.id));
  s.opening={stage:'play',bidder:0,bid,hiddenTableCount:0};s.moveNumber=0;
  return s;
}
function valid(s,action){const result=E.validateAction(s,action);assert.equal(result.ok,true,result.reason);return result;}

test('The available Seep preset is a coherent named four-player 100-point version',()=>{
  const r=E.rulesFor('seep');assert.equal(E.validateRules(r).playable,true);
  assert.equal(r.playerCount,4);assert.equal(r.teamMode,'pairs');assert.equal(r.turnDirection,-1);
  for(const change of [{playerCount:2},{winningScore:30},{teamMode:'freeForAll'},{customizeCardValues:true},{deckMode:'54'},
    {captureExtent:'choice'},{raiseOwnBuild:true},{buildLimit:'2'},{matchDeals:2},
    {customizeCardPoints:true},{sameSuitBonus:1},{sequenceScoring:'low'},{completeSuitWin:true},
    {ignoreLastBatchSweep:true},{sweepScoreLimit:50}]){
    assert.equal(E.validateRules({...r,...change}).playable,false,JSON.stringify(change));
  }
  assert.equal(E.validateRules({...r,seepHouseLimit:2}).playable,true);
  assert.equal(E.validateRules({...r,seepHouseLimit:3}).playable,false);
});

test('The bidder alone gets four cards; the hidden floor stays private until a legal bid',()=>{
  for(let seed=1;seed<=25;seed++){
    const s=E.newMatch(E.rulesFor('seep'),seeded(seed));
    assert.deepEqual(s.players.map(p=>p.hand.length),[4,0,0,0]);
    assert.equal(s.stock.length,44);assert.equal(s.table.length,0);assert.equal(s.hiddenTable.length,4);
    assert.equal(E.checkInvariants(s),null);
    const bids=E.legalSeepBids(s);assert.ok(bids.length);
    assert.deepEqual(bids.map(b=>b.value),[...new Set(s.players[0].hand.filter(c=>c.rank>=9).map(c=>c.rank))].sort((a,b)=>a-b));
    assert.equal(E.validateAction(s,{kind:'bid',value:8}).ok,false);
    assert.equal(E.validateAction(s,{kind:'trail',cardId:s.players[0].hand[0].id,targetIds:[]}).ok,false);
    const before=E.publicPosition(s),other=JSON.parse(JSON.stringify(s));
    [other.hiddenTable[0].card,other.stock[0]]=[other.stock[0],other.hiddenTable[0].card];
    assert.deepEqual(E.publicPosition(other),before);
    assert.equal(before.hiddenTable,undefined);assert.equal(before.hiddenTableCount,4);
    const sampled=E.samplePublicPosition(before,seeded(500+seed));assert.equal(E.checkInvariants(sampled),null);
    const actual=s.hiddenTable.map(e=>e.card.id);
    assert.equal(E.applyAction(s,bids[0]).ok,true);
    assert.deepEqual(s.table.map(e=>e.card.id),actual);assert.equal(s.hiddenTable.length,0);
    assert.equal(s.moveNumber,0);assert.equal(s.turn,0);assert.equal(s.opening.stage,'play');
    assert.equal(E.checkInvariants(s),null);
  }
});

test('An opening build may use a different hand rank; compulsory groups animate as explicit targets',()=>{
  const s=opening(['S5','H12','C6','D7'],['S4','H3','C8','D4'],12);
  const partial=move('S5',['f0','f1'],12);
  assert.equal(E.validateAction(s,partial).ok,false);
  const options=E.contextualBuildOptions(s,'S5',['f0','f1']);
  const action=options.find(m=>m.value===12);assert.ok(action);
  assert.deepEqual(action.targetIds.slice().sort(),['f0','f1','f2','f3']);
  valid(s,action);assert.equal(E.applyAction(s,action).ok,true);
  assert.equal(s.opening,null);assert.equal(s.stock.length,0);assert.equal(s.turn,3);
  assert.deepEqual(s.players.map(p=>p.hand.length),[11,12,12,12]);
  assert.deepEqual(E.buildOwners(s.table[0]),[0]);assert.equal(s.table[0].groups.length,2);
  assert.equal(E.checkInvariants(s),null);
  const wrong=opening(['S6','H13','C10','D12'],['H7','S10','C2','D3'],12);
  assert.equal(E.validateAction(wrong,move('S6',['f0'],13)).ok,false);
  assert.equal(E.validateAction(wrong,{kind:'capture',cardId:'C10',targetIds:['f1']}).ok,false);
});

test('Cementing an opposing house creates co-owners, while adding for partner preserves their promise',()=>{
  const s=position([['H9','S9','H2'],['D9'],['C8'],['D8']],[house('b',1,9,[['S4','C5']])]);
  assert.equal(E.applyAction(s,move('H9',['b'],9)).ok,true);
  assert.deepEqual(E.buildOwners(s.table[0]),[1,0]);assert.equal(s.table[0].owner,1);
  assert.equal(E.checkInvariants(s),null);
  for(const [seat,key] of [[0,'S9'],[1,'D9']]){
    s.turn=seat;assert.equal(E.validateAction(s,{kind:'trail',cardId:key,targetIds:[]}).ok,false);
  }
  const partner=position([['H9','H2'],['D8'],['S9'],['C8']],[house('b',2,9,[['S4','C5']])]);
  assert.equal(E.applyAction(partner,move('H9',['b'],9)).ok,true);
  assert.deepEqual(E.buildOwners(partner.table[0]),[2]);assert.equal(E.checkInvariants(partner),null);
});

test('Breaking uses exactly the played card, changes ownership, and cannot break own or cemented houses',()=>{
  const s=position([['H2','S11','D9'],['H8'],['S9'],['C8']],[house('b',2,9,[['S4','C5']])]);
  assert.equal(E.applyAction(s,move('H2',['b'],11)).ok,true);assert.deepEqual(E.buildOwners(s.table[0]),[0]);
  assert.equal(s.table[0].value,11);assert.equal(E.checkInvariants(s),null);
  const own=position([['H2','S11','D9'],['H8'],['C8'],['D8']],[house('b',0,9,[['S4','C5']])]);
  assert.equal(E.validateAction(own,move('H2',['b'],11)).ok,false);
  const cemented=position([['H2','S11'],['S9'],['C8'],['D8']],[house('b',1,9,[['S4','C5'],['D3','H6']])]);
  assert.equal(E.validateAction(cemented,move('H2',['b'],11)).ok,false);
  const floor=position([['H1','S12'],['S9'],['C8'],['D8']],[house('b',1,9,[['S4','C5']]),loose('l','D2')]);
  assert.equal(E.validateAction(floor,move('H1',['b','l'],12)).ok,false);
});

test('A raised house can merge into a partner house without a matching card in the actor hand',()=>{
  const s=position([['C3','H2'],['S9'],['S12'],['D8']],
    [house('small',1,9,[['S4','C5']]),house('queen',2,12,[['S6','H6']])]);
  const action=E.contextualBuildOptions(s,'C3',['small']).find(m=>m.value===12);assert.ok(action);
  assert.deepEqual(action.targetIds.slice().sort(),['queen','small']);
  assert.equal(E.applyAction(s,action).ok,true);assert.equal(s.table.length,1);
  assert.deepEqual(E.buildOwners(s.table[0]),[2]);assert.equal(s.table[0].groups.length,2);
  assert.equal(E.checkInvariants(s),null);
});

test('Compulsory capture includes every remaining disjoint eligible group; houses match only their announced value',()=>{
  const s=position([['H11','D13'],['C8'],['S11'],['D8']],
    [house('jack',2,11,[['S5','C6']]),loose('two','D2'),loose('nine','C9'),loose('four','S4'),loose('six','H6')]);
  assert.equal(E.validateAction(s,{kind:'capture',cardId:'H11',targetIds:['jack']}).ok,false);
  valid(s,{kind:'capture',cardId:'H11',targetIds:['jack','two','nine']});
  assert.equal(E.validateAction(s,{kind:'capture',cardId:'D13',targetIds:['jack','two']}).ok,false);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'H11',targetIds:[]}).ok,false);
});

test('The optional two-house limit counts the whole table, not houses per owner',()=>{
  const args=[[['H6','C13'],['S9'],['S10'],['D8']],
    [house('nine',1,9,[['S4','C5']]),house('ten',2,10,[['S2','C8']]),loose('seven','S7')]];
  const unlimited=position(...args),limited=position(...args,{seepHouseLimit:2});
  valid(unlimited,move('H6',['seven'],13));
  assert.equal(E.validateAction(limited,move('H6',['seven'],13)).ok,false);
});

test('Sweep events score 25 on the opening play, 50 normally, and zero on the final play',()=>{
  const s=opening(['H12','D8','C6','H4'],['S2','S3','S7','C12'],12);
  assert.equal(E.applyAction(s,{kind:'capture',cardId:'H12',targetIds:['f0','f1','f2','f3']}).ok,true);
  assert.equal(s.players[0].sweeps,1);assert.equal(s.players[0].sweepPoints,25);
  const mid=position([['H5','H2'],['D8'],['C8'],['H8']],[loose('five','C5')]);
  assert.equal(E.applyAction(mid,{kind:'capture',cardId:'H5',targetIds:['five']}).ok,true);
  assert.equal(mid.players[0].sweepPoints,50);
  const final=position([['H5'],[],[],[]],[loose('five','C5')]);final.moveNumber=47;
  assert.equal(E.applyAction(final,{kind:'capture',cardId:'H5',targetIds:['five']}).ok,true);
  assert.equal(final.players[0].sweeps,0);assert.equal(final.players[0].sweepPoints,0);
});

function scoredDeal(side0Points,priorLead=0,dealer=1){
  const s=E.newMatch(E.rulesFor('seep'),seeded(45));
  s.opening=null;s.hiddenTable=[];s.stock=[];s.table=[];s.dealer=dealer;s.seepLead=priorLead;
  s.players.forEach(p=>{p.hand=[];p.captured=[];});
  const pack=E.makeDeck(s.rules),sets=Array(side0Points+1).fill(null);sets[0]=[];
  for(const c of pack){const n=c.suit==='S'?c.rank:c.rank===1?1:c.id==='D10'?6:0;if(!n)continue;
    for(let p=side0Points;p>=n;p--)if(sets[p]===null&&sets[p-n]!==null)sets[p]=[...sets[p-n],c.id];}
  const ids=new Set(sets[side0Points]);s.players[0].captured=pack.filter(c=>ids.has(c.id));s.players[1].captured=pack.filter(c=>!ids.has(c.id));
  E.finishHand(s);return s;
}
test('Card points total 100; the running score is a lead, with the losing side dealing',()=>{
  const rules=E.rulesFor('seep'),defaults=E.initialCardPoints(rules);
  assert.equal(E.makeDeck(rules).reduce((n,c)=>n+E.seepCardPoints(c),0),100);
  assert.equal(E.makeDeck(rules).reduce((n,c)=>n+E.cardPoints(c,rules),0),100);
  assert.deepEqual(['S13','S12','S1','H1','D10','S2','H13'].map(id=>defaults[id]),[13,12,1,1,6,2,0]);
  assert.deepEqual(['S13','S12','S1','H1','D10','S2','H13'].map(id=>E.seepCardPoints(card(id))),[13,12,1,1,6,2,0]);
  const s=scoredDeal(60,20);assert.equal(s.phase,'roundOver');assert.deepEqual(s.result.scores,[40,0]);
  assert.equal(s.result.seep.dealDifference,20);assert.equal(s.result.seep.nextDealer,1);
  assert.equal(E.checkInvariants(s),null);
  const next=E.nextHand(s,seeded(8));assert.equal(next.dealer,1);assert.equal(next.seepLead,40);
  assert.deepEqual(next.players.map(p=>p.score),[40,0,40,0]);assert.equal(next.opening.stage,'bid');
  assert.equal(E.checkInvariants(next),null);
  assert.equal(scoredDeal(40,20).result.seep.nextDealer,1); // level: same dealer
  assert.equal(scoredDeal(40).result.seep.nextDealer,0); // dealer now leads: pass right
});

test('Baazi settlement checks the nine-point minimum before the cumulative lead',()=>{
  const byLead=scoredDeal(60,90);assert.equal(byLead.phase,'gameOver');assert.equal(byLead.result.winner,0);
  assert.equal(byLead.result.seep.reason,'lead');assert.equal(byLead.result.seep.nextDealer,3);
  const upset=scoredDeal(5,99);assert.equal(upset.result.seep.lead,9);assert.equal(upset.result.winner,1);
  assert.equal(upset.result.seep.reason,'minimum');assert.equal(E.nextHand(upset),null);
  assert.equal(scoredDeal(9,99).phase,'roundOver');assert.equal(scoredDeal(8,99).result.winner,1);
  const fresh=E.newMatch(upset.rules,seeded(4));assert.equal(fresh.seepLead,0);assert.ok(fresh.players.every(p=>p.score===0));
});

test('Saved shared houses round-trip and sampled worlds reserve a matching card for each owner',()=>{
  const s=position([['S9','H2'],['H9','C2'],['D8','S8'],['C8','D2']],
    [house('b',0,9,[['S4','C5'],['D3','H6']],[0,1])]);s.turn=3;
  const restored=JSON.parse(JSON.stringify(s));assert.equal(E.checkInvariants(restored),null);
  assert.deepEqual([...E.legalActions(restored)],[...E.legalActions(s)]);
  for(let seed=1;seed<=12;seed++){
    const sample=E.samplePublicPosition(E.publicPosition(s),seeded(seed));assert.ok(sample);
    assert.equal(E.checkInvariants(sample),null);
    assert.ok(sample.players[0].hand.some(c=>c.rank===9));assert.ok(sample.players[1].hand.some(c=>c.rank===9));
  }
});

test('All four CPU levels complete legal conserved Seep deals, including opening bids',()=>{
  let played=0;
  for(const difficulty of ['casual','thoughtful','hard','expert'])for(const seed of [97,204]){
    const random=seeded(seed),s=E.newMatch(E.rulesFor('seep',{difficulty}),random);
    let actions=0;
    while(s.phase==='playing'&&actions<53){
      assert.equal(E.checkInvariants(s),null);
      const m=['hard','expert'].includes(difficulty)
        ?E.analyzeComputerMove(E.publicPosition(s),{random,now:()=>0,timeMs:1e6,maxNodes:100,maxRoots:35}).move
        :E.chooseComputerMove(s,random);
      valid(s,m);assert.equal(E.applyAction(s,m).ok,true);actions++;
    }
    assert.equal(actions,49);assert.notEqual(s.phase,'playing');assert.equal(E.checkInvariants(s),null);
    assert.equal(s.result.points.reduce((n,p)=>n+p.cardPoints,0),100);played+=actions;
  }
  assert.equal(played,392);
});

test('Shared turn direction also controls generic dealing, turn order and dealer rotation',()=>{
  const r=E.rulesFor('classic',{playerCount:4,turnDirection:-1,builds:false});
  const s=E.newMatch(r,seeded(3));assert.equal(s.dealer,1);assert.equal(s.turn,0);
  for(const expected of [0,3,2,1]){assert.equal(s.turn,expected);assert.equal(E.applyAction(s,{kind:'trail',cardId:s.players[expected].hand[0].id,targetIds:[]}).ok,true);}
  s.phase='roundOver';const next=E.nextHand(s,seeded(4));assert.equal(next.dealer,0);assert.equal(next.turn,3);
  const uneven=E.newMatch(E.rulesFor('classic',{playerCount:5,turnDirection:-1,dealMode:'full',remainderMode:'uneven'}),seeded(8));
  assert.deepEqual(uneven.players.map(p=>p.hand.length),[10,9,9,10,10]);
});
