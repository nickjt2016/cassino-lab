const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../src/engine.js'),P=require('../src/preset-options.js');
globalThis.FishingPresetOptions=P;
const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)+from.length));
const clone=value=>JSON.parse(JSON.stringify(value));
function memory(){const entries=new Map();return {getItem:key=>entries.get(key)||null,setItem:(key,value)=>entries.set(key,value)};}
function harness(storage=memory(),current=E.rulesFor(),ui={}){
  const markup=section('  const SETTING_INFO = {','  function renderMenu()');
  const state=section('  function openSettings(',"  app.addEventListener('change'");
  const h=new Function('E','localStorage','current','ui',`
    let game={rules:current},draft=null,draftPreset='classic',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';
    const app={querySelector:()=>null,querySelectorAll:()=>[],...ui},render=()=>{},escapeHtml=String;
    ${markup}${state}
    return {round:renderRoundSequence,detail:renderOpeningDealPopup,open:openSettings,choose:selectVariation,set:updateDraftSetting,html:renderSettings,
      steps:()=>JSON.parse(JSON.stringify(openingSteps())),rules:()=>JSON.parse(JSON.stringify(draft)),
      effective:effectiveDraftRules,preset:()=>draftPreset,counts:draftPlayerCounts,
      entries:visiblePresetEntries,picker:(query='',counts=[])=>{presetSearch=query;presetFilters=counts;presetPickerOpen=true;},
      action:(action,data={})=>openingEditorAction(action,{dataset:data}),
      field:(id,key,value,type='select-one',extra={})=>updateOpeningControl({dataset:{setting:'openingField',step:String(id),field:key,...extra},type,value:String(value),checked:!!value}),
      recipient:(id,seat,checked)=>updateOpeningControl({dataset:{setting:'openingRecipient',step:String(id),seat:String(seat)},type:'checkbox',checked}),
      refill:(key,value,type='select-one')=>updateReplenishmentControl({dataset:{field:key},type,value:String(value)}),
      save:saveNamedVariant,variants:()=>JSON.parse(JSON.stringify(savedVariants)),
      difficulty:value=>draft.difficulty=value,game:()=>JSON.parse(JSON.stringify(game))};
  `)(E,storage,clone(current),ui);
  h.open('newgame');return h;
}

test('Every named option selects its minimum supported count and exposes exactly its eligible counts',()=>{
  const h=harness();h.difficulty('hard');
  for(const entry of P.catalog(E)){
    h.choose(entry.id);
    assert.equal(h.rules().playerCount,Math.min(...entry.players),entry.id);
    assert.deepEqual(h.counts(),entry.players,entry.id);
    assert.equal(h.rules().difficulty,'hard',entry.id+' retains difficulty when changing named presets');
  }
  h.choose('classic');h.set('playerCount',4);assert.equal(h.preset(),'classic');
  h.choose('classic');assert.equal(h.rules().playerCount,2,'Explicitly selecting the same preset starts from its minimum');
});

test('Preset search stays alphabetic and player filters use OR without changing the draft or match',()=>{
  const h=harness();h.choose('custom');h.set('playerCount',5);
  const before=h.rules(),match=h.game();h.picker('',[2,4]);
  const entries=h.entries(),expected=P.catalog(E).filter(entry=>entry.players.some(count=>[2,4].includes(count)));
  assert.deepEqual(entries.filter(entry=>entry.id!=='custom').map(entry=>entry.id).sort(),expected.map(entry=>entry.id).sort());
  assert.ok(entries.some(entry=>entry.players.includes(2)&&!entry.players.includes(4)),'The union keeps two-player-only choices');
  assert.ok(entries.some(entry=>entry.players.includes(4)&&!entry.players.includes(2)),'The union keeps four-player-only choices');
  assert.deepEqual(entries.map(entry=>entry.label),entries.map(entry=>entry.label).sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true})));
  h.picker('pisti',[2,4]);assert.ok(h.entries().length>0);assert.ok(h.entries().every(entry=>entry.name.includes('Pişti')));
  h.picker('',[]);assert.equal(h.entries().length,P.catalog(E).length+1);
  assert.deepEqual(h.rules(),before);assert.deepEqual(h.game(),match);
});

