const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');
const seed=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/2**32;};
const clone=x=>JSON.parse(JSON.stringify(x));
const card=id=>({id,suit:id[0],rank:Number(id.slice(1))});
function position(id,{hands=[[],[]],table=[],captured=[],stock,overrides={},scores=[],turn=0,round=1}={}){
  const rules=E.rulesFor(id,overrides),s=E.makeState(rules,null,scores,round,seed(11));
  s.opening=null;s.hiddenTable=[];s.table=table.map((x,i)=>typeof x==='string'?{id:'t'+i,type:'loose',card:card(x)}:clone(x));
  s.players.forEach((p,i)=>Object.assign(p,{hand:(hands[i]||[]).map(card),captured:(captured[i]||[]).map(card),sweeps:0,sweepPoints:0,captureBonuses:{sameSuit:0,largeCapture:0,previousCard:0},profilePoints:0,profileSweepPoints:0,declarationBlocked:false,declaredGroup:[],exposedCardIds:[]}));
  const used=new Set([...s.players.flatMap(p=>[...p.hand,...p.captured]),...s.table.flatMap(E.cardsInElement)].map(c=>c.id));
  const rest=E.makeDeck(rules).filter(c=>!used.has(c.id));
  s.stock=stock===undefined?rest:(stock||[]).map(card);s.unclaimed=stock===undefined?[]:rest.filter(c=>!s.stock.some(d=>d.id===c.id));
  s.turn=turn;s.moveNumber=3;s.lastCapture=null;s.lastActor=null;s.previousPlay=null;s.phase='playing';s.result=null;s.log=[];s.orangeWindow=null;s.papillonCandidates=[];s.papillonForcedSpread=null;s.lastSpread=null;s.nextId=90;
  return s;
}
const capture=(s,id,indices)=>({kind:'capture',cardId:id,targetIds:indices.map(i=>s.table[i].id)});
const play=(s,a)=>{const r=E.applyAction(s,a);assert.equal(r.ok,true,r.reason);return r;};

test('The new catalog profiles name their selected traditions and validate independently',()=>{
  for(const id of ['dominican','haitian','diamond','twentyOne','tablanette','elewenjewe','elewenjeweYoruba','spathi','chkobba','cirulla','cirullone','chorizo','baciga','zandari','bellaDonna','snitchems','california','callabra','papillon','tuxedo','seepTwoPlayer','seepThirty']){
    const result=E.validateRules(E.rulesFor(id));assert.equal(result.playable,true,id+': '+result.errors.join(';'));
    assert.equal(E.PRESET_CATALOG.find(x=>x.id===id).status,'playable',id);
    assert.match(E.PROFILE_SOURCES[id],/^https:\/\//,id+' has an exact source');
  }
});

test('Ordered Cassino awards victory when a category crosses the target, before later categories',()=>{
  const s=position('twentyOne',{hands:[[],[]],captured:[['H2','H3','H4','H5'],['D10','S2','S1']],stock:[],scores:[18,19]});
  E.finishHand(s);assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,0);
  assert.ok(s.result.scores[1]>s.result.scores[0],'later big/little/ace points do not undo the earlier cards win');
});

test('Tablanette sweep values follow the capture partition when an ace is present',()=>{
  const s=position('tablanette',{hands:[['S5','S13'],['H2']],table:['C1','H4']});
  play(s,capture(s,'S5',[0,1]));assert.equal(E.scoreHand(s)[0].sweeps,10,'the ace must be1 in the 1+4 capture');
});

test('Skwitz retains its two historical source gaps while exposing confirmed Custom card scoring',()=>{
  const unavailable=E.validateRules(E.rulesFor('skwitz'));assert.equal(unavailable.playable,false);
  assert.match(unavailable.unavailable.join(' '),/residue/);assert.match(unavailable.unavailable.join(' '),/point carry/);
  const s=position('skwitz',{captured:[['S11','S10','S2','H5'],['H2']],stock:[],overrides:{presetBlocker:'',matchDeals:1}});
  s.lastCapture=0;s.players[0].sweeps=2;const points=E.scoreHand(s)[0];
  assert.equal(points.cards,1);assert.equal(points.spades,1);assert.equal(points.big,1);assert.equal(points.little,1);assert.equal(points.extra,1);assert.equal(points.last,1);assert.equal(points.sweeps,2);assert.equal(points.total,8);
});

