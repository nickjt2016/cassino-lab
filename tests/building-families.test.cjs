const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine.js');
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function position(profile,{hands=[],table=[],builds=[],captured=[],overrides={},turn=0,deal=1}={}){
  const state=E.newMatch(E.rulesFor(profile,overrides),rng(31)),pack=E.makeDeck(state.rules),used=new Set();
  const get=id=>{assert(!used.has(id),'duplicate fixture card '+id);used.add(id);const c=pack.find(c=>c.id===id);assert(c,'missing fixture card '+id);return c;};
  state.players.forEach((p,i)=>{p.hand=(hands[i]||[]).map(get);p.captured=(captured[i]||[]).map(get);p.sweeps=0;p.captureBonuses={sameSuit:0,largeCapture:0,previousCard:0,identical:0,sweepSetup:0};});
  state.table=table.map((id,i)=>({id:'t'+i,type:'loose',card:get(id)}));
  state.table.push(...builds.map((b,i)=>({id:'b'+i,type:'build',value:b.value,owner:b.owner,groups:b.groups.map(g=>g.map(get))})));
  state.stock=pack.filter(c=>!used.has(c.id));state.setAside=[];state.unclaimed=[];state.turn=turn;state.dealNumber=deal;state.lastCapture=null;state.lastActor=null;state.buildSignals=[];state.buildingTurn=null;state.pluckUsed=state.players.map(()=>false);state.nextId=100;state.moveNumber=0;
  return state;
}
const cap=(id,...targetIds)=>({kind:'capture',cardId:id,targetIds});
const trail=id=>({kind:'trail',cardId:id,targetIds:[]});
const build=(id,value,...targetIds)=>({kind:'build',cardId:id,value,targetIds});
const tableBuild=(value,...targetIds)=>({kind:'tableBuild',value,targetIds});
const end={kind:'endTurn',targetIds:[]};
function apply(state,move){const result=E.applyAction(state,move);assert(result.ok,result.reason);assert.equal(E.checkInvariants(state),null);return result;}
const actionKey=m=>JSON.stringify([m.kind,m.cardIds||[m.cardId],m.value,[...(m.targetIds||[])].sort(),m.pilePlayers]);

// Every case below exercises published move examples or a material invariant;
// baseline-source URLs and account choices are recorded in the companion doc.
test('two packs create 104 distinct physical instances with stable printed keys and per-copy scoring',()=>{
  const r=E.rulesFor('mulle'),deck=E.makeDeck(r);assert.equal(deck.length,104);assert.equal(new Set(deck.map(c=>c.id)).size,104);
  assert.equal(E.cardKey(deck.find(c=>c.id==='D10@2')),'D10');assert.equal(E.cardKey(deck.find(c=>c.id==='D10')),'D10');
  const s=position('mulle',{hands:[['H3'],['D3']],captured:[['D10','D10@2','S2','S2@2','S1','S1@2']]});
  const points=E.scoreHand(s)[0];assert.equal(points.big,4);assert.equal(points.little,2);assert.equal(points.aces,2);
  const custom={...r,customizeCardPoints:true,cardPointOverrides:{D10:7}};assert.equal(E.cardPoints(deck.find(c=>c.id==='D10@2'),custom),7);
  assert.equal(E.validateRules({...r,deckMode:'custom',deckCards:['S1','H1','D1','C1','S2','H2'],initialTableSize:0,handSize:3}).playable,true);
});

test('Sassersson Mulle requires identical-only capture and handles its unequal last batch',()=>{
  const one=position('mulle',{hands:[['C9@2','S3'],['D3']],table:['C9','H4','D5']});
  apply(one,cap('C9@2','t0'));assert.equal(one.players[0].captureBonuses.identical,5);
  const many=position('mulle',{hands:[['C9@2','S3'],['D3']],table:['C9','H4','D5']});
  apply(many,cap('C9@2','t0','t1','t2'));assert.equal(many.players[0].captureBonuses.identical,0);
  const s=E.newMatch(E.rulesFor('mulle'),rng(98));let unequal=false;
  for(let n=0;s.phase==='playing'&&n<110;n++){apply(s,E.chooseComputerMove(s,rng(n+55)));if(!s.stock.length&&s.players[0].hand.length!==s.players[1].hand.length)unequal=true;}
  assert(unequal);assert.notEqual(s.phase,'playing');
});

