const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=require('../src/engine.js');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)+from.length));
const card=id=>({id,suit:id[0],rank:Number(id.slice(1))});
const loose=(id,value)=>({id,type:'loose',card:card(value)});
function fixture(rules={}){
 return {phase:'playing',turn:0,moveNumber:0,rules:engine.rulesFor('classic',rules),stock:[],
  players:[{name:'You',hand:[card('S3'),card('H5'),card('D8')],captured:[]},{name:'Computer',hand:[card('C4')],captured:[]}],
  table:[loose('t1','H8'),loose('t2','D5')]};
}
function ui(game,overrides={}){
 const E={...engine,...overrides};
 return new Function('E','game',`
  let pickedCard=null,pickedHand=new Set(),pickedPile=null,pickedTable=new Set(),hintIterator=null,hintAction=null,extraMoves=[],buildOptions=[],toast='';
  const me=()=>game.players[0],isHumanTurn=()=>game.turn===0&&game.phase==='playing';
  const escapeHtml=String,render=()=>{},renderCard=card=>'<face>'+card.id+'</face>',renderBack=()=>'<back/>';
  const entryMarkup=entry=>'<entry>'+entry.card.id+'</entry>';
  ${section('  function currentSelection()', '  function renderToolbar(')}
  ${section('  function resetSelection()', '  let activeBotSearch=')}
  return {select:selectHandCard,move:selectionAction,hint:suggestMove,actions:()=>mechanicActions(true),controls:()=>mechanicControls(true),opening:openingMessage,status:mechanicStatus,clear:resetSelection,
   ids:selectedHandIds,cardSelected:handCardSelected,table:ids=>pickedTable=new Set(ids),pile:seat=>pickedPile=seat,
   tableMarkup:()=>renderTableCards(true),pileMarkup:()=>renderPublicPiles(true),stockMarkup:renderTurnStock,humanMarkup:hidden=>renderHumanCards(true,hidden),
   selected:()=>({pickedCard,ids:selectedHandIds(),targets:[...pickedTable],pickedPile,toast})};
 `)(E,game);
}

test('Hand selection remains single-card in Classic and retains every selected card for multi-hand captures',()=>{
 const state=fixture(),h=ui(state);
 h.select('S3');h.select('H5');assert.deepEqual(h.ids(),['H5']);
 state.rules.multiHandCapture=true;
 h.select('S3');h.table(['t1']);
 assert.deepEqual(h.move('capture'),{kind:'capture',cardId:'H5',cardIds:['H5','S3'],targetIds:['t1']});
 assert.ok(h.cardSelected('S3'));assert.ok(h.cardSelected('H5'));assert.equal(h.cardSelected('D8'),false);
 h.select('H5');assert.deepEqual(h.ids(),['S3']);
 h.clear();assert.deepEqual(h.ids(),[]);
});

test('Hints preserve all hand cards and target piles for a variant action without playing it',()=>{
 const state=fixture({multiHandCapture:true}),before=JSON.stringify(state);
 const move={kind:'capture',cardId:'S3',cardIds:['S3','H5'],targetIds:['t1']};
 const h=ui(state,{hintSelections:function*(){yield move;},validateAction:()=>({ok:true})});
 h.hint();assert.deepEqual(h.selected(),{pickedCard:'S3',ids:['S3','H5'],targets:['t1'],pickedPile:null,toast:''});
 assert.equal(JSON.stringify(state),before);
});

test('Declarations, stock phases and ending a multi-action turn are accessible without selecting a hand card',()=>{
 const state=fixture();
 const actions=[{kind:'handDeclare',cardIds:['S3','H5','D8'],label:'Declare hand'},{kind:'endTurn',targetIds:[],label:'End turn'},
  {kind:'stockCapture',targetIds:['t1'],label:'Capture with stock card'},
  {kind:'steal',cardId:'D8',pilePlayer:1,label:'Take Computer pile'}];
 const h=ui(state,{familyActions:()=>actions,buildingFamilyActions:()=>[],profileActions:()=>[],validateAction:()=>({ok:true})});
 assert.deepEqual(h.actions().map(move=>move.kind),['handDeclare','endTurn','stockCapture']);
 h.select('D8');assert.ok(h.actions().some(move=>move.kind==='steal'));
 h.pile(0);assert.equal(h.actions().some(move=>move.kind==='steal'),false);
 h.pile(1);assert.ok(h.actions().some(move=>move.kind==='steal'));
});

