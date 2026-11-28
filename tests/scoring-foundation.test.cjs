const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');

// Source examples: https://www.pagat.com/fishing/cicera.html and
// https://www.pagat.com/fishing/scopa.html (Re Bello, Napola, Scalette).
const card=id=>({id,suit:id[0],rank:Number(id.slice(1))});
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function position(preset,hands,table=[],overrides={}){
  const state=E.newMatch(E.rulesFor(preset,{turnDirection:1,...overrides}),seeded(11));
  state.players.forEach((p,i)=>{p.hand=(hands[i]||[]).map(card);p.captured=[];p.sweeps=0;p.captureBonuses={sameSuit:0,largeCapture:0,previousCard:0};});
  state.table=table.map((id,i)=>({id:'t'+i,type:'loose',card:card(id)}));
  const used=new Set([...hands.flat(),...table]);
  state.stock=[];
  state.players[state.players.length-1].captured=E.makeDeck(state.rules).filter(c=>!used.has(c.id));
  state.turn=0;state.lastCapture=null;state.previousPlay=null;state.nextId=100;
  assert.equal(E.checkInvariants(state),null);
  return state;
}
const take=(state,id,targets)=>E.applyAction(state,{kind:'capture',cardId:id,targetIds:targets.map(target=>state.table.find(item=>item.card?.id===target).id)});
const trail=(state,id)=>E.applyAction(state,{kind:'trail',cardId:id,targetIds:[]});
function capturedState(preset,piles,overrides={}){
  const state=E.newMatch(E.rulesFor(preset,overrides),seeded(1));
  state.stock=[];state.table=[];state.players.forEach((p,i)=>{p.hand=[];p.captured=(piles[i]||[]).map(card);});
  return state;
}

test('Card-point defaults retain published profile totals and do not alter capture values',()=>{
  const expected={classic:7,spade:21,scopa:1,cicera:3};
  for(const [preset,total] of Object.entries(expected)){
    const rules=E.rulesFor(preset),points=E.initialCardPoints(rules);
    assert.equal(Object.keys(points).length,53);
    assert.equal(E.makeDeck(rules).reduce((sum,c)=>sum+points[E.cardKey(c)],0),total,preset);
    const customized=E.rulesFor(preset,{customizeCardPoints:true});
    assert.deepEqual(customized.cardPointOverrides,points);
    assert.deepEqual(E.makeDeck(rules).map(c=>E.cardValues(c,rules)),E.makeDeck(customized).map(c=>E.cardValues(c,customized)));
    const state=capturedState(preset,[E.makeDeck(rules).map(c=>c.id)]),before=E.scoreHand(state)[0].total;
    state.rules=customized;
    assert.equal(E.scoreHand(state)[0].total,before,'Enabling point editing must preserve '+preset+' scoring');
  }
  assert.equal(E.initialCardPoints(E.rulesFor('cicera')).H11,1);
  assert.equal(E.initialCardPoints(E.rulesFor('spade')).S1,2);
  assert.equal(E.initialCardPoints(E.rulesFor('scopa')).D7,1);
});

test('Partial point overrides replace individual points, accept zero/penalties/shared jokers, and retain majority scoring',()=>{
  const rules=E.rulesFor('classic',{deckMode:'54',customizeCardPoints:true,cardPointOverrides:{D10:0,S1:4,H5:-3,Joker:2}});
  const state=capturedState('classic',[['S1','S2','D10','H5','X1'],['C7','H7','D7','C8']],rules);
  const points=E.scoreHand(state)[0];
  assert.equal(points.cardPoints,4);
  assert.equal(points.cards,3);
  assert.equal(points.spades,1);
  assert.equal(points.total,8);
  assert.equal(points.big,0);assert.equal(points.aces,0);
  assert.equal(E.cardPoints(card('X2'),rules),2);
  assert.equal(E.cardPoints(card('S2'),rules),1,'Missing entries retain the profile value');
  assert.ok(E.scoreCategories(rules).some(([key])=>key==='cardPoints'));
  assert.ok(E.scoreHelp(rules).some(([,text])=>text.includes('5♥: -3 points')));
});