test('Editing a number immediately identifies Custom rules without clearing a preset search',()=>{
  const fields=new Map([
    ['#variation-picker',{value:'classic'}],
    ['#preset-search',{placeholder:'Classic Cassino (2)',value:'cass'}],
    ['.preset-current-value',{textContent:'Classic Cassino (2)'}],
    ['#preset-current-selection',{textContent:'Selected: Classic Cassino (2)'}],
    ['.preset-description',{textContent:'Classic rules'}]
  ]);
  const options=['classic','custom'].map(value=>({dataset:{value},attributes:{},setAttribute(key,value){this.attributes[key]=value;}}));
  const search=fields.get('#preset-search'),attributes=new Map([['aria-describedby','preset-current-selection']]);
  const row={dataset:{ruleKey:'preset'},classList:{toggle(){}},querySelector:()=>null,querySelectorAll:()=>[search],insertAdjacentHTML(){}};
  Object.assign(search,{getAttribute:key=>attributes.get(key)||null,setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),closest:()=>row});
  const ui={querySelector:selector=>fields.get(selector)||null,querySelectorAll:selector=>selector==='.preset-option'?options:selector==='[data-rule-key]'?[row]:[]};
  const h=harness(memory(),E.rulesFor(),ui),match=h.game();
  fields.get('#preset-search').value='cass';
  h.set('sameSuitBonus',2,true);
  assert.equal(h.preset(),'custom');
  assert.equal(fields.get('#variation-picker').value,'custom');
  assert.equal(fields.get('#preset-search').placeholder,'Custom rules');
  assert.equal(fields.get('.preset-current-value').textContent,'Custom rules');
  assert.equal(fields.get('#preset-current-selection').textContent,'Selected: Custom rules');
  assert.equal(fields.get('#preset-search').value,'cass','An in-progress search is retained');
  assert.equal(attributes.get('aria-describedby'),'preset-current-selection','Validation retains the current-preset description');
  assert.deepEqual(options.map(option=>option.attributes['aria-selected']),['false','true']);
  assert.deepEqual(h.game(),match,'The current match is not changed by setup edits');
});

test('Adding and clearing rule conflicts preserves other accessible descriptions',()=>{
  const attributes=new Map([['aria-describedby','face-values-help']]);
  const control={getAttribute:key=>attributes.get(key)||null,setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),closest:()=>row};
  const row={dataset:{ruleKey:'faceMode'},classList:{toggle(){}},querySelector:()=>null,querySelectorAll:()=>[control],insertAdjacentHTML(){}};
  const h=harness(memory(),E.rulesFor(),{querySelectorAll:selector=>selector==='[data-rule-key]'?[row]:[]});
  h.set('faceMode','italian');h.set('sameSuitBonus',2,true);
  assert.equal(attributes.get('aria-describedby'),'face-values-help rule-issues-faceMode');
  assert.equal(attributes.get('aria-invalid'),'true');
  h.set('faceMode','classic');h.set('sameSuitBonus',3,true);
  assert.equal(attributes.get('aria-describedby'),'face-values-help');
  assert.equal(attributes.has('aria-invalid'),false);
});

test('Step editing, reordering and deleting preserve one terminal Begin and a single opening turn',()=>{
  const h=harness();const initial=h.steps()[0];
  h.field(initial.id,'table',6,'number');h.field(initial.id,'hand',3,'number');
  assert.equal(h.preset(),'custom');assert.equal(h.rules().openingSequence[0].table,6);
  h.action('opening-add',{value:'deal'});const deal=h.steps().at(-2);
  h.field(deal.id,'to','others');h.field(deal.id,'hand',2,'number');
  h.action('opening-add',{value:'bid'});h.action('opening-add',{value:'reveal'});h.action('opening-add',{value:'play'});
  assert.deepEqual(h.steps().map(step=>step.kind),['deal','deal','bid','reveal','play','begin']);
  const ids=h.steps().map(step=>step.id);assert.equal(new Set(ids).size,ids.length);
  h.action('opening-add',{value:'play'});assert.equal(h.steps().filter(step=>step.kind==='play').length,1);
  h.action('opening-move',{id:deal.id,direction:'1'});
  assert.deepEqual(h.steps().map(step=>step.kind),['deal','bid','deal','reveal','play','begin']);
  h.action('opening-delete',{id:deal.id});
  assert.deepEqual(h.steps().map(step=>step.kind),['deal','bid','reveal','play','begin']);
  const play=h.steps().find(step=>step.kind==='play');h.action('opening-move',{id:play.id,direction:'1'});
  assert.equal(h.steps().at(-1).kind,'begin');assert.equal(h.steps().filter(step=>step.kind==='begin').length,1);
  assert.equal((h.html().match(/class="sequence-begin"/g)||[]).length,1);
  assert.doesNotMatch(h.html(),/data-action="opening-delete" data-id="begin"/);
});

