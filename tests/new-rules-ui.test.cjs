const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
const card=id=>E.allCards().find(c=>c.id===id);
function setupUI(){
  const markup=section('  const SETTING_INFO = {','  function renderMenu()');
  const state=section('  function openSettings(',"  app.addEventListener('change'");
  return new Function('E',`let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},rememberVariationsScroll=()=>{},escapeHtml=String,isRed=c=>c.suit==='H'||c.suit==='D'||c.jokerColor==='red';
    ${section('  function jokerEmblem()', '  function renderCard(')}${markup}${state}
    return {open:openSettings,choose:selectVariation,set:updateDraftSetting,html:renderSettings,effective:effectiveDraftRules,rules:()=>draft,
      point:updateCardPoints,pointCard:key=>pointCardKey=key,openDeck:openDeckCustomizer,closeDeck:closeDeckCustomizer,cycleCard:cycleDeckCard,cycleAll:cycleAllDeckCards,openPickers:()=>{pointPickerOpen=true;valuePickerOpen=true;},info:key=>detailSetting=key};`)(E);
}
test('Complete new profiles are selectable with their actual scoring and capture options',()=>{
  const h=setupUI();h.open('newgame');
  for(const id of ['escoba','basra','pasur','cicera','seep','scopaReBello','scopaNapola','scopaScalette']){
    h.choose(id);const r=h.effective(),html=h.html();
    assert.equal(E.validateRules(r).playable,true,id);
    assert.match(html,new RegExp('id="variation-picker" data-setting="preset" value="'+id+'"'));
    assert.doesNotMatch(html,/data-action="apply-settings"[^>]*disabled/);
    assert.ok(html.includes('value="'+r.scoreProfile+'" selected'),id+' score option');
  }
  h.choose('pasur');assert.match(h.html(),/value="62" selected/);
  h.choose('seep');assert.ok(E.getOpeningSequence(h.rules()).some(step=>step.kind==='bid'));
  assert.match(h.html(),/data-field="min"/);assert.doesNotMatch(h.html(),/data-setting="biddingMode"/);
  assert.match(h.html(),/value="-1" selected/);
});
test('Card points and sequence controls preserve custom edits across profile switches',()=>{
  const h=setupUI();h.open('newgame');h.set('customizeCardPoints',true);
  h.pointCard('D10');h.point(-4);
  h.set('sameSuitBonus',3);h.set('largeCaptureBonus',2);h.set('largeCaptureMinimum',4);h.set('previousCardBonus',1);
  h.set('sequenceScoring','both');h.set('sequenceSuit','C');h.set('sequenceMax','6');h.set('completeSuitWin',true);
  assert.equal(E.cardPoints(card('D10'),h.effective()),-4);
  assert.equal(h.effective().sequenceMax,6);
  h.set('customizeCardPoints',false);assert.notEqual(E.cardPoints(card('D10'),h.effective()),-4);
  h.set('customizeCardPoints',true);assert.equal(E.cardPoints(card('D10'),h.effective()),-4);
  const before=JSON.stringify(h.effective());h.choose('escoba');h.choose('custom');
  assert.equal(JSON.stringify(h.effective()),before);
  h.info('sequenceMax');assert.match(h.html(),/Maximum cards per sequence/);assert.match(h.html(),/five for the first three/);
});
test('Custom complementary captures and special powers stay reviewable through the editor',()=>{
  const h=setupUI();h.open('newgame');h.set('builds',false);h.set('captureRule','total');h.set('captureTotal',17);
  assert.equal(h.effective().captureTotal,17);assert.equal(h.effective().captureRule,'total');
  assert.match(h.html(),/Played card \+ table = 17/);
  h.set('cardPowers','pasur');assert.equal(h.effective().cardPowers,'pasur');
  h.set('ignoreLastBatchSweep',true);h.set('sweepPoints',5);h.set('sweepCancel',true);h.set('sweepCancelMode','immediate');
  assert.equal(h.effective().sweepCancelMode,'immediate');
});
function turnUI(game){
  return new Function('E','game',`const escapeHtml=String;let dealing=false,turnInMotion=false;
    ${section('  function openingMessage()','  function renderToolbar(')}
    return {controls:specialTurnControls,message:openingMessage,animate:value=>turnInMotion=value};`)(E,game);
}
test('Seep bid controls enable only held bid values and explain the constrained opening',()=>{
  let seed=15;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const game=E.newMatch(E.rulesFor('seep'),rand),ui=turnUI(game);
  const html=ui.controls(true);
  for(let value=9;value<=13;value++){
    const button=html.match(new RegExp('<button[^>]+data-value="'+value+'"[^>]*>'))[0];
    assert.equal(!button.includes('disabled'),E.validateAction(game,{kind:'bid',value}).ok);
  }
  assert.match(ui.message(),/Choose 9–13 using a value in your hand/);assert.match(ui.message(),/opening sequence continues after the bid/);
  const bid=[9,10,11,12,13].find(value=>E.validateAction(game,{kind:'bid',value}).ok);
  assert.equal(E.applyAction(game,{kind:'bid',value:bid}).ok,true);
  assert.match(ui.message(),new RegExp('Build at '+bid));
  assert.doesNotMatch(ui.controls(true),/data-action="bid"/);
});
test('A stationary Pâsur winner can claim during an opponent turn, never during a flight',()=>{
  const game=E.newMatch(E.rulesFor('pasur'));game.players[0].score=61;game.players[0].captured=[card('S1')];game.turn=1;
  const ui=turnUI(game);assert.equal(E.claimStatus(game,0).ok,true);
  assert.match(ui.controls(false),/data-action="claim"/);
  ui.animate(true);assert.doesNotMatch(ui.controls(false),/data-action="claim"/);
});
test('Bid revelation and early claims are saved even without a card-move increment',()=>{
  const writes=[];
  const api=new Function('localStorage',section('  let persistedGame=','  function me()')+`
    let game={moveNumber:0,phase:'playing',opening:{stage:'bid',bid:null}},checkpoint=null,hasSavedMatch=false,STORE='test';
    return {save:persist,reveal:()=>game.opening={stage:'play',bid:11},claim:()=>game.phase='gameOver'};`)({setItem:(key,value)=>writes.push(JSON.parse(value))});
  api.save();api.save();assert.equal(writes.length,1);
  api.reveal();api.save();api.save();assert.equal(writes.length,2);assert.equal(writes[1].game.opening.stage,'play');
  api.claim();api.save();assert.equal(writes.length,3);assert.equal(writes[2].game.phase,'gameOver');
});
test('Undoing an out-of-turn claim resumes the restored CPU turn',()=>{
  const state=E.newMatch(E.rulesFor('pasur'));state.turn=1;
  const api=new Function('E','saved',`let game={},prefs={undo:true},checkpoint=JSON.stringify(saved),screen='game',pendingDeal={},pendingStockOrigin={},pendingBot=null,busy=true,modal='round',toast='',dealing=false;
    let searches=0,turns=0;const cancelMotion=()=>{},sound=()=>{},resetSelection=()=>{},persist=()=>{},render=()=>{},prepareComputerTurn=()=>searches++,botTurn=()=>turns++;
    ${section('  function undo()','  function nextHand()')}
    return {undo,state:()=>({game,searches,turns,checkpoint})};`)(E,state);
  api.undo();assert.equal(api.state().game.turn,1);assert.equal(api.state().searches,1);assert.equal(api.state().turns,1);assert.equal(api.state().checkpoint,null);
});
test('Out-of-turn claim cancels pending CPU work and records an undo checkpoint',()=>{
  const state=E.newMatch(E.rulesFor('pasur'));state.players[0].score=61;state.players[0].captured=[card('S1')];state.turn=1;
  const api=new Function('E','game',`let dealing=false,turnInMotion=false,busy=true,pendingBot=27,checkpoint=null,toast='',lastMotion='';
    let cancelled=0,cleared=0,completed=0;const isHumanTurn=()=>false,cancelComputerSearch=()=>cancelled++,clearTimeout=id=>{if(id===27)cleared++;},takeMotionSnapshot=()=>null,rememberStockOrigin=()=>{},collectDeal=()=>{},sound=()=>{},resetSelection=()=>{},persist=()=>{},render=()=>{},prepareComputerTurn=()=>{},completeTurn=()=>completed++,playMotion=(before,done)=>done();
    ${section('  function play(action)','  // One shared deal/round-end/next-turn path')}
    return {play,status:()=>({game,cancelled,cleared,completed,checkpoint})};`)(E,state);
  api.play({kind:'claim',playerIndex:0});const result=api.status();
  assert.equal(result.game.phase,'gameOver');assert.equal(result.cancelled,1);assert.equal(result.cleared,1);assert.equal(result.completed,1);
  assert.equal(JSON.parse(result.checkpoint).turn,1);assert.equal(JSON.parse(result.checkpoint).phase,'playing');
});