test('Scoring switches reject malformed point maps, fractional/negative bonuses, and invalid sequence policies',()=>{
  for(const override of [
    {customizeCardPoints:true,cardPointOverrides:{D10:1.5}},
    {customizeCardPoints:true,cardPointOverrides:{D10:101}},
    {customizeCardPoints:true,cardPointOverrides:{Bogus:1}},
    {customizeCardPoints:true,cardPointOverrides:[1]},
    {sameSuitBonus:-1},{previousCardBonus:.5},{largeCaptureMinimum:0},
    {sequenceScoring:'ascending'}, {sequenceSuit:'X'}, {sequenceMax:2}
  ])assert.equal(E.validateRules(E.rulesFor('classic',override)).playable,false,JSON.stringify(override));
  assert.equal(E.validateRules(E.rulesFor('classic',{customizeCardPoints:true,cardPointOverrides:{S2:-100,Joker:0}})).playable,true);
});

test('Cicera has the complete partnership deal and optional single-group, rank-only-court captures',()=>{
  const rules=E.rulesFor('cicera'),state=E.newMatch(rules,seeded(2));
  assert.equal(rules.playerCount,4);assert.equal(rules.teamMode,'pairs');assert.equal(rules.winningScore,51);
  assert.equal(rules.turnDirection,-1);
  assert.deepEqual(state.players.map(p=>p.hand.length),[12,12,12,12]);
  assert.equal(state.table.length,4);assert.equal(state.stock.length,0);
  const p=position('cicera',[['S5','H13'],['C11'],['C12'],['C13']],['H5','D2','C3','H6','D7']);
  assert.equal(E.validateAction(p,{kind:'trail',cardId:'S5',targetIds:[]}).ok,true);
  assert.equal(E.validateAction(p,{kind:'capture',cardId:'S5',targetIds:['t1','t2']}).ok,true,'A sum is allowed even when a direct match exists');
  assert.equal(E.validateAction(p,{kind:'capture',cardId:'S5',targetIds:['t0','t1','t2']}).ok,false,'Only one matching card or sum may be taken');
  assert.equal(E.validateAction(p,{kind:'capture',cardId:'H13',targetIds:['t3','t4']}).ok,false,'Courts have no numerical capture value');
});

test('Cicera published 9-diamond capture scores Simili, Quadriglia and Scùa together',()=>{
  const state=position('cicera',[['D9','H13'],['C11'],['C12'],['C13']],['D2','D3','D4']);
  assert.equal(take(state,'D9',['D2','D3','D4']).ok,true);
  assert.deepEqual(state.players[0].captureBonuses,{sameSuit:1,largeCapture:1,previousCard:0});
  assert.equal(state.players[0].sweeps,1);
  const points=E.scoreHand(state)[0];
  assert.equal(points.sameSuit+points.largeCapture+points.sweeps,3);
  assert.equal(E.checkInvariants(state),null);
});

test('Picada needs the immediately preceding player’s exact card and a same-rank capturing card',()=>{
  const direct=position('cicera',[['H6','H13'],['S6','C11'],['C12'],['C13']],['D9']);
  assert.equal(trail(direct,'H6').ok,true);
  assert.equal(take(direct,'S6',['H6']).ok,true);
  assert.equal(direct.players[1].captureBonuses.previousCard,1);

  const old=position('cicera',[['H6','H13'],['D4','C11'],['S6','C12'],['C13']],['D9']);
  trail(old,'H6');trail(old,'D4');take(old,'S6',['H6']);
  assert.equal(old.players[2].captureBonuses.previousCard,0);

  const sum=position('cicera',[['H2','H13'],['S5','C11'],['C12'],['C13']],['D3','D9']);
  trail(sum,'H2');take(sum,'S5',['H2','D3']);
  assert.equal(sum.players[1].captureBonuses.previousCard,0,'Including the preceding card in a different-rank sum is not Picada');
});