test('Glimne contextual values distinguish a played card from the same printed table card',()=>{
  const s=position('mulleGlimne',{hands:[['H1@2','S2@2','D10@2','S3'],['D3']],table:['H1','H13','S2','D10','C6']});
  assert.deepEqual(E.cardValues(s.players[0].hand[0],s.rules,'hand'),[14]);assert.deepEqual(E.cardValues(s.table[0].card,s.rules,'table'),[1]);
  assert.equal(E.validateAction(s,cap('H1@2','t0')).ok,false);assert.equal(E.validateAction(s,cap('H1@2','t0','t1')).ok,true);
  assert.equal(E.validateAction(s,cap('S2@2','t2')).ok,false);assert.equal(E.validateAction(s,cap('S2@2','t1','t2')).ok,true);
  assert.equal(E.validateAction(s,cap('D10@2','t3','t4')).ok,true);
  apply(s,cap('H1@2','t0','t1'));assert.equal(s.players[0].captureBonuses.identical,14);
  const s2=position('mulleGlimne',{hands:[['D10@2','S3'],['D3']],table:['D10','C6']});apply(s2,cap('D10@2','t0','t1'));assert.equal(s2.players[0].captureBonuses.identical,16);
});

test('contextual builds use table aces as 1 and a played ace as 14, then retain the declared total',()=>{
  const s=position('mulleGlimne',{hands:[['D2','S3','D10'],['C3']],table:['H1','H2']});
  assert.equal(E.validateAction(s,build('D2',3,'t0')).ok,true);assert.equal(E.validateAction(s,build('D2',16,'t0')).ok,false);
  const a=position('mulleGlimne',{hands:[['H1','D10','S3'],['C3']],table:['H2']});
  apply(a,build('H1',16,'t0'));assert.equal(a.table[0].value,16);assert.equal(a.table[0].groups[0].length,2);
});

test('Zwicker deck has three distinguishable jokers and its scoring deck totals 27 before majority/zwicks',()=>{
  const r=E.rulesFor('zwicker'),deck=E.makeDeck(r),j=deck.filter(c=>c.suit==='X');
  assert.equal(deck.length,55);assert.deepEqual(j.map(c=>E.cardValues(c,r)),[[15],[20],[25]]);assert.deepEqual(j.map(E.cardKey),['X1','X2','X3']);assert.deepEqual(j.map(c=>E.cardPoints(c,r)),[5,6,7]);
  assert.deepEqual(E.cardValues(deck.find(c=>c.id==='S11'),r),[2,12]);assert.deepEqual(E.cardValues(deck.find(c=>c.id==='S12'),r),[3,13]);assert.deepEqual(E.cardValues(deck.find(c=>c.id==='S13'),r),[4,14]);
  assert.equal(deck.reduce((n,c)=>n+E.cardPoints(c,r),0),27);
  assert.equal(E.validateRules({...r,customizeCardValues:true,cardValueOverrides:{X3:[25]}}).playable,true);
});

test('Zwicker mutable piles permit addition, subtraction, equality, but never merging separate table piles',()=>{
  const s=position('zwicker',{hands:[['H2','H7','H1','S11'],['D3'],['D4'],['D5']],table:['C9','S6']});
  for(const v of [7,11])assert.equal(E.validateAction(s,build('H2',v,'t0')).ok,true);
  assert.equal(E.validateAction(s,build('H1',10,'t0')).ok,false);
  assert.equal(E.validateAction(s,build('H2',7,'t0','t1')).ok,false);
  const eq=position('zwicker',{hands:[['H10','D10','H2','S11'],['D3'],['D4'],['D5']],table:['C10']});
  apply(eq,build('H10',10,'t0'));const pile=eq.table[0];assert.equal(pile.groups.length,1);eq.turn=0;
  apply(eq,build('H2',12,pile.id));assert.equal(eq.table[0].value,12);assert.equal(eq.table[0].groups[0].length,3);
  const capture=position('zwicker',{hands:[['H12'],['D3'],['D4'],['D5']],table:['C4'],builds:[{value:9,owner:1,groups:[['S5','S4']]}]});
  capture.players[1].hand.push(capture.stock.splice(capture.stock.findIndex(c=>c.id==='D9'),1)[0]);
  assert.equal(E.validateAction(capture,cap('H12','b0','t0')).ok,true);
});

