
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../src/engine.js'),P=require('../src/preset-options.js');
globalThis.FishingPresetOptions=P;
const src=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to,src.indexOf(from)+from.length));
function harness(storage){
  const entries=storage||new Map();
  return new Function('E','entries',`
    let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';
    const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=String;
    const windowMotionEnabled=()=>!app.reduced;
    const isRed=c=>['H','D'].includes(c.suit),prettySuit=c=>c.suit;
    const localStorage={getItem:k=>entries.get(k)||null,setItem:(k,v)=>entries.set(k,v)};
    ${section('  function jokerEmblem()', '  function renderCard(')}
    ${section('  const SETTING_INFO = {','  function renderMenu()')}
    ${section('  function openSettings(',"  app.addEventListener('change'")}
    openSettings('newgame');
    return {app,set:updateDraftSetting,html:renderSettings,popup:renderOpeningDealPopup,steps:openingSteps,rules:()=>draft,act:(action,data)=>openingEditorAction('opening-visual-'+action,{dataset:data}),select:selectVariation,refill:(key,value)=>updateReplenishmentControl({dataset:{field:key},type:'select-one',value}),save:saveNamedVariant,preview:openingPreview};
  `)(E,entries);
}
test('Visual seat and table counters, flipping, and assignment drive the actual deal',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  assert.match(h.html(),/Edit dealt cards/);
  assert.doesNotMatch(h.html(),/class="visual-deal-map"\b|class="visual-deal-map" /);
  assert.equal(h.popup(),'');
  act('open');assert.match(h.popup(),/visual-deal-map/);
  const initial=h.preview().results[0];
  act('count',{group:'all',delta:'1'});
  let plan=h.preview().results[0];
  assert.equal(plan.toTable,initial.toTable+1);
  assert.deepEqual(plan.allocation,initial.allocation.map(n=>n+1));
  act('count',{group:'1',delta:'-1'});
  plan=h.preview().results[0];
  assert.equal(plan.allocation[plan.order[1]],initial.allocation[initial.order[1]]);
  act('select',{group:'table'});assert.match(h.popup(),/visual-deal-card-slot/);
  assert.equal((h.popup().match(/opening-visual-count/g)||[]).length,2);
  assert.doesNotMatch(h.popup(),/Tap a card to flip|Assign a specific card/);
  act('flip',{slot:'table:0'});assert.equal(h.preview().results[0].slots.find(s=>s.key==='table:0').up,false);
  act('pick',{slot:'table:0'});assert.match(h.popup(),/visual-stock-grid/);
  assert.match(h.popup(),/>[?]<\/button>/);assert.doesNotMatch(h.popup(),/\d+ left/);
  act('assign',{card:'S1'});assert.equal(h.preview().results[0].slots.find(s=>s.key==='table:0').card,'S1');
  assert.match(h.popup(),/class="deal-assignment" fill="#123b2b"/);assert.match(h.popup(),/fill="#f5c461"/);
  act('flip',{slot:'table:0'});act('back');act('deck');assert.match(h.popup(),/dealt by step 1/i);
  const deckView=h.popup();
  assert.doesNotMatch(deckView,/deck-cell-count|Counts show assigned/);
  assert.doesNotMatch(deckView,/Available　○ Assigned|Gold = specified/);
  assert.equal((deckView.match(/class="free-copy"/g)||[]).length,51);
  assert.equal((deckView.match(/<i><\/i>/g)||[]).length,1);
  act('back-deck');act('close');assert.equal(h.popup(),'');assert.doesNotMatch(h.html(),/class="visual-deal-map"\b|class="visual-deal-map" /);h.refill('when','turn');
  const state=E.newMatch(h.rules(),()=>.5,0);
  assert.equal(state.table[0].card.id,'S1');
  assert.equal(state.stock.length,38);
  assert.equal(E.checkInvariants(state),null);
});
test('Fixed table counter preserves automatic stock split',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('pattern',{value:'tableSplit'});
  const initial=h.preview().results[0];
  act('count',{group:'table',delta:'1'});
  assert.equal(h.steps()[0].pattern,'tableSplit');
  assert.equal(h.steps()[0].table,initial.toTable+1);
  assert.ok(h.preview().results[0].allocation.every(n=>n===Math.floor((52-initial.toTable-1)/2)));
});
test('Visual opening saves and reloads its explicit card slots',()=>{
  const storage=new Map(),h=harness(storage),id=h.steps()[0].id;
  h.act('select',{id,group:'0'});h.act('pick',{id,slot:'0:0'});h.act('assign',{id,card:'D7'});h.act('flip',{id,slot:'0:0'});
  const expected=JSON.parse(JSON.stringify(h.rules().openingSequence));
  const saved=h.save('Visual opening test');assert.equal(saved.ok,true);
  const fresh=harness(storage);fresh.select(saved.id);
  assert.deepEqual(fresh.rules().openingSequence,expected);
});
const base=E.rulesFor();
const make=openingSequence=>E.normalizeRules({...base,playerCount:2,openingSequence,replenishment:{when:'turn',count:4,final:'equal',schedule:'regular'}});
test('Individual allocations and publicly exposed cards rotate with dealer',()=>{
  const r=make([{kind:'deal',id:'d',hand:4,table:4,visual:{counts:[3,5],table:4,slots:{'0:0':{card:'S1',up:true},'table:1':{card:'D7',up:true}}}},{kind:'begin',id:'begin'}]);
  for(const dealer of [0,1]){
    const s=E.makeState(r,dealer,[],1,()=>.3),first=(dealer+1)%2;
    assert.equal(s.players[first].hand.length,3);assert.equal(s.players[dealer].hand.length,5);
    assert.equal(s.players[first].hand[0].id,'S1');
    assert.ok(s.players[first].exposedCardIds.includes('S1'));
    assert.equal(s.table[1].card.id,'D7');
    assert.equal(s.stock.length,40);assert.equal(E.checkInvariants(s),null);
  }
});
test('A later specified physical card is not taken by an earlier random deal',()=>{
  const r=make([{kind:'deal',id:'first',hand:3,table:2},{kind:'deal',id:'later',hand:1,table:0,visual:{slots:{'1:0':{card:'H13',up:true}}}},{kind:'begin',id:'begin'}]);
  for(let i=0;i<20;i++){
    const s=E.makeState(r,1,[],1,()=>((i*13+5)%97)/97);
    assert.equal(s.players[1].hand.at(-1).id,'H13');assert.equal(E.checkInvariants(s),null);
  }
});
test('Duplicate physical assignments and un-revealed loose table cards are rejected',()=>{
  const duplicate=make([{kind:'deal',hand:2,table:2,visual:{slots:{'0:0':{card:'S1'},'1:0':{card:'S1'}}}},{kind:'begin'}]);
  assert.equal(E.openingSequencePreview(duplicate).valid,false);
  const concealed={kind:'deal',hand:4,table:3,visual:{slots:{'table:0':{up:false},'table:2':{up:false}}}};
  assert.equal(E.openingSequencePreview(make([concealed,{kind:'begin'}])).valid,false);
  const reveal=make([concealed,{kind:'reveal',amount:'all'},{kind:'begin'}]);
  assert.equal(E.openingSequencePreview(reveal).valid,true);
  assert.equal(E.makeState(reveal,1).table.length,3);
});