test('Chorizo published combinations combine; Báciga changes only the low-hand bonus',()=>{
  let s=position('chorizo',{hands:[['C1','C2','C3'],['D4','D5','D6']]});
  let declaration=E.profileActions(s).find(a=>a.kind==='handDeclare');assert.equal(declaration.points,8);
  play(s,declaration);assert.equal(E.scoreHand(s)[0].profilePoints,8);assert.equal(E.profileActions(s).filter(a=>a.kind==='handDeclare').length,0);
  s=position('chorizo',{hands:[['S3','H3','D3'],['C5']]});assert.equal(E.handDeclarationOptions(s)[0].points,23);
  s=position('baciga',{hands:[['C1','C3','C4'],['D5']]});assert.equal(E.handDeclarationOptions(s)[0].points,5);
  s=position('chorizo',{hands:[['C1','C3','D4'],['H5']]});assert.equal(E.handDeclarationOptions(s).length,0);
});

test('Declarations expire on the first play and cannot be forged or repeated',()=>{
  const s=position('chorizo',{hands:[['S3','H3','D3'],['C5']],table:['S13']});
  const before=clone(s);assert.equal(E.applyAction(s,{kind:'handDeclare',cardIds:['S3','H3','C3']}).ok,false);assert.deepEqual(s,before);
  play(s,{kind:'trail',cardId:'S3',targetIds:[]});s.turn=0;assert.equal(E.handDeclarationOptions(s).length,0);
});

test('Status does not reveal an opponent’s undeclared qualifying hand; hints include mandatory choices',()=>{
  const s=position('chorizo',{hands:[['S3','H3','D3'],['C5']]});
  assert.equal(E.profileStatus(s,0).title,'Declaration available');assert.equal(E.profileStatus(s,1),null);
  assert.ok([...E.hintSelections(s)].some(a=>a.kind==='handDeclare'));
  const opening=E.newMatch(E.rulesFor('chkobba'),seed(3));assert.equal([...E.hintSelections(opening)].length,2);
  const papillon=position('papillon',{hands:[['S12','S13','S1'],['C2'],['C3']],table:['D5']});
  assert.equal(E.profileStatus(papillon,1),null);assert.equal([...E.hintSelections(papillon)][0].kind,'spreadHand');
});

test('Cirulla seven of hearts is wild only in a declared qualifying hand, with a persistent value',()=>{
  const s=position('cirulla',{hands:[['H7','S1','C1'],['D4']],table:['S4','S5']});
  assert.deepEqual(E.cardValues(s.players[0].hand[0],s.rules),[7]);
  const declaration=E.handDeclarationOptions(s).find(a=>a.wildValue===1);assert.equal(declaration.points,10);
  play(s,declaration);assert.deepEqual(E.cardValues(s.players[0].hand[0],s.rules),[1]);
  assert.equal(E.validateAction(s,capture(s,'H7',[0,1])).ok,true,'declared H7 has ace-clearing power');
  const unchanged=clone(s),viewBefore=E.publicPosition(s);play(s,capture(s,'H7',[0,1]));assert.equal(s.players[0].captured.find(c=>c.id==='H7').declaredValue,1);
  const replay=clone(unchanged);play(replay,capture(replay,'H7',[0,1]));assert.deepEqual(s,replay);assert.deepEqual(viewBefore.players[0].hand[0].declaredValue,1);
});

test('Cirulla ace with an ace on table may still take a complementary fifteen set',()=>{
  const s=position('cirulla',{hands:[['S1','H3'],['C5']],table:['C1','S7','D7','H2']});
  assert.equal(E.validateAction(s,capture(s,'S1',[0])).ok,true);
  assert.equal(E.validateAction(s,capture(s,'S1',[1,2])).ok,true);
  assert.equal(E.validateAction(s,capture(s,'S1',[0,1,2,3])).ok,false);
});

test('Cirullone declared groups must be played before the other six cards',()=>{
  const s=position('cirullone',{hands:[['S3','H3','D3','S4','H4','D4','S5','H5','D5'],['C1'],['C2'],['C3']],table:['S13']});
  const declaration=E.handDeclarationOptions(s).find(a=>a.cardIds.every(id=>id.endsWith('3')));assert.equal(declaration.points,10);play(s,declaration);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S4',targetIds:[]}).ok,false);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S3',targetIds:[]}).ok,true);
});

test('Declared opponent cards remain public and fixed across hidden-world sampling',()=>{
  const s=position('cirulla',{hands:[['H7','S1','C1'],['D4','H4','C4']],table:['S13']});
  play(s,E.handDeclarationOptions(s).find(a=>a.wildValue===1));play(s,capture(s,'S1',[0]));
  const saved=clone(s),view=E.publicPosition(s);
  assert.equal(view.players[0].hand,undefined);assert.deepEqual(view.players[0].exposedCards.map(c=>c.id).sort(),['C1','H7']);
  for(let i=1;i<=8;i++){
    const world=E.samplePublicPosition(view,seed(i));assert.ok(world);assert.equal(E.checkInvariants(world),null);
    assert.equal(world.players[0].hand.find(c=>c.id==='H7').declaredValue,1);
    assert.ok(world.players[0].hand.some(c=>c.id==='C1'));assert.equal(world.stock.some(c=>c.id==='H7'||c.id==='C1'),false);
  }
  E.analyzeComputerMove(view,{timeMs:40,maxNodes:70,random:seed(33)});assert.deepEqual(s,saved);
});