test('Zwicker builds for a publicly signalled partner, never through private hand inspection',()=>{
  const s=position('zwicker',{hands:[['H11','S5'],['D3'],['H12','S12'],['D5']],table:['X3']});
  assert.equal(E.validateAction(s,build('H11',13,'t0')).ok,false);
  s.buildSignals=[{player:2,value:13,released:false}];
  const check=E.validateAction(s,build('H11',13,'t0'));assert.equal(check.ok,true);assert.equal(check.build.owner,2);
  assert(E.legalBuildOptions(s,'H11',['t0']).some(m=>m.value===13&&m.label.includes('CPU 2')));
  apply(s,build('H11',13,'t0'));
  const sample=E.samplePublicPosition(E.publicPosition(s),rng(4));assert(sample);assert.equal(E.checkInvariants(sample),null);
});

test('one Zwicker reserve can capture several separate mutable piles of its value',()=>{
  const s=position('zwicker',{hands:[['H12','S5'],['D3'],['D4'],['D5']],builds:[{value:13,owner:0,groups:[['S9','C4']]},{value:13,owner:0,groups:[['S8','C5']]}]});
  assert.equal(E.checkInvariants(s),null);assert.equal(E.validateAction(s,cap('H12','b0','b1')).ok,true);
  s.turn=1;assert(E.samplePublicPosition(E.publicPosition(s),rng(5)));
});

test('Zwicker successive batches are exactly 4, 4 and 5, with conserved snapshots',()=>{
  const s=E.newMatch(E.rulesFor('zwicker'),rng(36)),deals=new Map([[1,s.players.map(p=>p.hand.length)]]);
  for(let n=0;s.phase==='playing'&&n<65;n++){const before=s.dealNumber;apply(s,E.chooseComputerMove(s,rng(n+33)));if(s.dealNumber!==before)deals.set(s.dealNumber,s.players.map(p=>p.hand.length));}
  assert.deepEqual([...deals.values()],[[4,4,4,4],[4,4,4,4],[5,5,5,5]]);assert.notEqual(s.phase,'playing');
  assert.equal(s.result.points.reduce((n,p)=>n+p.total,0),30+s.players.reduce((n,p)=>n+p.sweeps,0));
});

test('Kirchner captures sum several hand cards, including the published 24-point example',()=>{
  const s=position('hungarian',{hands:[['H11','H12','H1'],['D2','D3','D5']],table:['C4','C7','C13']});
  const move={kind:'capture',cardId:'H11',cardIds:['H11','H12','H1'],targetIds:['t0','t1','t2']};
  assert.equal(E.validateAction(s,move).ok,true);assert(E.buildingFamilyActions(s,move.cardIds,move.targetIds).some(m=>actionKey(m)===actionKey(move)));
  assert([...E.legalActions(s)].some(m=>actionKey(m)===actionKey(move)));
  apply(s,move);assert.equal(s.players[0].hand.length,0);assert.equal(s.players[0].captured.length,6);assert.equal(s.turn,1);assert.equal(s.players[0].sweeps,1);
  const q=position('hungarian',{hands:[['H9','H3','H6'],['D2']],table:['S12']});assert.equal(E.validateAction(q,{kind:'capture',cardIds:['H9','H3'],targetIds:['t0']}).ok,true);
});

test('multi-card actions reject duplicate physical cards, multi-card trails and incompatible capture policies',()=>{
  const s=position('hungarian',{hands:[['H9','H3','H6'],['D2']],table:['S12']});
  assert.equal(E.validateAction(s,{kind:'capture',cardIds:['H6','H6'],targetIds:['t0']}).ok,false);
  assert.equal(E.validateAction(s,{kind:'trail',cardIds:['H9','H3'],targetIds:[]}).ok,false);
  for(const change of [{directPriority:true},{forcedCapture:'all'},{captureExtent:'maximal'},{cardPowers:'aceSweep'},{actionsPerTurn:'multiple'}]){
    const v=E.validateRules({...s.rules,...change});assert.equal(v.playable,false,JSON.stringify(change));assert(v.issues.some(i=>i.keys.includes('multiHandCapture')||i.keys.includes('handCardsPerTurn')));
  }
});

