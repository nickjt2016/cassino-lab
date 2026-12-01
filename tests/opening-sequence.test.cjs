const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');
const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const noRefill = {when:'never',count:4,final:'equal',schedule:'regular'};
const rules = (steps, overrides={}) => E.rulesFor('classic', {
  builds:false,openingSequence:steps,replenishment:noRefill,...overrides
});
function start(steps,overrides={},seed=1){
  const r=rules(steps,overrides),v=E.validateRules(r);
  assert.equal(v.playable,true,[...v.errors,...v.unavailable].join(' '));
  const s=E.newMatch(r,seeded(seed));assert.equal(E.checkInvariants(s),null);return s;
}
function finish(s,budget=500){
  for(let i=0;s.phase==='playing'&&i<budget;i++){
    const a=s.openingFlow?E.chooseComputerMove(s,seeded(i+7)):E.quickLegalMove(s),result=E.applyAction(s,a);
    assert.equal(result.ok,true,result.reason);assert.equal(E.checkInvariants(s),null);
  }
  assert.notEqual(s.phase,'playing');return s;
}

test('Null opening and replenishment preserve the complete named-preset catalogue',()=>{
  assert.equal(Object.keys(E.PRESETS).length,E.PRESET_CATALOG.length);
  for(const key of Object.keys(E.PRESETS)){
    const r=E.rulesFor(key);
    assert.equal(r.openingSequence,null,key);assert.equal(r.replenishment,null,key);
    assert.equal(E.validateRules(r).playable,!r.presetBlocker,key);
  }
  const old=E.rulesFor('classic');delete old.openingSequence;delete old.replenishment;
  assert.equal(E.normalizeRules(old).openingSequence,null);
  const s=E.newMatch(old,seeded(2));assert.deepEqual(s.players.map(p=>p.hand.length),[4,4]);assert.equal(s.stock.length,40);
  assert.equal(E.getOpeningSequence(E.rulesFor('chkobba'))[0].kind,'legacy');
  assert.equal(E.validateRules({...old,openingSequence:E.getOpeningSequence(E.rulesFor('chkobba'))}).playable,false);
});

test('Fixed deals consume only their stated allocation and ignore split remainders',()=>{
  const s=start([{kind:'deal',hand:3,table:4,remainder:'table'}]);
  assert.deepEqual(s.players.map(p=>p.hand.length),[3,3]);assert.equal(s.table.length,4);assert.equal(s.stock.length,42);
  assert.deepEqual(s.openingAllotments,[3,3]);
  finish(s);assert.equal(s.stock.length,42,'Never replenishing ends play with undealt stock conserved');
});

test('Equal splits have explicit stock, table and unequal remainder policies',()=>{
  for(const remainder of ['stock','table','uneven']){
    const s=start([{kind:'deal',pattern:'tableSplit',table:3,remainder}],{playerCount:3});
    assert.deepEqual(s.players.map(p=>p.hand.length),remainder==='uneven'?[17,16,16]:[16,16,16]);
    assert.equal(s.table.length,remainder==='table'?4:3);assert.equal(s.stock.length,remainder==='stock'?1:0);
    finish(s);
  }
});

test('Fixed hands can send all remaining stock to the table, including zero-card table-only deals',()=>{
  const s=start([{kind:'deal',pattern:'handsRest',hand:12}],{playerCount:4});
  assert.deepEqual(s.players.map(p=>p.hand.length),[12,12,12,12]);assert.equal(s.table.length,4);assert.equal(s.stock.length,0);
  const zero=start([{kind:'deal',to:'none',hand:99,table:0},{kind:'deal',hand:1,table:0}]);
  assert.deepEqual(zero.players.map(p=>p.hand.length),[1,1]);assert.equal(zero.stock.length,50);
});

test('Chosen recipients and uneven extras follow dealing direction, not checkbox order',()=>{
  const r=rules([{kind:'deal',to:'chosen',chosen:[0,3,2],pattern:'split',remainder:'uneven'}],{playerCount:4,turnDirection:-1});
  const s=E.makeState(r,1,[],1,seeded(4));
  assert.deepEqual(s.players.map(p=>p.hand.length),[18,0,17,17]);assert.equal(s.turn,0);assert.equal(E.checkInvariants(s),null);
  const invalid=E.validateRules(rules([{kind:'deal',to:'chosen',chosen:[0,4],hand:2}],{playerCount:4}));assert.equal(invalid.playable,false);
});