test('Escoba en mano banks exactly the three hand cards and skips to another player',()=>{
  const s=position('chorizo',{hands:[['S5','H5','D5'],['C1','C2','C3']],overrides:{declarationBank15:true}});
  const action=E.handDeclarationOptions(s).find(a=>a.bank);assert.equal(action.points,21);play(s,action);
  assert.equal(s.players[0].hand.length,0);assert.equal(s.players[0].captured.length,3);assert.equal(s.turn,1);assert.equal(s.lastCapture,null);assert.equal(E.scoreHand(s)[0].profilePoints,21);
});

test('Chorizo numeral prime permits missing suits and shared plurality for a subset of sides',()=>{
  const s=position('chorizo',{hands:[[],[],[]],captured:[['S7','H6','D11'],['C7','D6','S12'],['H1']],stock:[],overrides:{playerCount:3}});
  const points=E.scoreHand(s);assert.equal(points[0].cards,1);assert.equal(points[1].cards,1);assert.equal(points[2].cards,0);
  assert.equal(points[0].prime,1);assert.equal(points[1].prime,1,'13 vs13 tied prime beats the third side, so both score');
  s.players[0].captured.push(card('D2'));assert.equal(E.scoreHand(s)[0].prime,1,'missing clubs contributes0; highest numerals total15');
});

test('Cirulla sequences cap low diamonds at six and high diamonds at K-Q-J; the complete suit wins',()=>{
  const r=E.rulesFor('cirulla'),low=['D1','D2','D3','D4','D5','D6','D7'].map(card),high=['D13','D12','D11','D7','D6'].map(card);
  assert.equal(E.scoreSequences(low,r).low,6);assert.equal(E.scoreSequences(high,r).high,5);
  const s=position('cirulla',{hands:[['D7','S2'],['S5']],table:['C7'],captured:[['D1','D2','D3','D4','D5','D6','D11','D12','D13'],[]],scores:[0,100]});
  play(s,capture(s,'D7',[0]));assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,0);assert.equal(s.result.winReason,'completeSuit');
  assert.match(E.scoreHelp(r).find(([label])=>label.startsWith('High '))[1],/maximum 3 cards/);
  assert.match(E.scoreHelp(r).find(([label])=>label.startsWith('Complete '))[1],/immediately/);
});

test('Chkobba exposes only the cutter’s card, supports both choices and uses reversed J/Q values',()=>{
  for(const destination of ['hand','table']){
    const s=E.newMatch(E.rulesFor('chkobba'),seed(4));const opener=s.turn,drawn=s.players[opener].hand[0].id;
    assert.equal(s.table.length,0);assert.equal(s.players.reduce((n,p)=>n+p.hand.length,0),1);
    const before=clone(s),action=E.profileActions(s).find(a=>a.destination===destination);play(s,action);
    const replay=clone(before);play(replay,action);assert.deepEqual(s,replay);
    assert.equal(s.opening,null);assert.equal(s.table.length,4);assert.ok(s.players.every(p=>p.hand.length===3));
    assert.ok(destination==='hand'?s.players[opener].hand.some(c=>c.id===drawn):s.table.some(e=>e.card.id===drawn));assert.equal(E.checkInvariants(s),null);
    assert.deepEqual(E.cardValues(card('S11'),s.rules),[9]);assert.deepEqual(E.cardValues(card('S12'),s.rules),[8]);
  }
});

test('Chkobba Barmīla breaks sevens ties using sixes and ignores unrelated prime values',()=>{
  const s=position('chkobba',{captured:[['S7','H7','S6','H6','D6'],['D7','C7','C6','D1','C1']],stock:[]});
  assert.equal(E.scoreHand(s)[0].prime,1);assert.equal(E.scoreHand(s)[1].prime,0);
});

test('Eléwénjewé uses fixed starting diamonds, final actor residue, card-count scoring and three deals',()=>{
  const s=E.newMatch(E.rulesFor('elewenjewe'),seed(1));assert.deepEqual(s.table.map(e=>e.card.id),['D13','D12','D11','D9']);
  const end=position('elewenjewe',{hands:[['S2'],[]],table:['H13'],stock:[]});play(end,{kind:'trail',cardId:'S2',targetIds:[]});
  assert.equal(end.result.points[0].cardPoints,2);assert.equal(end.players[0].captured.length,2);assert.equal(end.phase,'roundOver');
});