test('Krypkasino requires a sweep whenever any held card can clear, while a chosen noncapturing card may otherwise creep',()=>{
  const forced=position('krypkasino',{hands:[['H9','H5'],['D3']],table:['S1','C8']});
  assert.equal(E.validateAction(forced,trail('H5')).ok,false);assert.equal(E.validateAction(forced,cap('H9','t0','t1')).ok,true);
  const creep=position('krypkasino',{hands:[['H8','H6'],['D3']],table:['S8','C9','D11']});
  assert.equal(E.validateAction(creep,trail('H6')).ok,true);assert.equal(E.validateAction(creep,trail('H8')).ok,false);assert.equal(E.validateAction(creep,cap('H8','t0')).ok,true);
});

test('Krypkasino allows any maximal capture partition, without demanding the largest cardinality',()=>{
  const s=position('krypkasino',{hands:[['H1','H6'],['D3']],table:['S2','S3','S4','S5','S8','S10']});
  assert.equal(E.validateAction(s,cap('H1','t2','t5')).ok,true);
  assert.equal(E.validateAction(s,cap('H1','t0','t1','t2','t3')).ok,true);
  assert.equal(E.validateAction(s,cap('H1','t2')).ok,false);
});

test('Krypkasino identical single-card sweep doubles both the penalty and setter credit',()=>{
  const s=position('krypkasino',{hands:[['S5@2','D5'],['C3']],table:['S5']});s.lastActor=1;
  assert.equal(E.validateAction(s,cap('D5','t0')).ok,true);apply(s,cap('S5@2','t0'));
  assert.equal(s.players[0].sweeps,2);assert.equal(s.players[1].captureBonuses.sweepSetup,-10);
  const scores=E.scoreHand(s);assert.equal(scores[0].sweeps,10);assert.equal(scores[1].sweepSetup,-10);
});

test('Krypkasino court removal, public inference and final residue retain every physical card',()=>{
  const s=position('krypkasino',{hands:[['H4'],[]],table:['S11','H12','S6','C10']});s.lastCapture=1;
  apply(s,trail('H4'));assert.deepEqual(s.setAside.map(c=>c.id).sort(),['H12','S11']);assert(!s.table.some(e=>e.card.rank>=11));
  const view=E.publicPosition(s),copy=E.samplePublicPosition(view,rng(19));assert(copy);assert.equal(E.checkInvariants(copy),null);assert.deepEqual(copy.setAside,s.setAside);
  // Finish a complete physical position: all other cards are already captured.
  for(const p of s.players){p.captured.push(...p.hand);p.hand=[];}s.players[0].captured.push(...s.stock);s.stock=[];
  E.finishHand(s);assert.equal(E.checkInvariants(s),null);assert(s.players[1].captured.some(c=>c.id==='S11'));assert.equal(s.setAside.length,0);
  assert.equal(s.result.points.reduce((n,p)=>n+p.total,0),42);
});

test('lowest-score mode changes terminal winner and AI evaluation direction',()=>{
  const s=E.newMatch(E.rulesFor('krypkasino',{matchDeals:1}),rng(7));
  const deck=E.makeDeck(s.rules);s.stock=[];s.table=[];s.setAside=[];s.players.forEach(p=>{p.hand=[];p.captured=[];p.sweeps=0;});
  s.players[0].captured=deck.filter(c=>E.cardPoints(c,s.rules)===0);s.players[1].captured=deck.filter(c=>E.cardPoints(c,s.rules)!==0);E.finishHand(s);
  assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,0);assert.equal(s.result.scores[0],0);assert.equal(s.result.scores[1],42);assert(E.strategicValue(s,0)>0);
  assert.equal(E.validateRules({...s.rules,matchDeals:0}).playable,false);
});

test('Swazi table-only creation and raised ownership use an actual reserve and one hand card',()=>{
  const s=position('african',{hands:[['H10','H3'],['D2'],['D3'],['D4']],table:['S5','S3','S2']});
  apply(s,tableBuild(10,'t0','t1','t2'));assert.equal(s.players[0].hand.length,2);assert.equal(s.turn,0);assert.equal(E.validateAction(s,end).ok,false);
  const raised=position('african',{hands:[['H2','H11'],['D9'],['D3'],['D4']],builds:[{value:9,owner:1,groups:[['S5','S4']]}]});
  apply(raised,build('H2',11,'b0'));assert.equal(raised.table[0].owner,0);assert.equal(raised.table[0].value,11);assert.equal(raised.turn,0);assert.equal(E.validateAction(raised,trail('H11')).ok,false);apply(raised,end);assert.equal(raised.turn,3);
  const own=position('african',{hands:[['H2','H11','H9'],['D3'],['D4'],['D5']],builds:[{value:9,owner:0,groups:[['S5','S4']]}]});assert.equal(E.validateAction(own,build('H2',11,'b0')).ok,false);
});

