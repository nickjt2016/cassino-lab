const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engine');
const kings={zone:1,vis:1,scope:0,op:3,n:2,filter:1,items:['K♠','K♥','K♣','K♦']};
const ret={act:0,which:1,place:1,replace:0,retry:0};
const sentence=(yes,term=kings)=>({targets:['table'],terms:[term],yes,no:{act:null}});
function run(rule,changes={},seed=222){
 const step={kind:'deal',hand:1,table:5,source:{kind:'cards',cards:['S13','H13','D5','C13','D13','D2','D3']},sentences:[rule],...changes};
 const r=E.rulesFor('classic',{openingSequence:[step,{kind:'begin'}],replenishment:{when:'never',count:4,final:'equal',schedule:'regular'}});
 const state=E.newMatch(JSON.parse(JSON.stringify(r)),()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
 assert.equal(E.checkInvariants(state),null);
 return state;
}
const ids=s=>s.table.map(x=>x.card.id);
test('Keep the first two kings in deal order, preserve the five, and return the others to stock',()=>{
 for(let place=0;place<3;place++){
   const state=run(sentence({...ret,place,replace:1}));
   assert.deepEqual(ids(state),['S13','H13','D5']);
   assert.equal(state.stock.length,47);
   assert.deepEqual(state.stock.filter(x=>x.rank===13).map(x=>x.id).sort(),['C13','D13']);
   assert.equal(state.stock.slice(0,2).every(x=>x.rank===13),place===1);
   const replaced=run(sentence({...ret,place}));
   assert.equal(ids(replaced).length,5);
   assert.deepEqual(ids(replaced).slice(0,3),['S13','H13','D5']);
   assert.equal(replaced.stock.length,45);
 }
});
test('Every matching card, last match and all cards are independent selectors',()=>{
 for(const [which,expected] of [[0,['D5']],[2,['S13','H13','D5','C13']],[3,[]]]){
   const state=run(sentence({act:2,which,aside:1,replace:1}));
   assert.deepEqual(ids(state),expected);
   assert.equal(state.setAside.length,5-expected.length);
 }
});
test('Give to role seats, specific seats, and capture piles',()=>{
 for(const role of [0,1,2,3,4])for(const dest of [0,1,2,3]){
   const state=run(sentence({act:1,which:2,role,dest,credit:0,replace:1}));
   const i=role===1||role===4?1:0;
   assert(state.players[i][dest===3?'captured':'hand'].some(c=>c.id==='D13'));
   assert.equal(state.openingAllotments[i],dest===0?2:1);
   assert.equal(state.players[i].exposedCardIds?.includes('D13')||false,dest===1);
 }
});
test('If / and / or, chained actions, else-if and else resolve once per selected space',()=>{
 const other={...kings,n:8};
 const action={act:2,which:2,replace:1,aside:0};
 const rule=sentence({act:4},other);
 rule.otherwise={...sentence({...action,target:2}),terms:[kings,{...other,join:'And'},{...kings,join:'Or'}],yes1:{...action,target:0}};
 assert.deepEqual(ids(run(rule)),['S13','H13','D5']);
 rule.otherwise.terms[2].n=9;
 rule.otherwise.no={...action,target:0};
 assert.deepEqual(ids(run(rule)),['S13','H13','D5','C13']);
});
test('Only selected player zones are affected, and blind cards are distinct from held cards',()=>{
 const changes={hand:3,table:1,visual:{slots:{'0:1':{onTable:true,up:false},'0:2':{onTable:true,up:true}}}};
 for(const [zone,vis,expected] of [[0,0,'H13'],[1,2,'C13'],[1,1,'D2']]){
   const rule=sentence({act:2,which:3,replace:1,aside:1},{...kings,zone,vis,n:1,items:['K♥','K♣','2♦']});
   rule.targets=[0];
   const s=run(rule,changes);
   assert.deepEqual(s.setAside.map(c=>c.id),[expected]);
   assert.equal(s.players[1].hand.length,3);
 }
});
test('Value assignment, complete runs, shortened decks and full houses',()=>{
 const r=E.rulesFor('classic',{customizeCardValues:true,cardValueOverrides:{S1:[1,14]}});
 const deck=E.makeDeck(r);
 const check=(items,t,active=deck)=>E.dealTest({...kings,op:2,...t},items.map(id=>({zone:0,card:deck.find(c=>c.id===id)})),r,active).pass;
 for(const n of [2,3])assert(check(['S3','H3','D3','S5','D5'],{filter:8,attr:0,n}));
 assert(!check(['S3','H3','D3'],{filter:8,attr:0,n:2}));
 assert(check(['S1','S2'],{scope:4,n:16}));
 assert(!check(['S1','S2'],{filter:9,attr:2,n:3}));
 assert(check(['S1','S2','S13'],{filter:10,attr:3,n:3}));
 assert(!check(['S1','S2','S3','S4'],{filter:10,attr:0,n:3}));
 assert(check(['S6','S7','S11'],{filter:10,attr:0,n:3},deck.filter(c=>c.rank<8||c.rank>10)));
 assert(check(['S1','S2'],{filter:4,valueOp:6,value:1,high:14,n:2}));
});
test('Ambiguous minimums and missing recipients are blocked',()=>{
 const r=E.rulesFor('classic');
 assert.throws(()=>E.validateDealRules([sentence(ret,{...kings,op:1})],r),/minimum/);
 assert.throws(()=>E.validateDealRules([sentence({act:1,which:0,role:6,dest:1,replace:1})],r),/recipient/);
});
test('Table-only redeals leave player hands untouched, and hand redeals keep the table',()=>{
 const original=run(sentence({act:4}));
 const table=run(sentence({act:3,scopeDeal:1}));
 assert.notDeepEqual(ids(table),ids(original));
 assert.deepEqual(table.players.map(p=>p.hand),original.players.map(p=>p.hand));
 const hands=run(sentence({act:3,scopeDeal:2}));
 assert.deepEqual(ids(hands),ids(original));
 assert.notDeepEqual(hands.players.map(p=>p.hand),original.players.map(p=>p.hand));
});
test('A single complete run cannot reuse an ace in two positions',()=>{
 const r=E.rulesFor('classic',{customizeCardValues:true,cardValueOverrides:{S1:[1,4]}});
 const deck=E.makeDeck(r);
 const refs=deck.filter(c=>['S1','S2','S3'].includes(c.id)).map(card=>({card,zone:0}));
 assert.equal(E.dealTest({...kings,filter:10,attr:2,n:4},refs,r,deck).pass,false);
 assert.equal(E.dealTest({...kings,filter:10,attr:2,n:3},refs,r,deck).pass,true);
});
test('Later assigned cards stay reserved when the returned cards are reshuffled',()=>{
 const r=E.rulesFor('classic',{openingSequence:[
   {kind:'deal',hand:1,table:3,source:{kind:'cards',cards:['S13','H13','C13','D2','D3']},sentences:[sentence({...ret,place:2})]},
   {kind:'deal',hand:0,table:1,visual:{slots:{'table:0':{card:'D13'}}}},
   {kind:'begin'}
 ],replenishment:{when:'never',count:4,final:'equal',schedule:'regular'}});
 const s=E.newMatch(r,()=>.3);
 assert.equal(ids(s).at(-1),'D13');
 assert.equal(E.checkInvariants(s),null);
});