test('Losing incorrect claims are reachable only when the explicit penalty option is enabled',()=>{
 const game=E.newMatch(E.rulesFor('twentyOne'));game.turn=1;
 assert.equal(E.claimStatus(game,0).ok,false);
 const ui=turnUI(game);assert.match(ui.controls(false),/Claim win · incorrect claim loses/);
 assert.equal(E.validateAction(game,{kind:'claim',playerIndex:0}).ok,true);
 game.rules.claimFailure='reject';assert.doesNotMatch(ui.controls(false),/data-action="claim"/);
 game.rules.claimFailure='lose';ui.animate(true);assert.doesNotMatch(ui.controls(false),/data-action="claim"/);
});

test('Scoring-card and play-value customization share the same deck grid',()=>{
  const h=setupUI();h.open('newgame');h.set('customizeCardValues',true);h.set('customizeCardPoints',true);h.openPickers();
  const html=h.html();
  const keys=kind=>[...html.matchAll(new RegExp('data-action="'+kind+'-card" data-value="([^"]+)"','g'))].map(m=>m[1]);
  assert.equal(keys('point').length,58);
  assert.deepEqual(keys('point'),keys('value'));
  assert.match(html,/id="point-card-options"/);
  assert.match(html,/data-action="point-card" data-value="D10"[^>]*>/);
  assert.match(html,/data-action="point-card" data-value="X1"[^>]*disabled/);
  h.pointCard('D10');h.point(7);assert.equal(E.cardPoints(card('D10'),h.effective()),7);
});
test('Tuxedo explains its heart-and-diamond claim without implying yellow cards exist',()=>{
  const option=E.PROFILE_RULE_OPTIONS.find(o=>o.key==='orangeClaims');
  assert.match(option.label,/Heart-and-diamond/);assert.match(option.description,/one heart and one diamond/);
  assert.doesNotMatch(option.description,/yellow|orange/i);
});

