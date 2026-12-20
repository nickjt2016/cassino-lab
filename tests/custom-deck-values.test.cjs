const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const card=id=>E.allCards().find(c=>c.id===id);
function harness(){
 const artwork=app.slice(app.indexOf('  function isRed('),app.indexOf('  function renderBack('));
 const scroll=app.slice(app.indexOf('  function rememberVariationsScroll('),app.indexOf('  function restoreVariationsScroll('));
 const markup=app.slice(app.indexOf('  const SETTING_INFO = {'),app.indexOf('  function renderMenu()'));
 const state=app.slice(app.indexOf('  function openSettings('),app.indexOf("  app.addEventListener('change'"));
 return new Function('E',"let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=String;"+artwork+scroll+markup+state+"return {open:openSettings,choose:selectVariation,set:updateDraftSetting,html:renderSettings,popup:renderOpeningDealPopup,steps:openingSteps,preview:openingPreview,act:(action,data)=>openingEditorAction('opening-visual-'+action,{dataset:data}),info:ruleExplanation,difficultyInfo:difficultyExplanation,rules:()=>({...draft}),effective:effectiveDraftRules,deck:updateDeckCards,card:updateOneDeckCard,openDeck:openDeckCustomizer,closeDeck:closeDeckCustomizer,cycleCard:cycleDeckCard,cycleAll:cycleAllDeckCards,setAll:setAllDeckCards,resetDeck:resetDeckToPreset,summary:deckCompositionSummary,values:updateCardValue,picker:()=>{valuePickerOpen=true;},selectCard:k=>{valueCardKey=k;}};")(E);
}
test('Named decks have the requested ranks and legacy Italian decks migrate intact',()=>{
 for(const mode of ['40','52','54']){const r=E.rulesFor('classic',{deckMode:mode});assert.equal(E.makeDeck(r).length,Number(mode));assert.equal(E.validateRules(r).playable,true);}
 assert.ok(E.makeDeck(E.rulesFor('classic',{deckMode:'40'})).every(c=>c.rank<=10&&c.suit!=='X'));
 const it=E.rulesFor('scopa');assert.equal(it.deckMode,'custom');assert.equal(it.deckSize,40);
 assert.ok(E.makeDeck(it).every(c=>c.rank<8||c.rank>10));
});
test('Custom physical decks, legacy shared joker values and values up to 30 are legal and conserved',()=>{
 const map={...Object.fromEntries(Object.entries(E.initialCardValues(E.rulesFor())).filter(([key])=>!/^X\d+$/.test(key))),S1:[12,30],Joker:[20,30]};
 assert.equal(Object.hasOwn(map,'X1'),false);assert.equal(Object.hasOwn(map,'X2'),false,'The legacy fixture must exercise the shared Joker fallback');
 const r=E.rulesFor('classic',{deckMode:'54',customizeCardValues:true,cardValueOverrides:map});
 for(const id of ['X1','X2'])assert.deepEqual(E.cardValues(card(id),r),[20,30]);
 const s=E.newMatch(r);s.turn=0;s.players[0].hand=[card('S1')];s.table=[{id:'t',type:'loose',card:card('X1')}];
 assert.equal(E.validateAction(s,{kind:'capture',cardId:'S1',targetIds:['t']}).ok,true);
 for(const cfg of [r,E.rulesFor('classic',{deckMode:'40'}),E.rulesFor('classic',{deckMode:'custom',deckCards:['S1','H1','D1','C1','S2','H2','D2','C2','X1'],initialTableSize:3,handSize:1})])assert.equal(E.simulateRules(cfg,3,1).completed,3);
});
test('Compatibility accounts for reserved table cards and custom deck restrictions',()=>{
 assert.equal(E.validateRules(E.rulesFor('classic',{deckMode:'54',handSize:27})).playable,false);
 assert.equal(E.validateRules(E.rulesFor('classic',{deckMode:'54',handSize:27,initialTableSize:0})).playable,true);
 assert.equal(E.validateRules(E.rulesFor('classic',{deckMode:'custom',deckCards:['S1','H1','D1','C1','S2','H2'],handSize:1,initialTableRule:'distinct-nonpoints'})).playable,false);
 assert.equal(E.validateRules(E.rulesFor('classic',{customizeCardValues:true,cardValueOverrides:{S1:[31]}})).playable,false);
});
test('Explicit deck composition, direct deal quantities and independent joker values use the actual draft',()=>{
 const h=harness();h.open('newgame');
 const verifyStock=(size)=>{
   const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
   act('open');const preview=h.preview().results[0],remaining=size-preview.total;
   assert.equal(E.makeDeck(h.rules()).length,size);
   assert.match(h.popup(),new RegExp('View deck: '+remaining+' cards remaining'));
   assert.equal(preview.after,remaining);
   act('close');
 };
 verifyStock(52);
 h.set('deckPreset','40-numbers');verifyStock(40);
 h.set('deckPreset','54');verifyStock(54);
 h.set('deckPreset','custom');assert.equal((h.html().match(/data-action="deck-count"/g)||[]).length,58);
 h.cycleAll();for(const id of ['S1','H1','D1','C1','S2','H2','D2','C2','X1','X2'])h.cycleCard(id);
 assert.equal(h.rules().deckSize,10,'Editing the composition updates only the current draft immediately');
 h.closeDeck();assert.equal(h.rules().deckSize,10);assert.equal(h.rules().deckCounts.X1,1);assert.equal(h.rules().deckCounts.X2,1);
 h.set('customizeCardValues',true);h.picker();
 assert.equal((h.html().match(/data-action="value-card"/g)||[]).length,58);
 assert.match(h.html(),/data-value="S13"[^>]*disabled/);
 for(const id of ['X1','X2'])assert.doesNotMatch(h.html().match(new RegExp('<button[^>]*data-action="value-card"[^>]*data-value="'+id+'"[^>]*>'))[0],/\bdisabled\b/);
 for(const id of ['X3','X4','X5','X6'])assert.match(h.html(),new RegExp('data-value="'+id+'"[^>]*disabled'));
 assert.match(h.html(),/data-setting="faceMode"[^>]*disabled/);
 h.selectCard('X1');h.values('primaryValue','30');h.values('secondaryValue','20');
 assert.deepEqual(E.cardValues(card('X1'),h.rules()),[30,20]);
 assert.deepEqual(E.cardValues(card('X2'),h.rules()),[15],'Editing the black joker leaves the red joker unchanged');
 h.selectCard('X2');h.values('primaryValue','12');h.values('secondaryValue','24');
 assert.deepEqual(E.cardValues(card('X2'),h.rules()),[12,24]);assert.deepEqual(E.cardValues(card('X1'),h.rules()),[30,20]);
 h.set('customizeCardValues',false);assert.deepEqual(E.cardValues(card('X1'),h.rules()),[15]);
 assert.deepEqual(E.cardValues(card('X2'),h.rules()),[15]);
 h.set('customizeCardValues',true);assert.deepEqual(E.cardValues(card('X1'),h.rules()),[30,20]);assert.deepEqual(E.cardValues(card('X2'),h.rules()),[12,24]);
});
test('Difficulty descriptions are info-only and multi-option help uses separate labeled paragraphs',()=>{
 const h=harness();h.open('newgame');
 assert.ok(!h.html().includes(E.DIFFICULTY_INFO[1][2]));const help=h.difficultyInfo();
 for(const [,title,desc] of E.DIFFICULTY_INFO){assert.ok(help.includes(title));assert.ok(help.includes(desc));}
 const final=h.html().match(/<select[^>]*data-setting="replenishmentField" data-field="final"[^>]*>([\s\S]*?)<\/select>/)[1];
 assert.match(final,/>Smaller equal hands<\/option>/);assert.match(final,/>Unequal hands<\/option>/);assert.match(final,/>Full batches only<\/option>/);
 h.choose('cirulla');assert.match(h.info('initialTableRule'),/<p><b>No 3 kings<\/b>/);
 assert.match(h.info('independentBuilds'),/Two separate 8-builds count as two/);
});