test('Yorùbá captures reject repeated ranks and a direct match combined with a sum',()=>{
  const s=position('elewenjeweYoruba',{hands:[['S10','H3'],['C5']],table:['H10','S7','D3','C4','D4','D2']});
  assert.equal(E.validateAction(s,capture(s,'S10',[0])).ok,true);assert.equal(E.validateAction(s,capture(s,'S10',[1,2])).ok,true);
  assert.equal(E.validateAction(s,capture(s,'S10',[3,4,5])).ok,false);assert.equal(E.validateAction(s,capture(s,'S10',[0,1,2])).ok,false);
});

test('Esun source example has both legal capture totals, remains immutable and cannot be swept with another pile',()=>{
  let s=position('elewenjewe',{hands:[['S2','H5','H10'],['C10','C5']],table:['S3','D5','S6'],overrides:{builds:true,protectedBuilds:true}});
  const build=E.legalBuildOptions(s,'S2',['t0','t1']).find(a=>a.value===10);assert.ok(build);play(s,build);
  const esun=s.table.find(e=>e.protected);assert.ok(esun);
  assert.equal(E.validateAction(s,{kind:'capture',cardId:'C5',targetIds:[esun.id]}).ok,true);
  assert.equal(E.validateAction(s,{kind:'capture',cardId:'C10',targetIds:[esun.id]}).ok,true);
  assert.equal(E.validateAction(s,{kind:'build',cardId:'C5',targetIds:[esun.id],value:10}).ok,false);
  s.table.push({id:'extra',type:'loose',card:card('D10')});assert.equal(E.validateAction(s,{kind:'capture',cardId:'C10',targetIds:[esun.id,'extra']}).ok,false);
  s=position('elewenjeweYoruba',{hands:[['S2','H5','H10'],['C10','C5']],table:['S3','D5'],overrides:{builds:true,protectedBuilds:true}});
  play(s,E.legalBuildOptions(s,'S2',['t0','t1']).find(a=>a.value===10));assert.equal(E.validateAction(s,{kind:'capture',cardId:'C5',targetIds:[s.table[0].id]}).ok,false);
});

test('Esun rank-only face piles retain a distinct capture card and survive public sampling',()=>{
  const s=position('elewenjewe',{hands:[['S12','H12','S2'],['C12','C3']],table:['D12'],overrides:{builds:true,protectedBuilds:true}});
  const move=E.legalBuildOptions(s,'S12',['t0'])[0];assert.ok(move);play(s,move);
  assert.equal(E.checkInvariants(s),null);const world=E.samplePublicPosition(E.publicPosition(s),seed(8));assert.ok(world);assert.equal(E.checkInvariants(world),null);
  assert.equal(E.validateAction(s,{kind:'capture',cardId:'C12',targetIds:[s.table[0].id]}).ok,true);
});

test('Esun generation prunes a crowded table with no possible protected pile',()=>{
  const table=E.makeDeck(E.rulesFor('classic')).filter(c=>c.rank>=8).map(c=>c.id);
  const s=position('elewenjewe',{hands:[['S1','S7'],['H2']],table,overrides:{builds:true,protectedBuilds:true}});
  let visits=0;const actions=[...E.legalActions(s,()=>++visits>5000)];
  assert.ok(visits<5000,'impossible high cards must be pruned before subset enumeration');
  assert.equal(actions.filter(a=>a.kind==='build').length,0);assert.ok(actions.every(a=>E.validateAction(s,a).ok));
});

for(const id of ['elewenjewe','elewenjeweYoruba'])test(id+' Esun toggle completes seeded deals and a full three-deal match',()=>{
  const rules=E.rulesFor(id,{builds:true,protectedBuilds:true});
  const result=E.simulateRules(rules,6,100);assert.equal(result.completed,6,JSON.stringify(result.failures.map(f=>f.reason)));
  const random=seed(42);let state=E.newMatch(rules,random),turns=0;
  while(state.phase!=='gameOver'&&turns++<300){
    if(state.phase==='roundOver'){state=E.nextHand(state,random);continue;}
    const move=E.chooseComputerMove(state,random);play(state,move);assert.equal(E.checkInvariants(state),null);
  }
  assert.equal(state.phase,'gameOver');assert.equal(state.round,3);
});