test('The large-capture minimum counts table cards, excluding the card from hand',()=>{
  const state=position('cicera',[['S7','H13'],['C11'],['C12'],['C13']],['D3','H4'],{largeCaptureBonus:4,largeCaptureMinimum:3});
  take(state,'S7',['D3','H4']);
  assert.equal(state.players[0].captureBonuses.largeCapture,0);
  const lower=position('cicera',[['S7','H13'],['C11'],['C12'],['C13']],['D3','H4'],{largeCaptureBonus:4,largeCaptureMinimum:2});
  take(lower,'S7',['D3','H4']);
  assert.equal(lower.players[0].captureBonuses.largeCapture,4);
});

test('Cicera scores final-play Scùa/Picada but residue collection creates no capture-event bonus',()=>{
  for(const residue of [[],['D2','D3','D4']]){
    const state=position('cicera',[['S13'],[],[],[]],['H13',...residue]);
    state.previousPlay={playerIndex:3,cardId:'H13',rank:13,kind:'trail'};
    assert.equal(take(state,'S13',['H13']).ok,true);
    assert.equal(state.phase,'roundOver');
    assert.equal(state.result.points[0].previousCard,1);
    assert.equal(state.result.points[0].sweeps,residue.length?0:1);
    assert.equal(state.result.points[0].largeCapture,0);
    assert.equal(state.result.points[0].sameSuit,0);
    assert.equal(state.players[0].captured.length,2+residue.length);
    assert.equal(E.checkInvariants(state),null);
  }
});

test('Cicera combines teammates’ spade Napula and event points once, and mirrors side scores to both seats',()=>{
  const own=['S1','S2','S3','S4','S5','S6','S8'],others=E.makeDeck(E.rulesFor('cicera')).filter(c=>!own.includes(c.id)).map(c=>c.id);
  const state=capturedState('cicera',[own.slice(0,3),others,own.slice(3),[]]);
  state.players[0].captureBonuses.sameSuit=1;state.players[2].captureBonuses.sameSuit=2;
  const points=E.scoreHand(state);
  assert.equal(points.length,2);assert.equal(points[0].sequenceLow,6);
  assert.equal(points[0].spades,1);assert.equal(points[0].little,1);assert.equal(points[0].sameSuit,3);
  assert.equal(points[0].total,11);
  E.finishHand(state);
  assert.equal(state.players[0].score,11);assert.equal(state.players[2].score,11);
  assert.equal(state.players[1].score,state.players[3].score);
  assert.equal(E.checkInvariants(state),null);
});

test('Re Bello retains Settebello and awards one additional point for the diamond king',()=>{
  const rules=E.rulesFor('scopaReBello'),state=capturedState('scopaReBello',[E.makeDeck(rules).map(c=>c.id)]);
  assert.equal(E.cardPoints(card('D7'),rules),1);assert.equal(E.cardPoints(card('D13'),rules),1);
  assert.equal(E.scoreHand(state)[0].total,5);
});

test('Low sequences start at the bottom of the physical pack, stop at a gap, and obey the agreed cap',()=>{
  const rules=E.rulesFor('scopaNapola');
  assert.equal(E.scoreSequences(['D1','D2','D4','D5'].map(card),rules).total,0);
  assert.equal(E.scoreSequences(['D1','D2','D3','D4','D6'].map(card),rules).low,4);
  const eight=['D1','D2','D3','D4','D5','D6','D7','D11'].map(card);
  assert.equal(E.scoreSequences(eight,rules).low,8,'Italian rank order continues from seven to jack');
  assert.equal(E.scoreSequences(eight,{...rules,sequenceMax:6}).low,6);
  const values=E.rulesFor('scopaNapola',{customizeCardValues:true,cardValueOverrides:{D3:[30]}});
  assert.equal(E.scoreSequences(['D1','D2','D3'].map(card),values).low,3,'Capture values do not change sequence order');
});