test('Build requirements use clear table-card terminology without changing saved rule keys',()=>{
 const h=harness();h.open('newgame');
 assert.match(h.html(),/Builds must combine same-value table cards/);
 assert.match(h.html(),/Builds must combine same-value builds/);
 assert.doesNotMatch(h.html(),/loose[- ](?:table )?cards?/i);
 assert.match(h.info('absorbMatching'),/every unbuilt table card that individually matches/);
 assert.match(h.info('mergeSameValue'),/A new build must include any existing stacks at the same value/);
 h.set('absorbMatching',true);assert.equal(h.rules().absorbMatching,true);
 h.set('mergeSameValue',true);assert.equal(h.rules().mergeSameValue,true);
});

test('Direct bulk quantities and duplicate copy totals reflect the deck composition',()=>{
 const h=harness();h.open('newgame');h.openDeck();
 assert.equal(h.summary(),'52 cards · 0 copies');
 assert.doesNotMatch(h.html(),/Tap:|0× → 1×/);
 assert.equal((h.html().match(/data-action="deck-count-all"/g)||[]).length,3);
 for(const [count,total,copies] of [[2,116,58],[0,0,0],[1,58,0]]){
  h.setAll(count);
  assert.equal(h.summary(),total+' cards · '+copies+' copies');
  assert.ok(Object.values(E.deckComposition(h.rules())).every(n=>n===count));
  assert.match(h.html(),new RegExp('data-action="deck-count-all" data-value="'+count+'"[^>]*aria-pressed="true"'));
 }
 h.cycleCard('S1');
 assert.equal(h.summary(),'59 cards · 1 copy');
 assert.match(h.html(),/<b>59 cards<\/b><span>1 copy<\/span>/);
 h.setAll(0);h.cycleCard('H2');assert.equal(h.summary(),'1 card · 0 copies');
});