test('Swazi sequential exposed-top augmentation follows the published 9 + (4+5), then (7+2) example',()=>{
  const s=position('african',{hands:[['H9','H3'],['D3'],['D4'],['D5']],table:['S9','S7','S4'],captured:[[],['C2','C5']]});
  const first={kind:'pileBuild',targetIds:['t0','t2'],value:9,pilePlayers:[1]};apply(s,first);let base=s.table.find(e=>e.type==='build');assert.equal(s.players[1].captured.at(-1).id,'C2');assert.equal(base.groups.length,2);
  apply(s,{kind:'pileBuild',targetIds:[base.id,'t1'],value:9,pilePlayers:[1]});base=s.table.find(e=>e.type==='build');assert.equal(base.groups.length,3);assert.equal(s.players[1].captured.length,0);
  apply(s,cap('H9',base.id));assert.equal(s.players[0].captured.at(-1).id,'H9');assert.equal(s.players[0].captured.length,6);apply(s,end);
});

test('Swazi never borrows a buried or friendly captured card and requires an existing valid base',()=>{
  const s=position('african',{hands:[['H9','H3'],['D3'],['D4'],['D5']],table:['S9','S2'],captured:[['C5'],['C2','H5']]});
  assert.equal(E.validateAction(s,{kind:'pileBuild',targetIds:['t0','t1'],value:9,pilePlayers:[1]}).ok,false);
  assert.equal(E.validateAction(s,{kind:'pileBuild',targetIds:['t0','t1'],value:9,pilePlayers:[1,1]}).ok,false);
  assert.equal(E.validateAction(s,{kind:'pileBuild',targetIds:['t0'],value:9,pilePlayers:[0]}).ok,false);
  const noBase=position('african',{hands:[['H9','H3'],['D3'],['D4'],['D5']],table:['S4'],captured:[[],['C5']]});assert.equal(E.validateAction(noBase,{kind:'pileBuild',targetIds:['t0'],value:9,pilePlayers:[1]}).ok,false);
  assert.equal(E.validateAction(s,{kind:'pileCapture',cardId:'H9',targetIds:['t1'],pilePlayers:[1]}).ok,false);
});

test('Swazi an opposing build augmented without a hand card must be captured in the same turn',()=>{
  const s=position('african',{hands:[['H9','H3'],['D9'],['D4'],['D5']],table:['S7','S2'],builds:[{value:9,owner:1,groups:[['S5','S4']]}]});
  apply(s,tableBuild(9,'b0','t0','t1'));const base=s.table[0];assert.equal(base.owner,1);assert(s.buildingTurn.pendingCaptureIds.includes(base.id));
  assert.equal(E.validateAction(s,trail('H3')).ok,false);assert.equal(E.validateAction(s,end).ok,false);
  apply(s,cap('H9',base.id));apply(s,end);assert.equal(s.turn,3);
});

test('Swazi opponents insist on available augmentation, and the first two-player batch restricts drifting',()=>{
  const s=position('african',{hands:[['H9','H3'],['D3'],['D4'],['D5']],table:['S7','S2'],builds:[{value:9,owner:0,groups:[['S5','S4']]}]});
  apply(s,trail('H3'));assert.equal(E.validateAction(s,end).ok,false);apply(s,tableBuild(9,'b0','t0','t1'));apply(s,end);
  const two=position('african',{overrides:{playerCount:2},hands:[['H9','H3'],['D3']],table:['S7'],builds:[{value:9,owner:0,groups:[['S5','S4']]}]});
  assert.equal(E.validateAction(two,trail('H3')).ok,false);two.dealNumber=2;assert.equal(E.validateAction(two,trail('H3')).ok,true);
});