test('Dominican captures require every direct match but can leave additive groups',()=>{
  const s=position('dominican',{hands:[['S10','H2'],['C3']],table:['D10','C10','H8','H6']});
  assert.equal(E.validateAction(s,capture(s,'S10',[0])).ok,false);assert.equal(E.validateAction(s,capture(s,'S10',[0,1])).ok,true);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S10',targetIds:[]}).ok,false);
  const q=position('dominican',{hands:[['S12','H2'],['C3']],table:['S7','H5','D4']});assert.equal(E.validateAction(q,{kind:'trail',cardId:'S12',targetIds:[]}).ok,true);
});

test('Dominican 19-point side cannot score unrelated cards or sweeps; restricted winner overrides a larger total',()=>{
  const s=position('dominican',{captured:[['S1','H1','C1'],['D10']],stock:[],scores:[19,15]});s.players[0].sweeps=2;E.finishHand(s);assert.equal(s.result.scores[0],19);
  const q=position('dominican',{captured:[['D10'],['S1','H1','C1','D1','S2','S3','S4','S5','S6','S7','S8']],stock:[],scores:[19,20]});q.dominicanEvents=[{side:0,move:1},{side:1,move:2}];E.finishHand(q);assert.equal(q.result.winner,0);
});

test('Haitian source example captures both fourteen groups and rejects a sum-built tripe',()=>{
  const s=position('haitian',{hands:[['S1','H7','S7'],['C5']],table:['D10','C4','D12','D2']});
  assert.equal(E.validateAction(s,capture(s,'S1',[0,1])).ok,false);assert.equal(E.validateAction(s,capture(s,'S1',[0,1,2,3])).ok,true);
  const q=position('haitian',{hands:[['S7','H7','S1'],['C5']],table:['D7']});
  assert.equal(E.validateAction(q,{kind:'build',cardId:'S7',targetIds:['t0'],value:14,mode:'single'}).ok,false);
  const build=E.legalBuildOptions(q,'S7',['t0']).find(a=>a.value===7);assert.ok(build);play(q,build);assert.equal(q.table[0].lockedRank,7);
});

test('Haitian capture bands and optional king/ace bonuses match every boundary',()=>{
  const rules=E.rulesFor('haitian'),deck=E.makeDeck(rules);
  for(const [count,expected] of [[0,0],[26,0],[27,10],[32,10],[33,15],[35,15],[36,20],[39,20],[40,25],[47,25],[48,30],[52,30]]){
    const s=position('haitian',{stock:[]});s.players[0].captured=deck.slice(0,count);assert.equal(E.scoreHand(s)[0].cards,expected,'count '+count);
  }
  const s=position('haitian',{captured:[['S1','H1','C1','D1','S13','H13','C13','D13']],stock:[],overrides:{haitianSetBonus:true}});assert.equal(E.scoreHand(s)[0].haitianSets,20);
});

test('Announced Cassino wins use secured majorities and first valid caller, including Hungarian target11',()=>{
  const s=position('twentyOne',{hands:[['S4'],['D4']],captured:[['D10','S1'],['S2','H1']],stock:[],scores:[18,20]});
  assert.equal(E.claimStatus(s,0).ok,true);play(s,{kind:'claim',playerIndex:0});assert.equal(s.result.winner,0);
  const q=position('classic',{captured:[['S3','S4'],['H2']],overrides:{claimRule:'hungarian',winningScore:11},scores:[10,12]});assert.equal(E.claimStatus(q,0).ok,false,'provisional most cards/spades must not count');
  q.players[0].captured.push(card('S1'));assert.equal(E.claimStatus(q,0).ok,true,'a real ace point qualifies despite the opponent lead');
});

test('A false announced victory loses the two-player game without spending a card',()=>{
  const s=position('twentyOne',{hands:[['S2'],['D2']],scores:[0,0]});const cards=s.players[0].hand.length;play(s,{kind:'claim',playerIndex:0});assert.equal(s.result.winner,1);assert.equal(s.result.wrongClaim,true);assert.equal(s.players[0].hand.length,cards);
});

test('Tablanette jacks clear without bonus; numerical clears score all captured values',()=>{
  let s=position('tablanette',{hands:[['S11','S3'],['C5']],table:['H2','D3']});play(s,capture(s,'S11',[0,1]));assert.equal(E.scoreHand(s)[0].sweeps,0);
  s=position('tablanette',{hands:[['S5','S3'],['C5']],table:['H2','D3']});play(s,capture(s,'S5',[0,1]));assert.equal(E.scoreHand(s)[0].sweeps,10);
  assert.deepEqual(E.cardValues(card('S12'),s.rules),[13]);assert.deepEqual(E.cardValues(card('S13'),s.rules),[14]);
});