test('Specified identities remove real cards and distinguish duplicate pack copies',()=>{
  const s=start([
    {kind:'deal',to:'none',table:3,source:{kind:'cards',cards:['D13','D13@2','X1']}},
    {kind:'deal',hand:2,table:0}
  ],{deckMode:'54',packCount:2});
  assert.deepEqual(s.table.map(e=>e.card.id),['D13','D13@2','X1']);assert.equal(s.stock.length,101);
  assert.equal(E.validateRules(rules([{kind:'deal',to:'none',table:2,source:{kind:'cards',cards:['D13','D13']}}])).playable,false);
});

test('Opening transfers count toward a total allotment and replacement cards remain on the table',()=>{
  const r=rules([
    {kind:'deal',to:'none',table:2,source:{kind:'cards',cards:['D11','H11']},rule:{target:'table',condition:'exclude',cards:'jacks',action:'move',recipient:'cutter',credit:true,timing:'before'}},
    {kind:'deal',hand:4,basis:'total',table:0}
  ]);
  const s=E.newMatch(r,()=>.999);
  assert.deepEqual(s.players.map(p=>p.hand.length),[4,4]);assert.deepEqual(s.openingAllotments,[4,4]);
  assert.ok(['D11','H11'].every(id=>s.players[0].hand.some(c=>c.id===id)));
  assert.ok(s.table.every(e=>e.card.rank!==11));assert.equal(s.stock.length,42);assert.equal(E.checkInvariants(s),null);
});

test('Replacement, aside and timing keep physical cards conserved without exposing hidden corrections',()=>{
  const s=start([
    {kind:'deal',to:'none',table:2,visible:'down',source:{kind:'cards',cards:['D11','S3']},rule:{target:'table',condition:'exclude',cards:'jacks',action:'aside',timing:'before'}},
    {kind:'deal',hand:2,table:0},{kind:'bid',min:1,max:1,held:false},{kind:'reveal',amount:'all'}
  ]);
  assert.equal(s.hiddenTable.length,1);assert.equal(s.setAside[0].id,'D11');
  const view=E.publicPosition(s);assert.equal(view.setAside.length,0);assert.equal(view.hiddenAsideCount,1);
  assert.equal(view.openingFlow.credits,undefined);assert.equal(view.openingFlow.rngState,undefined);
  const other=JSON.parse(JSON.stringify(s));[other.hiddenTable[0].card,other.stock[0]]=[other.stock[0],other.hiddenTable[0].card];
  assert.deepEqual(E.publicPosition(other),view);
  const sampled=E.samplePublicPosition(view,seeded(123));assert.equal(E.checkInvariants(sampled),null);
  assert.equal(E.applyAction(s,{kind:'bid',value:1}).ok,true);assert.equal(s.table.length,1);assert.equal(E.checkInvariants(s),null);
  const replacement=start([{kind:'deal',hand:2,table:1,source:{kind:'cards',cards:['D11','S1','S2','S3','S4']},rule:{target:'table',condition:'exclude',cards:'jacks',action:'replace',placement:'bottom',timing:'after'}}]);
  assert.equal(replacement.table.length,1);assert.notEqual(replacement.table[0].card.rank,11);assert.ok(replacement.stock.some(c=>c.id==='D11'));assert.equal(E.checkInvariants(replacement),null);
});

test('Reveal count and top exposure operate on the newest table cards',()=>{
  const s=start([
    {kind:'deal',hand:1,table:4,visible:'top',source:{kind:'cards',cards:['S1','H2','D3','C4','S5','H6']}},
    {kind:'bid',min:1,max:1,held:false},
    {kind:'reveal',amount:'count',count:2},
    {kind:'bid',min:2,max:2,held:false},
    {kind:'reveal',amount:'all'}
  ]);
  assert.deepEqual(s.table.map(e=>e.card.id),['C4']);assert.equal(s.hiddenTable.length,3);
  assert.equal(E.applyAction(s,{kind:'bid',value:1}).ok,true);
  assert.deepEqual(s.table.map(e=>e.card.id),['H2','D3','C4']);assert.equal(s.hiddenTable.length,1);
  assert.equal(E.applyAction(s,{kind:'bid',value:2}).ok,true);assert.equal(s.table.length,4);
  const repeatedTop=rules([{kind:'deal',hand:4,table:4,visible:'down'},{kind:'reveal',amount:'top'},{kind:'reveal',amount:'top'},{kind:'reveal',amount:'count',count:2}]);
  assert.equal(E.openingSequencePreview(repeatedTop).valid,false);assert.equal(E.validateRules(repeatedTop).playable,false);
});