test('Swazi partnership captures share a stack and sampled opponents reveal only the current top',()=>{
  const s=position('african',{hands:[['H3'],['D3'],['H5','H6'],['D5']],table:['S5'],captured:[['S2'],['S1','C2','C4']],turn:2});
  apply(s,cap('H5','t0'));assert.equal(s.players[0].captured.at(-1).id,'H5');assert.equal(s.players[2].captured.length,0);
  const view1=E.publicPosition(s);s.players[1].captured=[s.players[1].captured[1],s.players[1].captured[0],s.players[1].captured[2]];const view2=E.publicPosition(s);assert.deepEqual(view1,view2);
  const sample=E.samplePublicPosition(view1,rng(87));assert(sample);assert.equal(sample.players[1].captured.at(-1).id,'C4');assert.equal(E.checkInvariants(sample),null);
});

test('South African captures and build borrowing implement all three published eight-build options',()=>{
  const options=()=>position('southAfrican',{hands:[['H7','H8','D8'],['C3']],table:['S7'],captured:[[],['H1']],builds:[{value:8,owner:0,groups:[['S4','C4']]}]});
  const a=options();apply(a,{kind:'pileBuild',cardId:'H7',targetIds:['b0'],value:8,pilePlayers:[1]});assert.equal(a.table.find(e=>e.type==='build').groups.length,2);
  const b=options();apply(b,build('H8',8,'b0'));assert.equal(b.table.find(e=>e.type==='build').groups.length,2);
  const c=options();apply(c,{kind:'pileCapture',cardId:'H8',targetIds:['b0','t0'],pilePlayers:[1]});assert.equal(c.players[0].captured.at(-1).id,'H1');assert.equal(c.players[0].captured.length,5);assert.equal(c.players[1].captured.length,0);
  const bad=options();assert.equal(E.validateAction(bad,{kind:'pileBuild',targetIds:['b0','t0'],value:8,pilePlayers:[1]}).ok,false);assert.equal(E.validateAction(bad,trail('H7')).ok,false);bad.dealNumber=2;assert.equal(E.validateAction(bad,trail('H7')).ok,true);
});

test('South African scoring gives each five-spade holder a point and tied card leaders a point',()=>{
  const s=position('southAfrican',{hands:[['H3'],['D3']],captured:[['S1','S2','S3','S4','S5'],['S6','S7','S8','S9','S10']]});
  const score=E.scoreHand(s);assert.deepEqual(score.map(p=>p.cards),[1,1]);assert.deepEqual(score.map(p=>p.spades),[1,1]);
  s.phase='roundOver';s.result={points:[{total:9},{total:2}]};s.players[0].score=9;s.players[1].score=2;
  const next=E.nextHand(s,rng(8));assert.equal(next.turn,1);
});

test('Pluck acts once per batch before or after a normal play and never changes last capture',()=>{
  const s=position('pluck',{hands:[['H8','H9'],['D3']],table:['S4','C5','D10','S2','S1']});s.lastCapture=1;
  apply(s,{kind:'pluck',targetIds:['t0']});assert.equal(s.turn,0);assert.equal(s.players[0].hand.length,2);assert.equal(s.lastCapture,1);assert.equal(E.validateAction(s,{kind:'pluck',targetIds:['t1']}).ok,false);
  apply(s,trail('H8'));assert.equal(s.turn,0);assert.equal(E.validateAction(s,trail('H9')).ok,false);apply(s,end);assert.equal(s.turn,1);
  for(const id of ['t2','t3','t4']){const p=position('pluck',{hands:[['H8'],['D3']],table:['S4','C5','D10','S2','S1']});assert.equal(E.validateAction(p,{kind:'pluck',targetIds:[id]}).ok,false);}
  const one=position('pluck',{hands:[['H8'],['D3']],table:['S4']});assert.equal(E.validateAction(one,{kind:'pluck',targetIds:['t0']}).ok,false);
  const after=position('pluck',{hands:[['H8','H9'],['D3']],table:['S4','C5']});apply(after,trail('H8'));const just=after.table.find(e=>e.card?.id==='H8');assert.equal(E.validateAction(after,{kind:'pluck',targetIds:[just.id]}).ok,false);apply(after,{kind:'pluck',targetIds:['t0']});apply(after,end);
});

test('Pluck allowance resets only when the next batch is dealt',()=>{
  const s=position('pluck',{hands:[['H8'],[]],table:['S4','C5']});apply(s,{kind:'pluck',targetIds:['t0']});apply(s,trail('H8'));assert.equal(s.pluckUsed[0],true);apply(s,end);assert.equal(s.dealNumber,2);assert.deepEqual(s.pluckUsed,[false,false]);
});