test('Žandari jacks sweep, queens remain rank-only and one set is compulsory',()=>{
  const s=position('zandari',{hands:[['S11','S10','S12'],['C5']],table:['H9','D1','C1','C12']});
  assert.equal(E.validateAction(s,capture(s,'S11',[0,1,2,3])).ok,true);assert.equal(E.validateAction(s,capture(s,'S10',[0,1])).ok,true);assert.equal(E.validateAction(s,capture(s,'S10',[0,1,2])).ok,false);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S12',targetIds:[]}).ok,false);
});

test('Snitch’ems published two/six/eight examples distinguish pairing and total choices',()=>{
  const s=position('snitchems',{hands:[['S2','S13'],['C5']],table:['H2','D2','H6','D8']});
  for(const ids of [[0,1],[3],[0,2],[2,3]])assert.equal(E.validateAction(s,capture(s,'S2',ids)).ok,true,ids.join(','));
  assert.equal(E.validateAction(s,capture(s,'S2',[0,1,2,3])).ok,false);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S13',targetIds:[]}).ok,false,'another hand card can capture');
  s.rules.profileCapture='snitchemsPaired';assert.equal(E.validateAction(s,capture(s,'S2',[3])).ok,false);assert.equal(E.validateAction(s,capture(s,'S2',[2,3])).ok,true);
});

test('California multiple-face capture is an independent toggle',()=>{
  const s=position('california',{hands:[['S12','S2'],['C3']],table:['H12','D12']});assert.equal(E.validateAction(s,capture(s,'S12',[0,1])).ok,true);assert.ok(E.captureChoices(s,s.players[0].hand[0]).some(a=>a.targetIds.length===2));
  s.rules.allMatchingFaces=false;assert.equal(E.validateAction(s,capture(s,'S12',[0,1])).ok,false);
});

test('Diamond uses a numeral-only40 deck and scores each complete seven/six/ace set',()=>{
  const r=E.rulesFor('diamond');assert.equal(E.makeDeck(r).length,40);assert.equal(E.makeDeck(r).some(c=>c.rank>10),false);
  const s=position('diamond',{captured:[['S7','H7','C7','D7','S6','H6','C6','D6'],[]],stock:[]});assert.equal(E.scoreHand(s)[0].rankSets,4);assert.equal(E.scoreHand(s)[0].big,1);
  const p=position('diamond',{hands:[['S5','S9'],['C3']],table:['H3','D2']});
  assert.equal(E.validateAction(p,{kind:'trail',cardId:'S5',targetIds:[]}).ok,false);assert.equal(E.validateAction(p,capture(p,'S5',[0,1])).ok,true);
});

test('Spathi published multi-group captures and26–26 split scoring are supported',()=>{
  const s=position('spathi',{hands:[['S10','S13'],['C5']],table:['H4','D6','H3','D7']});assert.equal(E.validateAction(s,capture(s,'S10',[0,1,2,3])).ok,true);
  assert.equal(E.validateAction(s,{kind:'trail',cardId:'S10',targetIds:[]}).ok,false);
  const deck=E.makeDeck(s.rules);s.players[0].captured=deck.slice(0,26);s.players[1].captured=deck.slice(26);assert.deepEqual(E.scoreHand(s).map(p=>p.cards),[1,1]);
});

test('Callabra deals only11/14 active cards and ends on the first clear majority or exhausted hand',()=>{
  for(const playerCount of [2,3]){const s=E.newMatch(E.rulesFor('callabra',{playerCount}),seed(4));assert.equal(s.stock.length,0);assert.equal(s.table.length,5);assert.equal(s.unclaimed.length,52-(3*playerCount+5));assert.equal(E.checkInvariants(s),null);}
  const s=position('callabra',{hands:[['S5','S9'],['C5','C6']],table:['H5'],captured:[['S1','H1','D1','C1'],[]],stock:[]});play(s,capture(s,'S5',[0]));assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,0);
  const p=position('callabra',{hands:[['S5','S9'],['C5','C6']],table:['H5','D13'],stock:[]});assert.equal(E.validateAction(p,{kind:'trail',cardId:'S5',targetIds:[]}).ok,false);
});

test('Bella Donna card points and red/black fixxa/sweep awards include the capturing card',()=>{
  const s=position('bellaDonna',{hands:[['S5','S2'],['D4']],table:['D5']});s.previousPlay={kind:'trail',playerIndex:1,rank:5,cardId:'D5'};play(s,capture(s,'S5',[0]));
  const p=E.scoreHand(s)[0];assert.equal(p.cardPoints,1);assert.equal(p.profilePoints,3);assert.equal(p.sweeps,3);assert.equal(p.total,7);
});