test('A variant move requiring extra fields remains available when an ordinary capture would be invalid',()=>{
 const state=fixture(),response={kind:'capture',cardId:'D8',targetIds:['t1'],response:'overcall',label:'Overcall'};
 const h=ui(state,{familyActions:()=>[response],validateAction:(_state,move)=>({ok:move.response==='overcall'})});
 h.select('D8');h.table(['t1']);assert.deepEqual(h.actions(),[response]);
});

test('The central-pile view never prints concealed opening identities or buried card faces',()=>{
 const state=fixture({tableMode:'stack'});state.hiddenTable=[loose('hidden1','S1'),loose('hidden2','D10')];
 const html=ui(state).tableMarkup();
 assert.match(html,/4 cards/);assert.match(html,/<entry>D5<\/entry>/);assert.match(html,/<back\/>/);
 assert.doesNotMatch(html,/S1|D10|H8/);
});

test('Only a visible top card is shown on stealable piles; a face-up turn-stock card is explicitly labeled',()=>{
 const state=fixture({capturePileRule:'whole'});state.players[1].captured=[card('S1'),card('D10')];
 state.stockCard=card('C6');
 let h=ui(state);assert.match(h.pileMarkup(),/<face>D10<\/face>/);assert.doesNotMatch(h.pileMarkup(),/<face>S1/);
 state.family={hiddenCapturedIds:{1:['D10']}};h=ui(state);
 assert.doesNotMatch(h.pileMarkup(),/D10|10 of diamonds/i);assert.match(h.pileMarkup(),/<back\/>/);
 assert.match(h.stockMarkup(),/Face-up stock card/);assert.match(h.stockMarkup(),/<face>C6<\/face>/);
});

test('A closed human queue stays face-down and opponents expose only specifically declared cards',()=>{
 const state=fixture(),hidden=ui(state).humanMarkup(true);
 assert.match(hidden,/3 face-down cards/);assert.doesNotMatch(hidden,/S3|H5|D8|<face>/);
 const render=new Function('renderCard','renderBack',section('  function opponentHandLabel(','  function ownCapturedCards()')+'return renderOpponentCards;')(
  card=>'<face>'+card.id+'</face>',()=>'<back/>');
 const player={name:'CPU',hand:[card('S1'),card('H2'),card('D3')],exposedCardIds:['H2','C4']};
 assert.equal(render(player),'<back/><face>H2</face><back/>');
});

test('Saving and CPU cache identity notice phase changes that do not spend a hand card',()=>{
 let writes=0;const stored=[];
 const state=fixture();
 const api=new Function('localStorage','game',`
  let checkpoint=null,hasSavedMatch=false,STORE='game';
  ${section('  let persistedGame=','  function me()')}
  return {save:persist,key:turnStateKey};
 `)({setItem(_key,value){writes++;stored.push(JSON.parse(value));}},state);
 api.save();api.save();assert.equal(writes,1);
 const first=api.key();state.family={phase:'response',response:{player:0}};assert.notEqual(api.key(),first);
 api.save();api.save();assert.equal(writes,2);
 state.buildingTurn={player:0,played:true,pendingCaptureIds:['b1']};api.save();assert.equal(writes,3);
 state.stockCard=card('C6');api.save();assert.equal(writes,4);assert.equal(stored.at(-1).game.stockCard.id,'C6');
 state.players[0].declarationBlocked=true;api.save();assert.equal(writes,5);
 state.orangeWindow={nextTurn:1,passed:[]};api.save();assert.equal(writes,6);
});