test('extension rule conflicts name the implicated controls and do not silently coerce edited rules',()=>{
  const cases=[['classic',{packCount:3},'packCount'],['mulle',{packCount:1},'identicalCaptureBonus'],['zwicker',{handSize:5},'dealSchedule'],['classic',{tableOnlyBuild:true},'actionsPerTurn'],['classic',{pileAccess:'build'},'africanRules'],['african',{mutableBuilds:true},'africanRules'],['krypkasino',{sweepCancel:true},'sweepSetupReward']];
  for(const [id,change,key] of cases){const r={...E.rulesFor(id),...change},v=E.validateRules(r);assert.equal(v.playable,false,id+JSON.stringify(change));assert(v.issues.some(i=>i.keys.includes(key)),key);for(const [k,val] of Object.entries(change))assert.deepEqual(v.rules[k],val);}
  for(const key of ['packCount','multiHandCapture','handCardsPerTurn','tableOnlyBuild','actionsPerTurn','pileAccess','pluck'])assert(E.BUILDING_RULE_OPTIONS.some(o=>o.key===key));
});

for(const [profile,overrides] of [['mulle',{}],['mulleGlimne',{}],['zwicker',{}],['hungarian',{}],['krypkasino',{}],['african',{}],['african',{playerCount:2}],['african',{playerCount:3}],['southAfrican',{}],['southAfrican',{playerCount:3}],['southAfrican',{playerCount:4}],['pluck',{}]]){
 test(profile+' '+JSON.stringify(overrides)+': full seeded matches, snapshot resume, legal hints and public samples',()=>{
   for(let seed=1;seed<=2;seed++){
     const random=rng(seed*701);let s=E.newMatch(E.rulesFor(profile,overrides),random),rounds=0,steps=0;
     while(s.phase!=='gameOver'&&rounds<10){
       while(s.phase==='playing'&&steps<15000){
         assert.equal(E.checkInvariants(s),null,profile+' seed '+seed+' step '+steps);
         if(steps%37===0){const view=E.publicPosition(s);const sample=E.samplePublicPosition(view,rng(steps+61));assert(sample,profile+' public sample '+steps);assert.equal(E.checkInvariants(sample),null);s=JSON.parse(JSON.stringify(s));}
         const move=E.chooseComputerMove(s,random);assert(E.validateAction(s,move).ok);apply(s,move);steps++;
       }
       assert.notEqual(s.phase,'playing');rounds++;
       if(profile==='krypkasino')assert.equal(s.result.points.reduce((n,p)=>n+p.total,0),42);
       if(s.phase==='roundOver')s=E.nextHand(s,random);
     }
     assert.equal(s.phase,'gameOver',profile+' seed '+seed);assert(s.result.winner===null||s.result.winner>=0);
   }
 });
}

test('combined-capture enumeration includes more than six hand cards without changing the legacy single-card API',()=>{
  const ids=['S1','H1','D1','C1','S2','H2','D2'];
  const s=position('hungarian',{overrides:{handSize:7},hands:[ids,['C3']],table:['S10']});
  const move={kind:'capture',cardIds:ids,targetIds:['t0']};assert.equal(E.validateAction(s,move).ok,true);
  assert(E.buildingFamilyActions(s,ids,['t0']).some(m=>m.cardIds.length===7));
  assert([...E.legalActions(s)].some(m=>m.cardIds?.length===7));
});
test('odd rank matching takes one or three courts and consistently rejects two',()=>{
  const s=position('pluck',{hands:[['H11','H2'],['D3']],table:['S11','D11','C11']});
  assert.equal(E.validateAction(s,cap('H11','t0','t1','t2')).ok,true);assert.equal(E.validateAction(s,cap('H11','t0','t1')).ok,false);
  assert(E.captureChoices(s,s.players[0].hand[0]).some(m=>m.targetIds.length===3));assert([...E.legalActions(s)].some(m=>m.kind==='capture'&&m.targetIds.length===3));
});