test('A cumulative allotment includes the card already played, and replenishment waits for begin',()=>{
  const s=start([
    {kind:'deal',hand:1,table:0},
    {kind:'play',ruleType:'normal'},
    {kind:'deal',hand:3,basis:'total',table:0}
  ],{replenishment:{when:'turn',count:9,final:'equal',schedule:'regular'}});
  assert.equal(s.stock.length,50);assert.equal(E.applyAction(s,{kind:'trail',cardId:s.players[0].hand[0].id,targetIds:[]}).ok,true);
  assert.deepEqual(s.players.map(p=>p.hand.length),[2,3]);assert.deepEqual(s.openingAllotments,[3,3]);assert.equal(s.stock.length,46);assert.equal(s.turn,1);
  assert.equal(E.applyAction(s,{kind:'trail',cardId:s.players[1].hand[0].id,targetIds:[]}).ok,true);
  assert.equal(s.players[1].hand.length,9);assert.equal(s.stock.length,39);assert.equal(E.checkInvariants(s),null);
});

test('A generic opening bid restricts one opening play and survives serialization',()=>{
  let s=start([
    {kind:'deal',hand:2,table:0,source:{kind:'cards',cards:['S5','H2','S6','H3']}},
    {kind:'bid',min:5,max:6,held:true},{kind:'play',ruleType:'bid'},{kind:'deal',hand:1,table:0}
  ]);
  assert.deepEqual(E.legalOpeningBids(s),[{kind:'bid',value:5},{kind:'bid',value:6}]);
  assert.equal(E.applyAction(s,{kind:'bid',value:5}).ok,true);s=JSON.parse(JSON.stringify(s));
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S6',targetIds:[]}).ok,false);
  assert.equal(E.applyAction(s,{kind:'trail',cardId:'S5',targetIds:[]}).ok,true);
  assert.equal(s.opening,null);assert.deepEqual(s.players.map(p=>p.hand.length),[2,3]);finish(s);
});

test('Derived Seep opening completes twelve-card allotments after the single opening play',()=>{
  for(const variant of ['seep','seepTwoPlayer','seepThirty']){
    for(let seed=1;seed<=4;seed++){
      const r=E.rulesFor(variant);r.openingSequence=E.getOpeningSequence(r);
      const s=E.newMatch(r,seeded(seed));assert.equal(E.checkInvariants(s),null);assert.equal(s.opening.stage,'bid');
      const snap=JSON.parse(JSON.stringify(s)),view=E.publicPosition(s),sample=E.samplePublicPosition(view,seeded(seed+90));assert.equal(E.checkInvariants(sample),null);
      const bid=E.quickLegalMove(s);assert.equal(E.applyAction(s,bid).ok,true);assert.equal(E.applyAction(snap,bid).ok,true);
      const action=E.quickLegalMove(s);assert.equal(E.applyAction(s,action).ok,true);assert.equal(E.applyAction(snap,action).ok,true);assert.deepEqual(snap,s);
      assert.deepEqual(s.players.map(p=>p.hand.length),s.players.length===2?[11,12]:[11,12,12,12]);
      assert.deepEqual(s.openingAllotments,s.players.map(()=>12));assert.equal(s.stock.length,s.players.length===2?24:0);
      finish(s);
    }
  }
});

test('Named replacement, transfer and fixed-card openings can be materialized faithfully',()=>{
  for(const name of ['basra','pasur','zandari','elewenjewe','elewenjeweYoruba','diamond']){
    const r=E.rulesFor(name),sequence=E.getOpeningSequence(r);
    assert.equal(sequence.some(s=>s.kind==='legacy'),false,name);
    for(let seed=1;seed<=8;seed++){
      const s=E.newMatch({...r,openingSequence:sequence},seeded(seed));assert.equal(E.checkInvariants(s),null,name);
      if(['basra','pasur','zandari'].includes(name))assert.equal(s.table.some(e=>e.card.rank===11),false,name);
      if(name==='basra')assert.equal(s.table.some(e=>E.cardKey(e.card)==='D7'),false);
      if(name==='pasur')for(const rank of [12,13])assert.ok(s.table.filter(e=>e.card.rank===rank).length<=2);
      if(r.profileOpening==='elewenjewe')assert.deepEqual(s.table.map(e=>e.card.id),['D13','D12','D11','D9']);
      assert.ok(s.players.every(p=>p.hand.length===(r.dealMode==='full'?(E.makeDeck(r).length-4)/r.playerCount:r.handSize)),name);
    }
  }
  assert.match(E.getOpeningSequence(E.rulesFor('pisti'))[0].description,/bottom of the stock/);
});