test('Deal map has distinct seat and table cells with a separate stock button for every player count',()=>{
  for(let n=2;n<=6;n++){
    const h=harness();h.set('playerCount',n);
    const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
    act('open');let html=h.popup();
    assert.match(html,new RegExp('data-player-count="'+n+'"'));
    assert.equal((html.match(/data-seat-color=/g)||[]).length,n+1);
    const positions=[...html.matchAll(/style="grid-column:(\d);grid-row:(\d) \/ span (\d)" data-deal-group="([^"]+)"/g)];
    assert.equal(positions.length,n+1);
    const occupied=new Set();
    for(const [,column,row,span] of positions)for(let i=0;i<Number(span);i++){
      const cell=column+':'+(Number(row)+i);assert.ok(!occupied.has(cell),cell);occupied.add(cell);
    }
    const plan=h.preview().results[0];
    assert.ok(plan);
    assert.equal(plan.allocation.length,n);
    assert.equal(plan.before-plan.toTable-plan.allocation.reduce((sum,count)=>sum+count,0),plan.after);
    act('count',{group:'all',delta:'1'});
    const next=h.preview().results[0];
    assert.equal(next.after,plan.after-n-1);
    act('select',{group:String(n-1)});assert.match(h.popup(),/visual-deal-card-slot/);
    act('back');assert.match(h.popup(),/visual-deal-map/);
    if(n===6){
      h.set('teamMode','pairs');html=h.popup();
      for(const color of ['#346da8','#ac4847','#367c55'])assert.equal((html.match(new RegExp('data-seat-color="'+color+'"','g'))||[]).length,2);
    }
  }
  const css=fs.readFileSync(path.join(__dirname,'../src/rules-menu.css'),'utf8');
  assert.match(css,/\.visual-deal-map\s*\{[^}]*display: grid;[^}]*background: var\(--rules-card\)/);
  assert.match(css,/\.opening-deal-popup \.dialog \{[^}]*height: min\(94dvh, 860px\)/);
});