test('joint raising uses a hand card and loose cards exactly once, and appears in exhaustive hints',()=>{
  const s=position('pluck',{hands:[['H2','H10'],['D5']],table:['S3'],builds:[{value:5,owner:1,groups:[['C2','C3']]}]});
  const move=build('H2',10,'b0','t0');assert.equal(E.validateAction(s,move).ok,true);assert([...E.legalActions(s)].some(m=>m.kind==='build'&&m.value===10&&m.targetIds.includes('t0')&&m.targetIds.includes('b0')));
  s.rules.raiseWithTableCards=false;assert.equal(E.validateAction(s,move).ok,false);
});
test('contextual values detect a deck with no possible capture rather than assuming two printed aces match',()=>{
  const r=E.rulesFor('classic',{builds:false,deckMode:'custom',deckCards:['S1','H1','D1','C1'],initialTableSize:0,handSize:2,contextualValues:'aces'});assert.equal(E.validateRules(r).playable,false);
});
test('Hard/Expert handle extension phases without mutating live state or claiming unjustified exactness',()=>{
  for(const profile of ['mulle','mulleGlimne','zwicker','hungarian','krypkasino','african','southAfrican','pluck']){
    const state=E.newMatch(E.rulesFor(profile,{difficulty:'hard'}),rng(133));
    if(['african','pluck'].includes(profile)){const handMove=E.allComputerMoves(state).find(m=>['capture','trail','build'].includes(m.kind));apply(state,handMove);assert(state.buildingTurn.played);}
    const original=JSON.stringify(state),result=E.analyzeComputerMove(E.publicPosition(state),{maxNodes:30,timeMs:100,random:rng(9)});
    assert(result.move,profile);assert.equal(E.validateAction(state,result.move).ok,true,profile);assert.equal(JSON.stringify(state),original,profile);
    if(['african','pluck'].includes(profile))assert.equal(result.exact,false);
  }
});

test('Hungarian redeals start with the nondealer even when that player exhausted the preceding unequal hands last',()=>{
  const s=position('hungarian',{hands:[['H8'],[]],table:['S2'],overrides:{handSize:3}});assert.equal(s.dealer,1);
  apply(s,trail('H8'));assert.equal(s.dealNumber,2);assert.equal(s.turn,0);assert.deepEqual(s.players.map(p=>p.hand.length),[3,3]);
});
test('five-player Krypkasino uses a five-deal series and completes the 104-card opening schedule',()=>{
  const rules=E.rulesFor('krypkasino',{playerCount:5});assert.equal(E.validateRules(rules).playable,true);assert.equal(rules.matchDeals,5);
  const s=E.newMatch(rules,rng(14));assert.deepEqual(s.players.map(p=>p.hand.length),[4,4,4,4,4]);assert.equal(s.table.length+s.setAside.length,4);
  const result=E.simulateRules(rules,2,88);assert.equal(result.completed,2,JSON.stringify(result.failures));
});
test('Zwicker may deliberately build for a signalled partner even when the builder also holds the value',()=>{
  const s=position('zwicker',{hands:[['H11','H12'],['D3'],['S12'],['D5']],table:['X3']});s.buildSignals=[{player:2,value:13,released:false}];
  const move={...build('H11',13,'t0'),buildOwner:2};assert.equal(E.validateAction(s,move).build.owner,2);
  assert(E.legalBuildOptions(s,'H11',['t0']).some(m=>m.buildOwner===2));assert([...E.legalActions(s)].some(m=>m.buildOwner===2));
  apply(s,move);assert.equal(s.table[0].owner,2);
});
test('large custom multi-card hands retain a cheap legal safety move when the table is empty',()=>{
  const s=E.newMatch(E.rulesFor('hungarian',{initialTableSize:0,handSize:26}),rng(10));
  const moves=E.allComputerMoves(s);assert.equal(moves.length,26);assert(moves.every(m=>m.kind==='trail'));
});

test('played-value identical bonus uses the chosen alternate value and rejects undefined rule combinations',()=>{
  const s=position('mulle',{overrides:{identicalCaptureBonus:'playedValue'},hands:[['H1@2','S3'],['D3']],table:['H1']});
  apply(s,cap('H1@2','t0'));assert.equal(s.players[0].captureBonuses.identical,1);
  const numeric=E.rulesFor('mulleGlimne');assert.equal(E.validateRules({...numeric,royal:false}).playable,false);
  const multi=E.rulesFor('hungarian',{packCount:2,identicalCaptureBonus:'playedValue'});assert.equal(E.validateRules(multi).playable,false);
});