test('Splitting an opening into multiple Deal steps does not advance the African first-batch phase',()=>{
  const common=E.rulesFor('african',{playerCount:2});
  const a=E.newMatch({...common,openingSequence:[{kind:'deal',hand:12,table:4}]},()=>.5);
  const b=E.newMatch({...common,openingSequence:[{kind:'deal',to:'none',table:4},{kind:'deal',hand:12,table:0}]},()=>.5);
  assert.deepEqual(a.players.map(p=>p.hand),b.players.map(p=>p.hand));assert.deepEqual(a.table,b.table);
  assert.equal(a.dealNumber,1);assert.equal(b.dealNumber,1);assert.equal(E.checkInvariants(b),null);
});

test('Impossible or conflicting corrections fail honestly and do not partially commit interactive actions',()=>{
  const impossible=rules([{kind:'deal',hand:2,table:1,rule:{target:'table',condition:'require',cards:'custom',custom:'X1',action:'restart',timing:'before'}}]);
  assert.equal(E.validateRules(impossible).playable,false);
  const s=start([
    {kind:'deal',hand:1,table:0,source:{kind:'cards',cards:['S1','H1']}},
    {kind:'bid',min:1,max:1,held:true},
    {kind:'deal',to:'none',table:1,source:{kind:'cards',cards:['S1']}}
  ]);
  const before=JSON.stringify(s),result=E.applyAction(s,{kind:'bid',value:1});
  assert.equal(result.ok,false);assert.match(result.reason,/no longer in stock/);assert.equal(JSON.stringify(s),before);
  const conflict=rules([{kind:'deal',hand:1,table:1,rules:[
    {target:'table',condition:'exclude',cards:'jacks',action:'replace'},
    {target:'table',condition:'require',cards:'jacks',action:'replace'}
  ]}]);
  assert.throws(()=>E.newMatch(conflict,seeded(2)),/requirements conflict/);
});

test('Preview rejects over-allotment, hidden spread tables, repeated opening plays and invalid counts',()=>{
  for(const steps of [
    [{kind:'deal',hand:4},{kind:'deal',hand:2,basis:'total'}],
    [{kind:'deal',hand:30,table:0}],
    [{kind:'deal',hand:1,table:1,visible:'down'}],
    [{kind:'deal',hand:3},{kind:'play'},{kind:'play'}],
    [{kind:'deal',hand:1.2}],
    [{kind:'deal',hand:1,table:0,visible:'count',exposed:1}],
    [{kind:'deal',hand:1},{kind:'play',ruleType:'bid'}]
  ])assert.equal(E.validateRules(rules(steps)).playable,false,JSON.stringify(steps));
  const preview=E.openingSequencePreview(rules([{kind:'deal',hand:2,table:3},{kind:'play'},{kind:'deal',hand:3,basis:'total'}]));
  assert.deepEqual(preview.hands,[2,3]);assert.deepEqual(preview.allotted,[3,3]);assert.equal(preview.table,null);assert.equal(preview.stock,43);
});

test('Final-deal policies control only replenishment and never consume intentional opening stock',()=>{
  for(const final of ['equal','uneven','strict','table']){
    const r=rules([{kind:'deal',hand:2,table:3}],{playerCount:3,replenishment:{when:'empty',count:4,final,schedule:'regular'}});
    const v=E.validateRules(r);
    if(['equal','strict'].includes(final)){assert.equal(v.playable,false);continue;}
    const s=E.newMatch(r,seeded(7));assert.equal(s.stock.length,43);finish(s);assert.equal(s.stock.length,0);
  }
  const legacy=E.newMatch(E.rulesFor('classic',{dealMode:'full',replenishment:{when:'turn',count:1,final:'equal',schedule:'regular'}}),seeded(8));
  assert.deepEqual(legacy.players.map(p=>p.hand.length),[24,24]);assert.equal(legacy.stock.length,0);
});