test('Laugh banking and pair plays remain available without a manual multi-card selection',()=>{
 const state=fixture({familyCalls:'laugh'}),moves=[
  {kind:'laughSet',cardIds:['S3','H5'],targetIds:[],label:'Bank pair'},
  {kind:'laughCaptureSet',cardIds:['S3','H5'],targetIds:['t1','t2'],label:'Play a pair'}
 ];
 const h=ui(state,{familyActions:()=>moves,buildingFamilyActions:()=>[],profileActions:()=>[],validateAction:()=>({ok:true})});
 assert.deepEqual(h.actions(),moves);
});

test('Money shows its play button before an optional transaction panel and preserves action indexes',()=>{
 const state=fixture({familyCalls:'money'}),moves=[
  {kind:'moneyBuy',moneyIds:['C12'],targetIds:[],label:'Buy five cards'},
  {kind:'moneyPlay',targetIds:[],label:'Turn over the top card'},
  {kind:'moneyExchange',moneyIds:['S13'],targetIds:[],label:'Exchange ten'}
 ];
 const h=ui(state,{familyActions:()=>moves,buildingFamilyActions:()=>[],profileActions:()=>[],validateAction:()=>({ok:true})}),html=h.controls();
 assert.ok(html.indexOf('Turn over the top card')<html.indexOf('<details'));
 assert.match(html,/data-index="1">Turn over/);assert.match(html,/data-index="0">Buy five/);assert.match(html,/data-index="2">Exchange ten/);
 assert.match(html,/<summary>Buy or exchange · 2 options<\/summary>/);
 assert.doesNotMatch(html,/<details[^>]* open/);
 moves.splice(1,1);assert.match(h.controls(),/<details[^>]* open/);
});

test('Chkobba opening choices never acquire Seep bid text',()=>{
 const state=fixture();state.opening={stage:'keepOrTable'};
 assert.equal(ui(state).opening(),'');
 state.opening={stage:'bid',bidder:0};assert.match(ui(state).opening(),/Your opening bid/);
 state.opening={stage:'play',bidder:0,bid:10};assert.match(ui(state).opening(),/Opening bid · 10/);
});


test('Papillon exposes only public counter changes and keeps its pool visible between special actions',()=>{
 const state=fixture({profileEconomy:'papillon'});state.profilePool=63;state.players[0].profilePoints=-23;state.players[1].profilePoints=-20;
 const statuses=ui(state,{profileStatus:()=>null,buildingFamilyStatus:()=>null,familyStatus:()=>null}).status();
 assert.deepEqual(statuses,[{title:'Counter pool · 63',message:'Net counter changes this hand.',details:[{label:'You',value:'-23'},{label:'Computer',value:'-20'}]}]);
});

test('The optional false-orange call is reachable without consuming a selected card',()=>{
 const state=engine.newMatch(engine.rulesFor('tuxedo'));state.turn=0;
 const h=ui(state),before=state.players[0].hand.map(c=>c.id);
 h.select(before[0]);if(state.table.length)h.table([state.table[0].id]);
 const move=h.actions().find(a=>a.kind==='orangeClaim');assert.ok(move);assert.match(move.label,/−10 if mistaken/);
 assert.equal(engine.applyAction(state,move).ok,true);assert.deepEqual(state.players[0].hand.map(c=>c.id),before);assert.equal(state.players[0].profilePoints,-10);
});


test('Cards display nonstandard numerical values without changing their printed ranks',()=>{
 const render=rules=>new Function('E','game',`const escapeHtml=String;${section('  function isRed(', '  function renderBack()')}return renderCard;`)(engine,{rules});
 const tunisian=render(engine.rulesFor('chkobba'))(card('H12'));assert.match(tunisian,/card-assigned-values">8<\/span>/);assert.match(tunisian,/<b>Q<\/b>/);
 const zwicker=render(engine.rulesFor('zwicker'))(card('S11'));assert.match(zwicker,/card-assigned-values">2 \/ 12<\/span>/);
 const mulle=render(engine.rulesFor('mulleGlimne'));
 assert.match(mulle(card('S1'),false,false,'hand'),/card-assigned-values">14<\/span>/);
 assert.match(mulle(card('S1'),false,false,'table'),/card-assigned-values">1<\/span>/);
});