test('Deal recipients, allocation, card requirements and specified cards edit the selected step only',()=>{
  const h=harness(),first=h.steps()[0];h.field(first.id,'to','chosen');h.recipient(first.id,0,true);h.recipient(first.id,1,true);h.recipient(first.id,0,false);
  assert.deepEqual(h.steps()[0].chosen,[1]);
  h.field(first.id,'pattern','tableSplit');h.field(first.id,'table',5,'number');h.field(first.id,'remainder','uneven');
  assert.equal(h.steps()[0].pattern,'tableSplit');assert.doesNotMatch(h.html(),/data-step="1" data-field="hand"/);
  h.action('opening-add-rule',{id:first.id});h.action('opening-add-rule',{id:first.id});
  h.field(first.id,'condition','limit','select-one',{setting:'openingRequirement',index:'0'});
  h.field(first.id,'limit',1,'number',{setting:'openingRequirement',index:'0'});
  h.field(first.id,'cards','aces','select-one',{setting:'openingRequirement',index:'1'});
  assert.equal(h.steps()[0].rules[0].condition,'limit');assert.equal(h.steps()[0].rules[0].limit,1);assert.equal(h.steps()[0].rules[1].cards,'aces');
  h.action('opening-remove-rule',{id:first.id,index:'0'});assert.equal(h.steps()[0].rules.length,1);assert.equal(h.steps()[0].rules[0].cards,'aces');
  h.field(first.id,'sourceKind','cards');h.field(first.id,'sourceCards','K♦, Q♦, J♦, 9♦, A♠@2','text');
  assert.deepEqual(h.steps()[0].source,{kind:'cards',cards:['D13','D12','D11','D9','S1@2']});
});

test('Opening and during-play replenishment remain separate through saved-variant persistence',()=>{
  const store=memory(),h=harness(store),first=h.steps()[0];
  h.field(first.id,'hand',6,'number');h.field(first.id,'table',4,'number');h.refill('when','turn');h.refill('count',2,'number');
  const opening=h.rules().openingSequence;h.refill('when','empty');h.refill('final','uneven');h.refill('schedule','regular');
  assert.deepEqual(h.rules().openingSequence,opening);
  assert.equal(h.rules().openingSequence[0].hand,6);assert.equal(h.rules().replenishment.count,2);
  const saved=h.save('Six opening, two later');assert.equal(saved.ok,true);const snapshot=h.rules();
  h.choose('scopa');h.choose(saved.id);assert.deepEqual(h.rules(),snapshot);
  const fresh=harness(store);fresh.choose(saved.id);assert.deepEqual(fresh.rules(),snapshot);
  const oldIds=new Set(fresh.steps().map(step=>step.id));fresh.action('opening-add',{value:'deal'});
  assert.ok(!oldIds.has(fresh.steps().at(-2).id),'Reloading saved steps does not reuse an existing identifier');
  assert.deepEqual(fresh.variants()[0].rules.openingSequence,snapshot.openingSequence,'Editing a saved variant does not silently overwrite it');
});

test('Untouched two- and four-player Seep retain their legacy protocol until sequence editing',()=>{
  const h=harness();
  for(const [id,count] of [['seep',4],['seepTwoPlayer',2],['seepThirty',4]]){
    h.choose(id);assert.equal(h.rules().playerCount,count);assert.equal(h.rules().openingSequence,null);
    const steps=h.steps();assert.deepEqual(steps.map(step=>step.kind),['deal','bid','reveal','play','deal','begin']);
    assert.equal(steps[0].to,'opener');assert.equal(steps[0].visible,'down');assert.equal(steps[4].basis,'total');
    assert.equal(steps[4].hand,12);assert.equal(E.validateRules(h.effective()).playable,true);
    h.field(steps[1].id,'min',10,'number');assert.equal(h.rules().openingSequence[1].min,10);
    assert.equal(h.rules().openingSequence[0].visible,'down');assert.equal(h.rules().openingSequence[4].basis,'total');
  }
});