test('Reset to preset default restores only the preset card quantities and keeps the editor open',()=>{
 for(const preset of ['classic','scopa']){
  const h=harness();h.open('newgame');h.choose(preset);
  const expected=E.deckComposition(h.rules());
  h.set('playerCount',4);h.openDeck();
  for(const n of [0,2]){
   h.setAll(n);h.resetDeck();
   assert.deepEqual(E.deckComposition(h.rules()),expected);
   assert.equal(h.rules().playerCount,4);
   assert.match(h.html(),/data-action="deck-reset-preset".*Reset to preset default/);
  }
 }
});

test('All deck cells show one solid dot per copy with accessible counts for each state',()=>{
 const h=harness();h.open('newgame');h.openDeck();
 for(const n of [0,1,2]){
  h.setAll(n);const html=h.html();
  const dots=[...html.matchAll(/class="quantity-dots" aria-hidden="true">([^]*?)<\/span>/g)];
  assert.equal(dots.length,58);
  for(const [,content] of dots)assert.equal(content,'<i></i>'.repeat(n));
  assert.equal((html.match(new RegExp('data-count="'+n+'" aria-label="[^"]+: '+n+' '+(n===1?'copy':'copies'),'g'))||[]).length,58);
  assert.doesNotMatch(html,/class="deck-cell-count"/);
 }
});

test('Single card taps leave adjacent counts and bulk buttons intact',()=>{
 const h=harness();h.open('newgame');h.openDeck();h.setAll(1);
 const count=id=>h.html().split('data-id="'+id+'"')[1].split('</button>')[0].match(/<i><\/i>/g)?.length||0;
 for(const n of [2,0,1]){
  h.cycleCard('S1');
  assert.equal(count('S1'),n);
  assert.equal(count('H1'),1);
  const buttons=h.html().match(/<button [^>]*data-action="deck-count-all"[^>]*>[^<]*<\/button>/g);
  assert.deepEqual(buttons.map(b=>b.split('>')[1].split('<')[0]),['0×','1×','2×']);
 }
});