test('Scalette scores low and high runs independently using the published high-sequence scale',()=>{
  const rules=E.rulesFor('scopaScalette');
  assert.equal(E.scoreSequences(['D13','D12','D11'].map(card),rules).high,5);
  assert.equal(E.scoreSequences(['D13','D12','D11','D7'].map(card),rules).high,6);
  assert.equal(E.scoreSequences(['D13','D12','D11','D6'].map(card),rules).high,5);
  const both=E.scoreSequences(['D1','D2','D3','D11','D12','D13'].map(card),rules);
  assert.equal(both.low,3);assert.equal(both.high,5);assert.equal(both.total,8);
  const allExceptAce=E.makeDeck(rules).filter(c=>c.suit==='D'&&c.rank!==1);
  assert.equal(E.scoreSequences(allExceptAce,rules).high,11);
});

test('Napoleone/Scala wins at the scoring boundary even against a higher cumulative score',()=>{
  for(const preset of ['scopaNapola','scopaScalette']){
    const deck=E.makeDeck(E.rulesFor(preset)),state=capturedState(preset,[deck.filter(c=>c.suit==='D').map(c=>c.id),deck.filter(c=>c.suit!=='D').map(c=>c.id)]);
    state.players[1].score=20;
    E.finishHand(state);
    assert.equal(state.phase,'gameOver',preset);assert.equal(state.result.winner,0);
    assert.equal(state.result.winReason,'completeSuit');assert.equal(state.result.winningSuit,'D');
    assert.equal(E.checkInvariants(state),null);
    if(preset==='scopaNapola')assert.ok(state.result.scores[0]<state.result.scores[1]);
  }
  const deck=E.makeDeck(E.rulesFor('cicera')),state=capturedState('cicera',[deck.filter(c=>c.suit==='S').map(c=>c.id),deck.filter(c=>c.suit!=='S').map(c=>c.id),[],[]]);
  E.finishHand(state);
  assert.equal(state.result.points[0].sequenceLow,13);
  assert.equal(state.phase,'roundOver','Cicera full spade Napula is 13 points, not an automatic match win');
});

test('Whole-suit terminal evaluation respects victory even with strongly negative custom card points',()=>{
  const rules=E.rulesFor('scopaNapola',{customizeCardPoints:true,cardPointOverrides:Object.fromEntries(E.makeDeck(E.rulesFor('scopa')).filter(c=>c.suit==='D').map(c=>[c.id,-100]))});
  const deck=E.makeDeck(rules),state=capturedState('scopaNapola',[deck.filter(c=>c.suit==='D').map(c=>c.id),deck.filter(c=>c.suit!=='D').map(c=>c.id)],rules);
  E.finishHand(state);
  assert.equal(state.result.winner,0);assert.ok(state.result.scores[0]<-900);
  assert.ok(E.strategicValue(state,0)>0);assert.ok(E.strategicValue(state,1)<0);
});

test('Move evaluation values custom card penalties, immediate bonuses, and completing a sequence',()=>{
  const points=position('classic',[['S5','H13'],['C11']],['H5','C5'],{customizeCardPoints:true,cardPointOverrides:{H5:10,C5:-10}});
  assert.ok(E.moveScore(points,{kind:'capture',cardId:'S5',targetIds:['t0']})>E.moveScore(points,{kind:'capture',cardId:'S5',targetIds:['t1']}));
  const simili=position('cicera',[['D9','H13'],['C11'],['C12'],['C13']],['D2','D3','D4','H2','H3','H4']);
  assert.equal(E.moveScore(simili,{kind:'capture',cardId:'D9',targetIds:['t0','t1','t2']})-E.moveScore(simili,{kind:'capture',cardId:'D9',targetIds:['t3','t4','t5']}),2);
  const napola=position('scopaNapola',[['S3','H13'],['C11']],['D3','C3']);
  napola.players[1].captured=napola.players[1].captured.filter(c=>!['D1','D2'].includes(c.id));napola.players[0].captured=['D1','D2'].map(card);
  assert.ok(E.moveScore(napola,{kind:'capture',cardId:'S3',targetIds:['t0']})>E.moveScore(napola,{kind:'capture',cardId:'S3',targetIds:['t1']}));
  assert.equal(E.checkInvariants(napola),null);
});

