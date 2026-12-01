const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)+from.length));
const clone=value=>JSON.parse(JSON.stringify(value));
function memory(){const values=new Map();return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};}
function harness(storage=memory(),current=E.rulesFor(),customRules=null){
  const markup=section('  const SETTING_INFO = {','  function renderMenu()');
  const state=section('  function openSettings(',"  app.addEventListener('change'");
  const startAction=section("    if (action === 'apply-settings' && modal === 'settings') {","    if (action === 'hand')");
  return new Function('E','localStorage','current','customRules',`
    let game={rules:current},draft=null,draftPreset='classic',customDraft=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';
    const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=String,confirm=()=>true,saveCustomRules=()=>{};
    function startNewMatch(rules){game={rules:E.normalizeRules(rules)};modal='';draft=null;}
    ${markup}${state}
    function play(){const action='apply-settings';${startAction}}
    return {open:openSettings,choose:selectVariation,set:updateDraftSetting,play,save:saveNamedVariant,remove:removeNamedVariant,
      rules:()=>JSON.parse(JSON.stringify(draft)),effective:effectiveDraftRules,preset:()=>draftPreset,source:()=>savedVariantSource,
      snapshot:()=>JSON.parse(JSON.stringify({game,customRules})),variants:()=>JSON.parse(JSON.stringify(savedVariants))};
  `)(E,storage,clone(current),customRules&&clone(customRules));
}

test('New Game defaults to each last-played named variation and retains its difficulty',()=>{
  for(const preset of E.PRESET_CATALOG.filter(p=>p.status==='playable')){
    const h=harness(memory(),E.rulesFor(preset.id,{difficulty:'expert'}));
    for(const origin of ['newgame','home','game']){
      h.open(origin);assert.equal(h.preset(),preset.id,preset.name+' / '+origin);
      assert.equal(h.rules().difficulty,'expert');
    }
  }
});

test('Browsing or canceling edits does not replace the last played variation',()=>{
  const h=harness(memory(),E.rulesFor('royal'));
  h.open('newgame');h.choose('seep');h.open('newgame');
  assert.equal(h.preset(),'royal');
  h.set('handSize',6);assert.equal(h.preset(),'custom');
  h.open('home');assert.equal(h.preset(),'royal');assert.equal(h.rules().handSize,4);
  assert.equal(h.snapshot().game.rules.name,E.PRESETS.royal.name);
});

test('Starting a new variation updates the default in memory and after a persisted-match reload',()=>{
  const store=memory(),h=harness(store);
  h.open('newgame');h.choose('escoba');h.play();h.open('newgame');
  assert.equal(h.preset(),'escoba');
  const saved=h.snapshot(),fresh=harness(store,saved.game.rules,saved.customRules);
  fresh.open('newgame');assert.equal(fresh.preset(),'escoba');
});

test('Explicit Custom identity survives even when its rules equal a named preset',()=>{
  const store=memory(),h=harness(store);
  h.open('newgame');h.choose('custom');h.play();h.open('newgame');
  assert.equal(h.preset(),'custom');assert.equal(h.rules().name,'Custom Fishing');
  const saved=h.snapshot(),fresh=harness(store,saved.game.rules,saved.customRules);
  fresh.open('newgame');assert.equal(fresh.preset(),'custom');
});

test('Last-played custom rules restore disabled preferences without borrowing an unrelated snapshot',()=>{
  const h=harness();h.open('newgame');
  h.set('subtractiveBuilds',true);h.set('negativeBuilds',true);h.set('subtractiveBuilds',false);h.play();
  assert.equal(h.snapshot().game.rules.negativeBuilds,false);
  h.open('newgame');assert.equal(h.rules().negativeBuilds,true);assert.equal(h.effective().negativeBuilds,false);
  h.set('subtractiveBuilds',true);assert.equal(h.effective().negativeBuilds,true);
  const saved=h.snapshot();
  const unrelated=E.rulesFor('royal',{name:'Custom Fishing',handSize:8});
  const fresh=harness(memory(),saved.game.rules,unrelated);fresh.open('newgame');
  assert.equal(fresh.preset(),'custom');assert.equal(fresh.rules().handSize,4);assert.equal(fresh.rules().royal,false);
});

test('Last-played saved variants retain their identity and raw preferences after reopening',()=>{
  const store=memory(),h=harness(store);h.open('newgame');
  h.set('subtractiveBuilds',true);h.set('negativeBuilds',true);h.set('subtractiveBuilds',false);
  const entry=h.save('My houses');assert.equal(entry.ok,true);h.play();
  h.open('newgame');assert.equal(h.preset(),entry.id);assert.equal(h.rules().negativeBuilds,true);
  const saved=h.snapshot(),fresh=harness(store,saved.game.rules,saved.customRules);
  fresh.open('newgame');assert.equal(fresh.preset(),entry.id);assert.equal(fresh.source(),entry.id);
});

test('Changing or deleting a saved variant preserves the actual played configuration as Custom',()=>{
  const store=memory(),h=harness(store);h.open('newgame');h.set('handSize',6);
  const entry=h.save('Six cards');h.play();
  h.open('newgame');h.set('handSize',8);assert.equal(h.save('Eight cards',entry.id).ok,true);
  h.open('newgame');assert.equal(h.preset(),'custom');assert.equal(h.rules().handSize,6);
  assert.equal(h.source(),entry.id);assert.equal(h.rules().savedVariantId,undefined);
  assert.equal(h.remove(entry.id).ok,true);h.open('newgame');
  assert.equal(h.preset(),'custom');assert.equal(h.rules().handSize,6);assert.equal(h.source(),null);
  const saved=h.snapshot(),fresh=harness(store,saved.game.rules,saved.customRules);
  fresh.open('newgame');assert.equal(fresh.preset(),'custom');assert.equal(fresh.rules().handSize,6);
});

test('Initial install still opens Classic and legacy custom preferences remain available',()=>{
  const h=harness(memory(),E.rulesFor(),E.rulesFor('royal',{name:'Custom Fishing',handSize:6}));
  h.open('newgame');assert.equal(h.preset(),'classic');
  h.choose('custom');assert.equal(h.rules().royal,true);assert.equal(h.rules().handSize,6);
});

test('A fresh setup resets a named range to its minimum without modifying the current match',()=>{
  const h=harness();h.open('newgame');h.set('playerCount',4);h.play();
  assert.equal(h.snapshot().game.rules.playerCount,4);
  h.open('newgame');assert.equal(h.preset(),'classic');assert.equal(h.rules().playerCount,2);
  assert.equal(h.snapshot().game.rules.playerCount,4,'Opening the next setup does not alter the game being resumed');
});

test('New count-specific preset identities survive start, cancellation and persisted-match reload',()=>{
  const P=globalThis.FishingPresetOptions;
  for(const baseId of ['scopa','chineseTen','pisti']){
    const entry=P.catalog(E).find(option=>option.baseId===baseId&&option.id!==baseId&&option.status==='playable');
    assert.ok(entry,baseId+' has a distinct eligible variant');
    const store=memory(),h=harness(store);h.open('newgame');h.choose(entry.id);h.play();
    const snapshot=h.snapshot();h.open('newgame');assert.equal(h.preset(),entry.id);
    h.choose('classic');h.open('newgame');assert.equal(h.preset(),entry.id,'Browsing did not replace the played identity');
    const fresh=harness(store,snapshot.game.rules,snapshot.customRules);fresh.open('newgame');
    assert.equal(fresh.preset(),entry.id);assert.equal(fresh.rules().playerCount,Math.min(...entry.players));
  }
});