function failedDealUI(initial){
  const throwing={...E,newMatch:()=>{throw Error('No stock satisfies this card requirement.');},nextHand:()=>{throw Error('The remaining stock cannot satisfy the next opening.');}};
  const markup=section('  const SETTING_INFO = {','  function renderMenu()');
  const transitions=section('  function nextHand()','  // All setup entry points share');
  const dialog=section('  function renderDialogBody()','  function renderModal()');
  return new Function('E','initial',`
    let game=initial,draft=E.rulesFor(),draftPreset='custom',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='game',screen='game',modal='settings';
    let checkpoint='preserved undo',pendingBot=17,busy=true,dealing=false,turnInMotion=false,toast='';
    let cancelled=0,cleared=0,persisted=0,rendered=[];
    const app={querySelector:()=>null,querySelectorAll:()=>[]},render=mode=>rendered.push(mode),escapeHtml=String;
    const cancelMotion=()=>cancelled++,clearTimeout=()=>cleared++,persist=()=>persisted++;
    const renderRound=()=>'<p>Previous hand results</p>';
    ${markup}${transitions}${dialog}
    return {start:()=>startNewMatch(draft,false),next:()=>{modal='round';return nextHand();},
      state:()=>({game,draft,checkpoint,pendingBot,busy,cancelled,cleared,persisted,modal,toast,rendered}),
      footer:rulesFooter,dialog:renderDialogBody};
  `)(throwing,initial);
}

test('A failed opening leaves the current match, draft, undo and CPU work intact and announces the error',()=>{
  const original=E.newMatch(E.rulesFor(),()=>.61),snapshot=clone(original),h=failedDealUI(original),before=clone(h.state().draft);
  assert.equal(h.start(),false);const state=h.state();
  assert.equal(state.game,original);assert.deepEqual(state.game,snapshot);assert.deepEqual(state.draft,before);
  assert.equal(state.checkpoint,'preserved undo');assert.equal(state.pendingBot,17);assert.equal(state.busy,true);
  assert.equal(state.cancelled,0);assert.equal(state.cleared,0);assert.equal(state.persisted,0);assert.equal(state.modal,'settings');
  assert.deepEqual(state.rendered,['overlay']);
  assert.match(h.footer(),/<p class="deal-failure" role="alert">Could not complete the opening: No stock satisfies this card requirement\.<\/p>/);
});

test('A failed next hand preserves the completed hand and offers its error inside the existing dialog',()=>{
  const original=E.newMatch(E.rulesFor(),()=>.61);original.phase='roundOver';const snapshot=clone(original),h=failedDealUI(original);
  assert.equal(h.next(),false);const state=h.state();
  assert.equal(state.game,original);assert.deepEqual(state.game,snapshot);assert.equal(state.checkpoint,'preserved undo');
  assert.equal(state.pendingBot,17);assert.equal(state.cancelled,0);assert.equal(state.cleared,0);assert.equal(state.persisted,0);assert.equal(state.modal,'round');
  assert.match(h.dialog(),/<p class="deal-failure" role="alert">Could not deal the next hand: The remaining stock cannot satisfy the next opening\.<\/p><p>Previous hand results<\/p>/);
});

test('Round Sequence uses real allocations, repeat passes and shared deal controls',()=>{
  const h=harness();
  assert.match(h.round(),/4 cards \/ hand - 4 on table - Deck 40\/52/);
  assert.match(h.round(),/Pass 1\/5/);
  assert.match(h.round(),/Deck 32\/52/);
  h.action('opening-round-edit',{id:'@refill'});
  assert.match(h.detail(),/visual-deal-map/);
  h.action('opening-round-size',{delta:'1'});
  assert.equal(h.rules().replenishment.count,5);
  assert.match(h.round(),/Pass 1\/4/);
  h.action('opening-round-fold');
  assert.doesNotMatch(h.round(),/round-nest/);
  h.action('opening-round-fold');
  h.refill('when','never');
  assert.doesNotMatch(h.round(),/round-loop/);
  h.refill('when','turn');
  assert.match(h.round(),/Refill to 5/);
});
test('Round Sequence renders every preset without rewriting its opening or repeat settings',()=>{
  const h=harness();
  for(const entry of P.catalog(E)){
    h.choose(entry.id);const before=h.rules(),html=h.round();
    assert.match(html,/End round/,entry.id);
    assert.doesNotMatch(html,/undefined|NaN|opening-move/,entry.id);
    assert.deepEqual(h.rules(),before,entry.id);
    if(before.seepRules)assert.match(html,/Bid.*Reveal.*Follow the bid/);
    if(before.familyCalls==='ronda')assert.match(html,/Ronda or tringa.*Repeat/);
  }
});