test('Tuxedo orange counts table colours only, can be passed to an opponent, and resumes exactly once',()=>{
  const s=position('tuxedo',{hands:[['S5','C3'],['S4']],table:['H2','D3']});play(s,capture(s,'S5',[0,1]));
  assert.ok(s.orangeWindow);assert.equal(s.turn,0);assert.equal(E.validateAction(s,{kind:'trail',cardId:'C3',targetIds:[]}).ok,false);
  const snapshot=clone(s);play(s,E.profileActions(s).find(a=>a.kind==='orangePass'));assert.equal(s.turn,1);play(s,E.profileActions(s).find(a=>a.kind==='orangeClaim'));
  assert.equal(s.orangeWindow,null);assert.equal(s.turn,1);assert.equal(s.players[1].profilePoints,10);assert.equal(s.moveNumber,snapshot.moveNumber);
  const q=position('tuxedo',{hands:[['H5','C3'],['S4']],table:['D5']});play(q,capture(q,'H5',[0]));assert.equal(q.orangeWindow,null,'played red is not a red table card');
});

test('Tuxedo final remainder goes to the table and big sweep uses four table cards',()=>{
  const s=position('tuxedo',{hands:[['S10','C3'],['H4']],table:['H1','C2','D3','S4']});play(s,capture(s,'S10',[0,1,2,3]));assert.equal(E.scoreHand(s)[0].sweeps,10);
  const q=position('tuxedo',{hands:[['S6','C3'],['S4']],table:['H1','C2','D3']});play(q,capture(q,'S6',[0,1,2]));assert.equal(E.scoreHand(q)[0].sweeps,5);
  const run=E.simulateRules(E.rulesFor('tuxedo',{playerCount:5}),3,23);assert.equal(run.completed,3,JSON.stringify(run.failures.map(f=>f.reason)));
});

test('Tuxedo awards an earlier capture/sweep win before an orange window; false orange costs ten',()=>{
  const s=position('tuxedo',{hands:[['S2'],['S7','C3']],table:['H3','D4'],scores:[95,95],turn:1});
  play(s,capture(s,'S7',[0,1]));assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,1);assert.equal(s.orangeWindow,null);assert.equal(s.result.scores[1],100);
  const q=position('tuxedo',{hands:[['S2','C3'],['S4']],table:['H6']});
  const before=clone(q);play(q,{kind:'orangeClaim',playerIndex:0,targetIds:[]});
  assert.equal(q.players[0].profilePoints,-10);assert.deepEqual(q.players[0].hand,before.players[0].hand);assert.equal(q.turn,before.turn);assert.equal(q.moveNumber,before.moveNumber);
  assert.equal(E.profileActions(q).some(a=>a.kind==='orangeClaim'),false,'AI legal choices do not offer a knowingly false call');
});

test('Papillon compulsory whole-hand spread pays the pool and exposes aces with transfer',()=>{
  const s=position('papillon',{hands:[['S1','S12','S13'],['C2'],['C3']],table:['D5'],stock:['C4']});s.profilePool=60;
  const action=E.profileActions(s).find(a=>a.kind==='spreadHand');assert.ok(action);play(s,action);
  assert.equal(s.players[0].hand.length,0);assert.equal(s.table.length,4);assert.equal(s.profilePool,63);assert.deepEqual(s.players.map(p=>p.profilePoints),[-1,-1,-1]);
});

test('Papillon triple hand, ace payments, sauterelle and petit papillon are cumulative',()=>{
  const s=position('papillon',{hands:[['S1','H1','C1'],['C2'],['C3']],table:['D1'],stock:['C4']});
  const action=E.profileActions(s).find(a=>a.kind==='papillonTriple');assert.ok(action);play(s,action);
  assert.deepEqual(s.players.map(p=>p.profilePoints),[12,-6,-6]);assert.equal(s.papillonForcedSpread,2);assert.equal(s.players[0].captured.length,4);
});

test('Papillon final winners use dealer precedence, take residue and receive the entire pool',()=>{
  const s=position('papillon',{hands:[[],[],[]],table:['H4'],captured:[['S2'],['D2'],['C2']],stock:[]});s.dealer=1;s.papillonCandidates=[0,1,2];s.profilePool=63;s.round=3;E.finishHand(s);
  assert.equal(s.result.papillon.dealWinner,1);assert.equal(s.result.papillon.pool,0);assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,1);assert.ok(s.players[1].captured.some(c=>c.id==='H4'));
});