test('Changing the number of players clears old visual counts and assignments in either direction',()=>{
  for(const [from,to] of [[2,6],[6,2],[3,4],[4,3],[5,6],[6,5]]){
    const h=harness();h.set('playerCount',from);
    // Equal final hands cannot divide 48 cards among five; use the legitimate
    // unequal-hand policy so we can isolate opening allocation behavior.
    h.refill('final','uneven');
    const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
    act('open');act('count',{group:'all',delta:'1'});
    act('select',{group:String(from-1)});act('pick',{slot:(from-1)+':0'});
    act('assign',{card:'S1'});act('flip',{slot:(from-1)+':0'});
    assert.equal(h.steps()[0].visual.counts.length,from);
    assert.equal(h.steps()[0].visual.slots[(from-1)+':0'].card,'S1');
    assert.match(h.html(),/Changing player count resets customized opening card allocations and assignments/);
    const before=JSON.stringify(h.rules().openingSequence);
    h.set('playerCount',from);assert.equal(JSON.stringify(h.rules().openingSequence),before);
    h.set('playerCount',to);
    assert.equal(h.popup(),'');assert.equal(h.steps()[0].visual,undefined);
    const result=h.preview().results[0];
    assert.deepEqual(result.allocation,Array(to).fill(4));
    assert.equal(result.toTable,4);assert.equal(result.after,52-4*(to+1));
    assert.ok(result.slots.every(slot=>slot.card==null&&slot.up===(slot.group==='table')));
    assert.equal(E.validateRules(h.rules()).playable,true);
    const state=E.makeState(h.rules(),to-1,[],1,()=>.5);
    assert.equal(E.checkInvariants(state),null);
    assert.equal(state.players.length,to);
    assert.ok(state.players.every(player=>player.hand.length===4));
  }
});
test('An older saved visual allocation with no reset metadata is repaired when player count changes',()=>{
  const storage=new Map(),h=harness(storage),id=h.steps()[0].id;
  h.act('count',{id,group:'all',delta:'1'});
  h.act('pick',{id,slot:'table:0'});h.act('assign',{id,card:'D7'});
  delete h.rules().openingSequence[0].visual.allocationDefault;
  const saved=h.save('Old opening');assert.equal(saved.ok,true);
  const fresh=harness(storage);fresh.select(saved.id);
  assert.equal(fresh.steps()[0].visual.counts.length,2);
  fresh.set('playerCount',6);
  assert.equal(fresh.steps()[0].visual,undefined);
  assert.equal(E.validateRules(fresh.rules()).playable,true);
  assert.deepEqual(fresh.preview().results[0].allocation,Array(6).fill(4));
});
test('Opening reset keeps custom sequence structure, card requirements, replenishment, and other settings',()=>{
  const h=harness();
  h.set('winningScore',42);h.refill('when','turn');
  h.rules().openingSequence=[
    {id:'custom-first',kind:'deal',to:'all',pattern:'fixed',hand:2,table:2,rules:[{target:'table',condition:'exclude',cards:'jacks',action:'replace',placement:'bottom',timing:'before'}]},
    {id:'custom-later',kind:'deal',to:'all',pattern:'fixed',hand:2,table:1},
    {id:'begin',kind:'begin'}
  ];
  h.act('count',{id:'custom-first',group:'all',delta:'1'});
  h.act('pick',{id:'custom-first',slot:'table:0'});h.act('assign',{id:'custom-first',card:'S1'});
  h.act('count',{id:'custom-later',group:'0',delta:'1'});
  h.act('pick',{id:'custom-later',slot:'table:0'});h.act('assign',{id:'custom-later',card:'D7'});
  h.set('playerCount',6);
  assert.deepEqual(h.steps().map(step=>step.id),['custom-first','custom-later','begin']);
  assert.equal(h.steps()[0].rules[0].cards,'jacks');
  assert.equal(h.steps()[0].visual,undefined);assert.equal(h.steps()[1].visual,undefined);
  assert.deepEqual(h.preview().results[0].allocation,Array(6).fill(2));
  assert.deepEqual(h.preview().results[1].allocation,Array(6).fill(2));
  assert.equal(h.rules().winningScore,42);assert.equal(h.rules().replenishment.when,'turn');
});
test('Changing player count recalculates automatic stock splits and restores their table default',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('pattern',{value:'tableSplit'});
  act('count',{group:'table',delta:'1'});
  assert.equal(h.steps()[0].table,5);
  h.set('playerCount',4);
  assert.equal(h.steps()[0].pattern,'tableSplit');
  assert.equal(h.steps()[0].table,4);
  assert.deepEqual(h.preview().results[0].allocation,[12,12,12,12]);
  assert.equal(h.preview().results[0].after,0);
});
test('Player-count reset discards concrete chosen-seat lists and explicit custom source cards',()=>{
  const h=harness();
  h.rules().openingSequence=[
    {id:'custom-chosen',kind:'deal',to:'chosen',chosen:[0,1],hand:1,table:0,source:{kind:'cards',cards:['S1','D7']}},
    {id:'begin',kind:'begin'}
  ];
  h.set('playerCount',6);
  const step=h.steps()[0];assert.equal(step.to,'all');assert.deepEqual(step.chosen,[]);assert.deepEqual(step.source,{kind:'stock'});
  assert.deepEqual(h.preview().results[0].allocation,Array(6).fill(1));
});