test('Custom central-pile openings retain hidden cards and support public AI sampling',()=>{
  const base=E.rulesFor('pisti');base.initialTableRule='any';base.openingSequence=E.normalizeOpeningSequence([{kind:'deal',hand:4,table:4,visible:'top'}]);
  const s=E.newMatch(base,seeded(20));assert.equal(s.hiddenTable.length,3);assert.equal(s.table.length,1);
  const view=E.publicPosition(s),sample=E.samplePublicPosition(view,seeded(21));assert.equal(E.checkInvariants(sample),null);
  finish(s);assert.equal(s.stock.length,0);
  const xeri=E.rulesFor('xeri',{initialTableRule:'any',openingSequence:[{kind:'deal',hand:1,table:4,visible:'top',source:{kind:'cards',cards:['S2','S3','S4','S5','H5','D6']}}],replenishment:noRefill});
  const pile=E.newMatch(xeri,seeded(2));
  assert.equal(E.applyAction(pile,{kind:'capture',cardId:'H5',targetIds:[pile.table[0].id]}).ok,true);
  assert.equal(pile.hiddenTable.length,0);assert.equal(pile.players[0].captured.length,5);assert.equal(E.checkInvariants(pile),null);
  assert.equal(E.checkInvariants(E.samplePublicPosition(E.publicPosition(pile),seeded(3))),null);
});

test('Never replenishing makes the last played cards final even when stock remains',()=>{
  for(const suppression of ['ignoreFinalSweep','ignoreLastBatchSweep']){
    const s=start([{kind:'deal',hand:1,table:0,source:{kind:'cards',cards:['S5','H5']}}],{sweepPoints:1,[suppression]:true});
    assert.equal(E.applyAction(s,{kind:'trail',cardId:'S5',targetIds:[]}).ok,true);
    assert.equal(E.applyAction(s,{kind:'capture',cardId:'H5',targetIds:[s.table[0].id]}).ok,true);
    assert.notEqual(s.phase,'playing');assert.equal(s.stock.length,50);assert.equal(s.players[1].sweeps,0);
    assert.equal(E.checkInvariants(s),null);
  }
});

test('Declaration profiles validate actual opening and refill sizes rather than inactive legacy counts',()=>{
  const base=E.rulesFor('chorizo',{profileOpening:'none',initialTableRule:'any',openingCapture:'none'});
  const wrongOpening={...base,openingSequence:[{kind:'deal',hand:4,table:4}]};
  assert.equal(base.handSize,3);assert.equal(E.validateRules(wrongOpening).playable,false);
  assert.match(E.openingSequencePreview(wrongOpening).error,/initial hand.*3 cards/);
  const rightOpening={...base,openingSequence:[{kind:'deal',hand:3,table:4}]};
  assert.equal(E.validateRules(rightOpening).playable,true);
  assert.equal(E.validateRules({...rightOpening,replenishment:{when:'empty',count:4}}).playable,false);
  assert.equal(E.validateRules({...base,replenishment:{when:'empty',count:4}}).playable,false);
  const s=E.newMatch(rightOpening,seeded(90));assert.deepEqual(s.players.map(p=>p.hand.length),[3,3]);assert.equal(E.checkInvariants(s),null);
});

test('Explicit opening and refill rules supersede inactive legacy allocation aliases',()=>{
  const deckCounts=Object.fromEntries(E.allCards().filter(c=>c.suit!=='X'&&c.rank<=6).map(c=>[c.id,1]));
  const r=E.rulesFor('elewenjewe',{deckCounts,openingSequence:[{kind:'deal',hand:2,table:0}],replenishment:noRefill});
  assert.equal(r.profileOpening,'elewenjewe');assert.equal(E.validateRules(r).playable,true);
  assert.equal(E.checkInvariants(E.newMatch(r,seeded(1))),null);
  const legacyOpening=E.rulesFor('classic',{playerCount:3,initialTableSize:3,handSize:2,remainderMode:'strict',replenishment:{when:'empty',count:4,final:'uneven'}});
  assert.equal(E.validateRules(legacyOpening).playable,true);finish(E.newMatch(legacyOpening,seeded(2)));
});

test('All CPU levels complete generic openings with conserved 40, 52, 55, 104 and 108-card setups',()=>{
  const configs=[{deckMode:'40',playerCount:2},{deckMode:'52',playerCount:3},{deckMode:'52',jokerSet:'zwicker',jokerCount:3,playerCount:4},{deckMode:'52',packCount:2,playerCount:5},{deckMode:'54',packCount:2,playerCount:6}];
  for(const [i,config] of configs.entries()){
    const s=start([{kind:'deal',pattern:'tableSplit',table:4,remainder:'uneven'},{kind:'bid',min:1,max:13,held:true},{kind:'play',ruleType:'normal'}],{...config,difficulty:['casual','thoughtful','hard','expert'][i%4]},i+30);
    assert.equal(E.makeDeck(s.rules).length,[40,52,55,104,108][i]);
    finish(s);assert.equal(E.checkInvariants(s),null);
  }
});