test('Two-player Seep reserves the second12-card hands and completes the same bid obligations',()=>{
  const s=E.newMatch(E.rulesFor('seepTwoPlayer'),seed(5));assert.equal(s.players.length,2);play(s,E.legalSeepBids(s)[0]);play(s,E.quickLegalMove(s));
  assert.equal(s.stock.length,24);assert.deepEqual(s.players.map(p=>p.hand.length).sort((a,b)=>a-b),[11,12]);assert.equal(E.checkInvariants(s),null);
  let turns=0;while(s.stock.length&&turns++<40)play(s,E.chooseComputerMove(s,seed(turns)));assert.equal(s.stock.length,0);assert.deepEqual(s.players.map(p=>p.hand.length),[12,12]);
});

test('Thirty-point Seep rejects its two forbidden opening point cards and scores Satthi60',()=>{
  const rules=E.rulesFor('seepThirty');assert.equal(E.makeDeck(rules).reduce((n,c)=>n+E.seepCardPoints(c,rules),0),26);
  for(let n=1;n<=15;n++){const s=E.newMatch(rules,seed(n));assert.equal(s.hiddenTable.some(e=>['D10','S9'].includes(e.card.id)),false);}
  const s=position('seepThirty',{hands:[[],[],[],[]],stock:[]});s.players[0].captured=E.makeDeck(rules);const points=E.scoreHand(s)[0];assert.equal(points.cardPoints,26);assert.equal(points.cards,4);assert.equal(points.satthi,30);assert.equal(points.total,60);
});

test('Thirty-point Seep has full-value opening sweeps and no nine-point minimum loss',()=>{
  const s=position('seepThirty',{hands:[['S9','S10'],['H13'],['C13'],['D13']],table:['S1','H1','C2','D5']});s.moveNumber=0;
  play(s,capture(s,'S9',[0,1,2,3]));assert.equal(E.scoreHand(s)[0].sweeps,9);
  const q=position('seepThirty',{hands:[[],[],[],[]],stock:[]});
  q.players[0].captured=[card('S1')];q.players[1].captured=E.makeDeck(q.rules).filter(c=>c.id!=='S1');q.seepLead=0;
  const r=clone(q);E.finishHand(q);assert.equal(q.phase,'roundOver');assert.equal(q.result.seep.lead,-28);
  r.seepLead=-2;E.finishHand(r);assert.equal(r.phase,'gameOver');assert.equal(r.result.winner,1);assert.equal(r.result.seep.reason,'lead');
});

test('Rule conflicts identify every participating option for the red tab warnings',()=>{
  for(const [overrides,keys] of [
    [{handDeclaration:'chorizo',handSize:4},['handDeclaration','handSize']],
    [{profileCapture:'snitchems',builds:true},['profileCapture','builds']],
    [{protectedBuilds:true,builds:false},['protectedBuilds','builds']],
    [{distinctCaptureRanks:true,allMatchingFaces:true},['distinctCaptureRanks','allMatchingFaces']],
    [{endgameRule:'dominican',winningScore:30},['endgameRule','winningScore']]]){
    const v=E.validateRules(E.rulesFor('classic',overrides));assert.equal(v.playable,false);assert.ok(v.issues.some(i=>keys.every(key=>i.keys.includes(key))),JSON.stringify(v.issues));
  }
});

for(const id of ['dominican','haitian','diamond','twentyOne','tablanette','elewenjewe','elewenjeweYoruba','spathi','chkobba','cirulla','cirullone','chorizo','baciga','zandari','bellaDonna','snitchems','california','callabra','papillon','tuxedo','seepTwoPlayer','seepThirty'])test(id+' completes seeded deals, save/undo round trips, public sampling and a real match',()=>{
  const r=E.simulateRules(E.rulesFor(id),4,71);assert.equal(r.completed,4,JSON.stringify(r.failures.map(f=>f.reason)));
  const random=seed(900);let s=E.newMatch(E.rulesFor(id,{difficulty:'thoughtful'}),random),actions=0;
  while(s.phase!=='gameOver'&&actions++<9000){
    assert.equal(E.checkInvariants(s),null,id+' invariant');
    if(s.phase==='roundOver'){s=E.nextHand(s,random);continue;}
    const before=clone(s),move=E.chooseComputerMove(s,random);assert.equal(E.validateAction(s,move).ok,true);
    if(actions%19===0){const view=E.publicPosition(s),world=E.samplePublicPosition(view,seed(actions));assert.ok(world,id+' sampled');assert.equal(E.checkInvariants(world),null,id+' sampled invariant');}
    play(s,move);
    if(actions%23===0){const replay=clone(before);play(replay,move);assert.deepEqual(replay,s,id+' deterministic undo/replay');}
  }
  assert.equal(s.phase,'gameOver',id+' match deadline');assert.equal(E.checkInvariants(s),null);assert.ok(s.result);
});