test('Deal editor animates actual slot changes in both directions, including grouped and rapid changes',()=>{
  const h=harness();h.set('playerCount',6);
  const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('open');
  const flights=[],live=new Set();
  const shifts=[];
  const identity={a:1,b:0,c:0,d:1,e:0,f:0,inverse(){return this;},multiply(m){return m;},
    translate(e,f){return {...this,e,f};},scale(){return this;},rotate(){return this;}};
  const svg={getScreenCTM:()=>identity};
  const layer={...svg,animate(){},appendChild(node){live.add(node);node.parentNode=this;}};
  function animate(frames,timing){
    const effect={frames,timing,cancel(){}};
    if(timing.duration===205)shifts.push(frames);
    else flights.push(effect);
    return effect;
  }
  const editor={querySelector:q=>q==='.deal-flight-layer'?layer:svg,querySelectorAll:()=>{
    const slots=[...h.popup().matchAll(/data-deal-slot="([^"]+)"/g)];
    return slots.map(([_,dealSlot],i)=>({
      parentNode:svg,dataset:{dealSlot},closest:()=>null,animate,
      getScreenCTM:()=>({...identity,e:i*20-slots.length*10}),
      cloneNode:()=>({animate,removeAttribute(){},remove(){live.delete(this);}})
    }));
  }};
  h.app.querySelector=selector=>selector.includes('.visual-deal-editor')?editor:null;
  const change=(group,delta)=>act('count',{group,delta:String(delta)});
  change('all',1);assert.equal(flights.length,7);assert.equal(live.size,0);
  assert.ok(shifts.length>0);assert.notEqual(shifts[0][0].transform,shifts[0][1].transform);
  assert.doesNotMatch(section('  function animateDealChange','  function commitVisualCount'),/deal-gold|#f5c461/);
  change('all',-1);assert.equal(flights.length,14);assert.equal(live.size,7);
  for(const f of flights.slice(0,7))assert.match(f.frames[0].transform,/,27,38\)$/);
  for(const f of flights.slice(7))assert.match(f.frames[1].transform,/,27,38\)$/);
  change('0',1);change('0',-1);change('table',1);change('table',-1);
  act('select',{group:'1'});change('1',1);change('1',-1);assert.equal(flights.length,18);
  act('back');change('1',1);change('1',-1);
  assert.equal(flights.length,20);
  flights.filter(f=>f.onfinish).forEach((f,i)=>i%2?f.onfinish():f.oncancel());assert.equal(live.size,0);
  h.app.reduced=true;change('1',1);assert.equal(flights.length,20);
});
test('Deck shows undealt only, global controls are unnumbered and reset restores just the deal',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('open');const start=h.preview().results[0].after;
  assert.match(h.popup(),new RegExp('>'+start+'/52<'));
  assert.doesNotMatch(h.popup(),/All players \+ table|polar-seat|7–8/);
  act('count',{group:'0',delta:'1'});
  assert.match(h.popup(),new RegExp('>'+(start-1)+'/52<'));
  act('reset');assert.equal(h.preview().results[0].after,start);
});