test('Public sampling preserves scoring memory without sharing mutable objects or revealing hidden cards',()=>{
  const state=E.newMatch(E.rulesFor('cicera'),seeded(8));
  state.players[0].captureBonuses={sameSuit:2,largeCapture:3,previousCard:1};state.scoreCarry={cards:60};
  const tableCard=state.table[0].card;state.previousPlay={playerIndex:1,cardId:tableCard.id,rank:tableCard.rank,kind:'trail'};
  const view=E.publicPosition(state),before=JSON.stringify(view),world=E.samplePublicPosition(view,seeded(9));
  assert.deepEqual(world.players[0].captureBonuses,state.players[0].captureBonuses);
  assert.deepEqual(world.previousPlay,state.previousPlay);assert.deepEqual(world.scoreCarry,{cards:60});
  for(let i=0;i<view.players.length;i++)if(i!==state.turn)assert.equal(view.players[i].hand,undefined);
  world.players[0].captureBonuses.sameSuit=100;world.scoreCarry.cards=0;world.previousPlay.kind='capture';
  assert.equal(JSON.stringify(view),before);
  const liveBefore=JSON.stringify(state);
  const result=E.analyzeComputerMove(view,{random:seeded(2),now:()=>0,timeMs:1e6,maxNodes:50,maxRoots:12});
  assert.equal(E.validateAction(state,result.move).ok,true);
  assert.equal(JSON.stringify(view),before);assert.equal(JSON.stringify(state),liveBefore);
});

test('Old saved hands without new scoring memory remain playable and next hand resets only event history',()=>{
  const state=E.newMatch(E.rulesFor('classic'),seeded(6));
  state.players.forEach(p=>delete p.captureBonuses);delete state.previousPlay;delete state.scoreCarry;
  assert.ok(E.scoreHand(state).every(p=>Number.isFinite(p.total)));
  assert.equal(E.applyAction(state,E.quickLegalMove(state)).ok,true);
  state.phase='roundOver';state.scoreCarry={cards:30};
  const next=E.nextHand(state,seeded(2));
  assert.deepEqual(next.scoreCarry,{cards:30});assert.equal(next.previousPlay,null);
  assert.ok(next.players.every(p=>Object.values(p.captureBonuses).every(n=>n===0)));
});

test('New named profiles complete seeded matches with card conservation and mirrored partnership totals',()=>{
  for(const preset of ['cicera','scopaReBello','scopaNapola','scopaScalette']){
    const random=seeded(112),rules=E.rulesFor(preset,{difficulty:'thoughtful'});
    let state=E.newMatch(rules,random),hands=0,moves=0;
    while(state.phase!=='gameOver'&&hands<50){
      while(state.phase==='playing'){
        assert.equal(E.checkInvariants(state),null,preset);
        assert.equal(E.applyAction(state,E.chooseComputerMove(state,random)).ok,true);
        assert.ok(++moves<2600,preset+' exceeded the match move budget');
      }
      hands++;
      assert.equal(E.checkInvariants(state),null,preset);
      for(const side of E.scoringSides(state))assert.ok(side.members.every(i=>state.players[i].score===side.score));
      if(state.phase==='roundOver')state=E.nextHand(state,random);
    }
    assert.equal(state.phase,'gameOver',preset);
    assert.notEqual(state.result.winner,null,preset);
  }
});