test('Deck edits update the customization draft immediately and share the plain card-cell grid',()=>{
 const h=setupUI();h.open('newgame');h.openDeck();
 let html=h.html();assert.match(html,/class="deck-count-grid card-cell-grid"/);
 assert.doesNotMatch(html,/DECK COMPOSITION|Apply deck|>Cancel<\/button>|card-grid-suit/);
 assert.match(html,/data-action="deck-count" data-id="S1" data-count="1"/);
 assert.match(html,/data-action="deck-count" data-id="X1" data-count="0"/);
 h.cycleCard('S1');assert.equal(E.deckComposition(h.rules()).S1,2);
 assert.match(h.html(),/data-action="deck-count" data-id="S1" data-count="2"/);
 h.closeDeck();assert.equal(E.deckComposition(h.rules()).S1,2);
 assert.match(h.html(),/104 — 2 standard decks/);
});
test('All customization selects are hidden data controls with themed triggers',()=>{
 const h=setupUI();h.open('newgame');h.set('customizeCardValues',true);h.set('buildRange','custom');
 const html=h.html();
 assert.ok((html.match(/<select hidden tabindex="-1" aria-hidden="true"/g)||[]).length>20);
 assert.equal((html.match(/<select[ >]/g)||[]).length,(html.match(/<select hidden tabindex="-1" aria-hidden="true"/g)||[]).length);
 assert.equal((html.match(/<select[ >]/g)||[]).length,(html.match(/data-action="themed-select" role="combobox"/g)||[]).length);
 assert.match(html,/data-action="themed-select" role="combobox" aria-haspopup="listbox"/);
 assert.doesNotMatch(app,/window\.prompt/);
});
test('All new opponents are named Bot 1 through Bot 5',()=>{
 for(let n=2;n<=6;n++){
  const match=E.newMatch(E.rulesFor('classic',{playerCount:n,remainderMode:'uneven'}));
  assert.deepEqual(match.players.map(p=>p.name),['You',...Array.from({length:n-1},(_,i)=>'Bot '+(i+1))]);
 }
});

test('Unspecific jokers use the original star and jester hat in shared selection cells',()=>{
 const h=setupUI();h.open('newgame');h.openDeck();
 const html=h.html(),cell=id=>html.match(new RegExp('<button[^>]*data-id="'+id+'"[^>]*>[\\s\\S]*?<\\/button>'))[0];
 for(const id of ['X1','X2']){
  const markup=cell(id);
  assert.match(markup,/class="deck-cell-face">★<\/span>/);
  assert.match(markup,/class="card-cell-jester"[^>]*><svg class="joker-emblem"/);
  assert.match(markup,/aria-label="(?:Black|Red) Joker/);
  assert.doesNotMatch(markup,/class="deck-cell-face">(?:Black|Red) Joker/);
 }
 assert.match(cell('X2'),/red-card/);
 assert.match(cell('X3'),/class="deck-cell-face">★♠<\/span>/);
});