test('Six hands plus table can exhaust the deck and return one card without losing a slot',()=>{
  const h=harness();h.set('playerCount',6);
  const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('open');
  for(let i=0;i<3;i++)act('count',{group:'all',delta:1});
  for(const group of ['0','1','2'])act('count',{group,delta:1});
  const html=h.popup();
  assert.match(html,/>0\/52</);
  assert.equal((html.match(/data-deal-slot=/g)||[]).length,52);
  assert.equal((html.match(/data-deal-count="8"/g)||[]).length,3);
  assert.equal((html.match(/data-deal-count="7"/g)||[]).length,4);
  act('count',{group:'table',delta:1});assert.equal(h.preview().results[0].after,0);
  act('count',{group:'table',delta:-1});assert.match(h.popup(),/>1\/52</);
  act('count',{group:'table',delta:1});assert.match(h.popup(),/>0\/52</);
});

test('Personal cards move between zones without changing identity and only table cards flip',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  const slot='1:0',get=()=>h.preview().results[0].slots.find(s=>s.key===slot);
  act('open');act('select',{group:'1'});
  assert.equal((h.popup().match(/opening-visual-count/g)||[]).length,4);
  assert.doesNotMatch(h.popup(),/deal-grip|deal-fingers|>Change<|>Assign</);
  assert.match(h.popup(),/class="deal-owner" style="background:#346da8/);
  assert.match(h.popup(),/data-zone="hand"/);
  act('flip',{slot});assert.equal(get().up,false);assert.ok(!get().onTable);
  act('move',{slot});assert.equal(get().up,true);assert.equal(get().onTable,true);
  act('pick',{slot});act('assign',{card:'D7'});
  act('flip',{slot});assert.equal(get().up,false);assert.equal(get().onTable,true);
  assert.ok(h.preview().warnings.some(t=>t.includes('preview-only')));
  act('back');act('count',{group:'1',delta:'1'});
  assert.match(h.popup(),/class="deal-assignment" fill="#123b2b"/);
  assert.doesNotMatch(h.popup(),/rx="3" fill="#346da8"/);
  act('select',{group:'1'});
  assert.match(h.popup(),/class="deal-assignment".*?>7<\/text><text [^>]+>♦<\/text>/);
  assert.equal((h.popup().match(/class="deal-quiet"/g)||[]).length,1);
  assert.match(h.popup(),/rx="3" fill="#f5c461"/);
  act('flip',{slot});assert.equal(get().up,true);
  act('flip',{slot});act('move',{slot});
  assert.equal(get().up,false);assert.ok(!get().onTable);assert.equal(get().card,'D7');
  assert.doesNotMatch(h.popup(),/class="deal-quiet"/);
  act('back');act('select',{group:'table'});
  for(const up of [false,true]){
    act('flip',{slot:'table:0'});assert.equal(h.preview().results[0].slots.find(s=>s.key==='table:0').up,up);
    assert.doesNotMatch(h.popup(),/data-zone="hand"/);
  }
});
test('Separate zone counters preserve the other pile, including assigned blind cards',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  const cards=()=>h.preview().results[0].slots.filter(s=>s.group==='0');
  const count=(zone,delta)=>act('count',{group:'0',zone,delta});
  act('open');act('select',{group:'0'});
  count('personal',-1);assert.equal(cards().length,4);
  count('personal',1);assert.equal(cards()[4].up,true);
  act('flip',{slot:'0:4'});act('pick',{slot:'0:4'});act('assign',{card:'S7'});
  count('hand',-1);assert.equal(cards()[3].card,'S7');
  assert.ok(cards()[3].onTable&&!cards()[3].up);
  count('hand',1);assert.ok(!cards()[4].up&&!cards()[4].onTable);
  act('pick',{slot:'0:4'});act('assign',{card:'H10'});
  count('personal',-1);assert.equal(cards().length,4);
  assert.equal(cards()[3].card,'H10');assert.ok(!cards()[3].onTable);
  assert.ok(!cards().some(s=>s.card==='S7'));
});
test('Fish stay centered with identical artwork in the detail view and crowded fans',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('open');
  for(let i=0;i<4;i++)act('count',{group:'0',delta:'1'});
  assert.equal((h.popup().match(/class="deal-grip"/g)||[]).length,2);
  assert.doesNotMatch(h.popup(),/rx="3" fill="#346da8"/);
  act('select',{group:'0'});
  for(let i=0;i<8;i++){act('move',{slot:'0:'+i});act('flip',{slot:'0:'+i});}
  act('back');
  const art=/<g transform="scale\(1.1\)"><path fill="currentColor"/g;
  assert.equal((h.popup().match(art)||[]).length,8);
  act('select',{group:'0'});assert.equal((h.popup().match(art)||[]).length,8);
});
test('Random hand and face-up table defaults respect a concealed preset on add and reset',()=>{
  for(const preset of ['classic','seepTwoPlayer']){
    const h=harness();h.select(preset);
    const step=h.steps()[0],id=step.id,act=(action,data={})=>h.act(action,{id,...data});
    const verify=()=>{
      const slots=h.preview().results[0].slots;
      assert.ok(slots.some(s=>s.group==='table')&&slots.some(s=>s.group!=='table'));
      for(const s of slots){
        assert.equal(s.card,null);assert.ok(!s.onTable);
        assert.equal(s.up,s.group==='table'&&preset==='classic');
      }
    };
    act('open');verify();
    act('count',{group:'table',delta:'1'});verify();
    act('count',{group:'all',delta:'1'});verify();
    act('flip',{slot:'table:0'});act('reset');verify();
  }
});
test('A single grip surrounds held cards, and table cards remain in one line',()=>{
  const h=harness(),id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
  act('open');
  for(let i=0;i<6;i++)act('count',{group:'all',delta:1});
  const html=h.popup();
  assert.equal((html.match(/class="deal-grip"/g)||[]).length,2);
  for(const hand of html.split('class="deal-fingers"').slice(1)){
    assert.ok(hand.indexOf('data-line="hand"')>=0);
    assert.ok(hand.indexOf('class="deal-grip"')>hand.indexOf('data-line="hand"'));
  }
  assert.ok(html.includes('<span>You</span><b>10</b>'));
  assert.equal((html.match(/data-line="table"/g)||[]).length,1);
  assert.equal((html.match(/data-deal-slot="table:/g)||[]).length,10);
});
test('Upper fan indices face their seat on the visible right edge, including assigned tens',()=>{
  for(const count of [2,3,4,5,6]){
    const h=harness();h.set('playerCount',count);
    const id=h.steps()[0].id,act=(action,data={})=>h.act(action,{id,...data});
    const group=String(h.preview().results[0].order.indexOf(Math.floor(count/2))),slot=group+':0';
    act('open');act('select',{group});act('pick',{slot});act('assign',{card:'H10'});
    for(const state of ['Hand','Exposed','Blind']){
      if(state!=='Hand'){act('select',{group});act(state==='Exposed'?'move':'flip',{slot});}
      act('back');
      const art=h.popup().split('data-deal-slot="'+slot+'"')[1].split('</g>')[0];
      assert.match(art,/<text x="10.8"[^>]*>10<\/text><text x="10.8"[^>]*>♥<\/text>/);
      assert.doesNotMatch(art,/transform="rotate\(180\)"/);
    }
  }
});
test('Overlapping hands stay centered, with one clear gap before personal table cards',()=>{
  const offsets=new Function(section('  function fanOffsets(', '  function positionDealMap(')+';return fanOffsets')();
  for(const n of [1,4,8,15,52,108]){
    for(const held of [0,Math.floor(n/2),n]){
      const line=offsets(held,n-held,122,false);
      assert.equal(line.length,n);
      assert.ok(Math.abs(line[0]+line.at(-1))<1e-6);
      for(let i=1;i<n;i++){
        const delta=line[i]-line[i-1];
        if(i===held)assert.ok(Math.abs(delta-49)<1e-6);
        else assert.ok(delta>0&&delta<36);
      }
    }
  }
});
test('The picker waits for the second tap and never flips a held card',()=>{
  const actions=[],timers=new Map();
  let next=1;
  const tap=new Function('openingVisualAction','setTimeout','clearTimeout',
    section('  let pendingDealTap=',"  app.addEventListener('pointerdown'")+';return tapDealCard')(
    action=>actions.push(action),fn=>{timers.set(++next,fn);return next;},id=>timers.delete(id));
  const card={isConnected:true,closest:()=>null};
  tap(card,{detail:1});assert.deepEqual(actions,[]);
  tap(card,{detail:2});assert.deepEqual(actions,['flip']);assert.equal(timers.size,0);
  tap(card,{detail:1});
  for(const fn of timers.values())fn();
  assert.deepEqual(actions,['flip','pick']);
  const held={isConnected:true,closest:()=>({})};
  tap(held,{detail:1});tap(held,{detail:2});
  assert.deepEqual(actions,['flip','pick','pick']);
});

test('Opening timeline keeps distribution and card requirements inside Edit Deal options',()=>{
  const h=harness(),id=h.steps()[0].id;
  assert.match(h.html(),/opening-track/);
  assert.doesNotMatch(h.html(),/End of opening sequence|visual-deal-options|<span>Card requirements<\/span>/);
  h.act('open',{id});
  h.act('options',{id});
  assert.match(h.popup(),/Distribution rules/);
  assert.match(h.popup(),/Card requirements/);
  h.act('seating',{id});
  assert.match(h.popup(),/visual-deal-map/);
});

test('You deal, the opponent cuts and leads, and only checked targets have highlights',()=>{
 const h=harness(),id=h.steps()[0].id;
 h.act('open',{id});
 assert.deepEqual(h.preview().results[0].order,[1,0]);
 const state=E.newMatch(h.rules(),()=>.5,0);
 assert.equal(state.dealer,0);
 assert.equal(state.turn,1);
 assert.match(h.popup(),/aria-label="Cutter, Opening player".*?Bot 1: 4 cards/);
 assert.match(h.popup(),/aria-label="Dealer".*?You: 4 cards/);
 h.act('rule',{id,index:'0'});
 for(const group of ['0','1','table']){
   assert.equal((h.popup().match(/deal-target-highlight/g)||[]).length,3);
   h.act('toggle-target',{id,group});
   assert.equal((h.popup().match(/deal-target-highlight/g)||[]).length,2);
   h.act('select',{id,group});
 }
});
