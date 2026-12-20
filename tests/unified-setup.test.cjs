const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
function harness(saved=null,current=E.rulesFor(),ui=null){
  const markup=app.slice(app.indexOf('  const SETTING_INFO = {'),app.indexOf('  function renderMenu()'));
  const state=app.slice(app.indexOf('  function openSettings('),app.indexOf("  app.addEventListener('change'"));
  return new Function('E','customRules','current','ui',"let game={rules:current},hasSavedMatch=true,draft=null,draftPreset='classic',customDraft=null;let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';const app=ui||{querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=String;function startNewMatch(rules){game={rules:E.normalizeRules(rules)};modal='';draft=null;}"+markup+state+"return {open:openSettings,navigate:navigateNewGame,back:backNewGame,previous:startPreviousRules,played:()=>game.rules,choose:selectVariation,set:updateDraftSetting,html:renderSettings,info:difficultyExplanation,difficulty:v=>{draft.difficulty=v;},issues:()=>{rulesIssuesOpen=true;},rules:()=>({...draft}),preset:()=>draftPreset,effective:effectiveDraftRules,reset:resetDefaults,jump:jumpToRule,stage:()=>newGameStage,section:()=>rulesSection,picker:(open,filter=false)=>{presetPickerOpen=open;presetFilterOpen=filter;}};")(E,saved,current,ui);
}
const make=()=>{const h=harness();h.open('newgame');return h;};
const blocked=h=>/data-action="apply-settings"[^>]*disabled/.test(h.html());
test('Search includes all studied games; ten rule tabs have no duplicate settings',()=>{
 const h=make(),html=h.html();
 const tabs=['players','deck','deal','values','capture','build','turn','score','lab','troubleshooting'];
 assert.equal((html.match(/data-setting="preset"/g)||[]).length,1);
 assert.equal((html.match(/data-action="setup-difficulty"/g)||[]).length,4);
 assert.equal((html.match(/data-action="apply-settings"/g)||[]).length,1);
 assert.equal((html.match(/role="tab"/g)||[]).length,tabs.length);
 assert.equal((html.match(/role="tabpanel"/g)||[]).length,tabs.length);
 assert.equal((html.match(/aria-selected="true"/g)||[]).length,1);
 for(const k of ['deckPreset','winningScore','forcedCapture','builds','faceMode','scoreMode','seepVariant'])assert.equal((html.match(new RegExp('data-setting="'+k+'"','g'))||[]).length,1,k);
 assert.equal((html.match(/data-action="customize-deck"/g)||[]).length,1);
 assert.doesNotMatch(html,/data-setting="(?:deckMode|deckCards|deckSize|packCount|jokerSet|jokerCount)"/);
 assert.match(html,/id="preset-search"[^>]*role="combobox"/);assert.doesNotMatch(html,/data-setting="biddingMode"/);
 assert.equal((html.match(/class="sequence-begin"/g)||[]).length,1);
 assert.deepEqual([...html.matchAll(/data-action="rules-tab" data-value="([^"]+)"/g)].map(match=>match[1]),tabs);
});
test('Each CPU level has an actual policy description',()=>{
 const h=make(),help=h.info();for(const [,title,desc] of E.DIFFICULTY_INFO){assert.ok(help.includes(title));assert.ok(help.includes(desc));}
 h.difficulty('expert');h.choose('suipi');assert.equal(h.rules().difficulty,'expert');
});
test('All presets load; research previews cannot start or accidentally become Custom',()=>{
 const h=make();for(const p of globalThis.FishingPresetOptions.catalog(E)){h.choose(p.id);assert.deepEqual(h.rules(),{...globalThis.FishingPresetOptions.rulesFor(E,p.id),presetEntryId:p.id});assert.equal(blocked(h),p.status==='preview',p.name);}
 h.choose('suipi');assert.equal(h.rules().handSize,8);assert.equal(h.rules().matchDeals,2);
 h.choose('diloti');assert.equal(h.rules().scoreProfile,'diloti');assert.equal(h.rules().sweepPoints,10);
 h.choose('zwicker');assert.doesNotMatch(h.html(),/Research preview/);assert.equal(blocked(h),false);
 h.choose('skwitz');assert.match(h.html(),/Research preview/);h.set('handSize',8);assert.equal(h.preset(),'skwitz');
});
test('Custom editing and dependency preferences remain functional',()=>{
 const h=make();h.difficulty('hard');h.choose('royal');h.set('handSize',8);h.set('winningScore',31);
 assert.equal(h.preset(),'custom');h.choose('scopa');h.choose('custom');assert.equal(h.rules().handSize,8);assert.equal(h.rules().difficulty,'hard');
 h.set('mergeSameValue',true);h.set('multipleBuilds',false);assert.equal(h.effective().mergeSameValue,false);
 h.set('multipleBuilds',true);assert.equal(h.effective().mergeSameValue,true);
 h.set('builds',false);assert.equal(h.effective().multipleBuilds,false);h.set('builds',true);assert.equal(h.effective().mergeSameValue,true);
 h.set('directCapture',false);h.set('additiveCapture',false);assert.equal(blocked(h),true);h.issues();assert.match(h.html(),/data-action="rules-jump" data-value="capture"/);
 h.set('directCapture',true);assert.equal(blocked(h),false);
});
test('Legacy saved rule aliases survive',()=>{
 const h=harness(E.rulesFor('classic',{royalAces:true,drawMode:true,buildAnything:true}));h.open('newgame');h.choose('custom');
 assert.match(h.html(),/value="14" selected/);assert.match(h.html(),/data-setting="replenishmentField"/);assert.match(h.html(),/value="turn" selected/);
 h.set('buildObligation',true);assert.equal(h.rules().buildAnything,false);
});

test('New Game offers a direct restart and an ordered customization hub',()=>{
 const h=harness(null,E.rulesFor('classic',{playerCount:4,difficulty:'expert'}));
 h.open('newgame','choice');
 assert.match(h.html(),/Use Previous Rules/);assert.match(h.html(),/Customize/);
 assert.doesNotMatch(h.html(),/data-action="apply-settings"|data-setting="preset"/);
 h.previous();assert.equal(h.played().playerCount,4);assert.equal(h.played().difficulty,'expert');
 h.open('newgame','choice');h.navigate('customize');
 assert.deepEqual([...h.html().matchAll(/data-action="new-game-category" data-value="([^"]+)"/g)].map(m=>m[1]),['preset','players','deck','deal','turn','values','capture','build','score']);
 assert.match(h.html(),/Start Game/);
 h.navigate('preset');assert.match(h.html(),/id="preset-search"/);assert.doesNotMatch(h.html(),/data-setting="deckPreset"/);
 h.choose('classic');h.back();h.navigate('category','deal');
 assert.match(h.html(),/id="rules-area-deal"/);assert.doesNotMatch(h.html(),/id="rules-area-score"/);
 h.set('handSize',6);h.back();h.navigate('category','deal');assert.equal(h.rules().handSize,6);
 h.back();h.back();assert.match(h.html(),/Use Previous Rules/);
 h.back();assert.equal(h.stage(),'');
});

test('Only the customization hub has game actions; all main submenus have their own reset',()=>{
  const h=harness();h.open('newgame','choice');h.navigate('customize');
  assert.match(h.html(),/data-action="reset-defaults" data-value="all"/);
  assert.equal((h.html().match(/data-action="apply-settings"/g)||[]).length,1);
  assert.doesNotMatch(h.html(),/>Cancel<\/button>/);
  assert.match(h.html(),/data-action="new-game-back"/);
  assert.doesNotMatch(h.html(),/aria-label="Close game setup"/);
  for(const key of ['preset','players','deck','deal','turn','values','capture','build','score']){
    h.navigate(key==='preset'?'preset':'category',key);
    const html=h.html();
    assert.equal((html.match(/data-action="reset-defaults"/g)||[]).length,1,key);
    assert.ok(html.includes('data-action="reset-defaults" data-value="'+key+'"'),key);
    assert.doesNotMatch(html,/data-action="apply-settings"|>Cancel<\/button>/,key);
  }
});
test('Category resets restore preset defaults without discarding unrelated edits',()=>{
  const h=harness();h.open('newgame','choice');h.navigate('customize');h.choose('royal');
  const base=h.rules();h.set('winningScore',31);h.set('faceMode','classic');h.difficulty('expert');
  h.reset('values');assert.equal(h.rules().royal,base.royal);assert.equal(h.rules().winningScore,31);
  assert.equal(h.rules().difficulty,'expert');
  h.set('faceMode','classic');h.reset('score');assert.equal(h.rules().winningScore,base.winningScore);assert.equal(h.rules().royal,false);
  for(const [category,key,value] of [['deck','deckMode','40'],['deal','handSize',6],['turn','turnDirection',-1],['capture','directCapture',false],['build','builds',false],['players','playerCount',6]]){
    h.set(key,value);h.reset(category);assert.deepEqual(h.rules()[key],base[key],key);
  }
  h.set('winningScore',31);h.reset('all');assert.equal(h.preset(),'royal');
  assert.deepEqual(h.rules(),base);
});
test('A cross-category issue links to the individual conflicting rule and focuses it',()=>{
  let focused=false,scrolled=false,sought='';
  const control={focus:()=>focused=true};
  const row={querySelector:()=>control,scrollIntoView:()=>scrolled=true,parentElement:null};
  const section={querySelector:selector=>{sought=selector;return row;}};
  const panel={scrollTop:0,querySelector:()=>section};
  const h=harness(null,E.rulesFor(),{querySelector:selector=>selector==='.variations-content'?panel:null,querySelectorAll:()=>[]});
  h.open('newgame','choice');h.navigate('customize');h.set('captureRule','total');h.issues();
  assert.match(h.html(),/data-action="rules-jump" data-value="capture" data-key="captureRule"/);
  assert.match(h.html(),/data-action="rules-jump" data-value="build" data-key="builds"/);
  h.jump('build','builds');assert.equal(h.stage(),'category');assert.equal(h.section(),'build');
  assert.equal(sought,'[data-rule-key="builds"]');assert.ok(focused&&scrolled);
});

test('The simplified main menu still provides access to the Rules Lab and saved variants through Customize',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');
 assert.match(h.html(),/data-action="new-game-lab"/);
 h.navigate('category','lab');
 assert.match(h.html(),/data-action="run-rules-lab"/);
 assert.doesNotMatch(h.html(),/data-action="(?:reset-defaults|apply-settings)"/);
 h.back();assert.match(h.html(),/data-action="new-game-lab"/);
 h.navigate('preset');assert.match(h.html(),/data-action="save-variant-as"/);
});


test('Every customization page uses a fixed frame, including open and closed preset results',()=>{
 const h=harness();h.open('newgame','choice');
 assert.match(h.html(),/new-game-choice" data-setup-frame="fixed"/);
 h.navigate('customize');assert.match(h.html(),/data-setup-frame="fixed"/);
 h.navigate('preset');
 assert.match(h.html(),/data-setup-frame="fixed"/);
 assert.doesNotMatch(h.html(),/id="preset-results"/);
 h.picker(true);assert.match(h.html(),/data-setup-frame="fixed"/);assert.match(h.html(),/id="preset-results"/);
 h.picker(true,true);assert.match(h.html(),/data-setup-frame="fixed"/);assert.match(h.html(),/id="preset-count-filters"/);
 h.picker(false);assert.match(h.html(),/data-setup-frame="fixed"/);assert.doesNotMatch(h.html(),/id="preset-results"/);
 for(const category of ['players','deck','deal','turn','values','capture','build','score','lab']){
  h.back();h.navigate('category',category);assert.match(h.html(),/data-setup-frame="fixed"/,category);
 }
});


test('Customize presents flat categories, useful live summaries, restrained actions and no healthy-status banner',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');
 let html=h.html();
 assert.match(html,/customize-hub/);
 assert.match(html,/customize-preset-name"><small>Preset<\/small><b>Classic Cassino/);
 assert.match(html,/data-value="players"[^>]*><b>Players<\/b><span class="customize-category-summary">2 · Medium<\/span>/);
 assert.match(html,/data-value="deck"[^>]*><b>Deck<\/b><span class="customize-category-summary">52 cards<\/span>/);
 assert.equal((html.match(/class="customize-category-summary"/g)||[]).length,2);
 assert.match(html,/customize-category-row" data-action="new-game-lab"><b>Rules Lab<\/b><span[^>]+class="new-game-chevron">›<\/span><\/button><\/div><button[^>]*class="new-game-reset" data-action="reset-defaults" data-value="all"><span aria-hidden="true">↺<\/span> Reset to default<\/button>/);
 assert.doesNotMatch(html,/No known conflicts|status-ready|data-action="rules-issues"|>Cancel<\/button>/);
 assert.equal((html.match(/data-action="apply-settings"/g)||[]).length,1);
 h.navigate('category','players');h.set('playerCount',6);h.difficulty('expert');h.back();
 assert.match(h.html(),/data-value="players"[^>]*><b>Players<\/b><span class="customize-category-summary">6 · Expert<\/span>/);
 h.navigate('category','deck');h.set('deckPreset','104');h.back();
 assert.match(h.html(),/data-value="deck"[^>]*><b>Deck<\/b><span class="customize-category-summary">104 cards<\/span>/);
});

test('Healthy submenus have no footer, but conflicts remain visible and link to exact controls',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');
 h.navigate('category','capture');
 assert.doesNotMatch(h.html(),/class="rules-footer"/);
 h.set('directCapture',false);h.set('additiveCapture',false);
 assert.match(h.html(),/status-blocked/);
 h.back();assert.match(h.html(),/data-action="apply-settings"[^>]*disabled/);
 h.issues();assert.match(h.html(),/data-action="rules-jump" data-value="capture" data-key="(?:directCapture|additiveCapture)"/);
 h.navigate('category','capture');h.set('directCapture',true);h.back();
 assert.doesNotMatch(h.html(),/status-blocked|No known conflicts/);
 assert.doesNotMatch(h.html(),/data-action="apply-settings"[^>]*disabled/);
});

test('An actual nonblocking warning remains visible without preventing Start Game',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');
 h.navigate('category','capture');h.set('forcedCapture','direct');
 assert.match(h.html(),/status-warning/);
 h.back();assert.match(h.html(),/status-warning/);
 assert.doesNotMatch(h.html(),/data-action="apply-settings"[^>]*disabled/);
 h.issues();assert.match(h.html(),/data-action="rules-jump" data-value="capture" data-key="forcedCapture"/);
});

test('Players category is borderless, uses paired controls, and does not repeat its title or summary',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');h.navigate('category','players');const html=h.html();
 assert.match(html,/class="player-setup-group"><div class="player-setup-controls">/);
 assert.doesNotMatch(html,/class="rules-group player-setup-group"|<h3>Player Setup<\/h3>|data-action="info-setting" data-key="(?:playerCount|teamMode)"/);
 assert.match(html,/id="rule-playerCount"/);
 assert.match(html,/id="rule-teamMode"/);
 assert.match(html,/data-action="difficulty-info"/);
 h.set('playerCount',6);h.set('teamMode','pairs');h.set('playerCount',5);
 assert.match(h.html(),/id="rule-teamMode-trigger"[^>]*disabled[^>]*><span class="rules-select-value">FFA<\/span>/);
 assert.equal(h.rules().teamMode,'freeForAll');
});

test('Expanded issue review contains every affected control and no submenu Start Game action',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');h.navigate('category','players');
 h.set('handSize',26);
 assert.match(h.html(),/status-blocked/);
 assert.doesNotMatch(h.html(),/id="rules-issues"/);
 h.issues();let html=h.html();
 const details=html.slice(html.indexOf('id="rules-issues"'));
 assert.match(details,/role="region" aria-label="Rule issues" tabindex="0"/);
 assert.match(html,/aria-expanded="true" aria-controls="rules-issues"/);
 for(const [area,key] of [['players','playerCount'],['deck','deckCounts'],['deal','openingSequence'],['deal','replenishment']])
   assert.match(details,new RegExp('data-action="rules-jump" data-value="'+area+'" data-key="'+key+'"'));
 assert.doesNotMatch(details,/data-action="apply-settings"/);
 h.back();h.issues();html=h.html();
 assert.match(html,/id="rules-issues"/);
 assert.match(html,/data-action="apply-settings"[^>]*disabled/);
 h.navigate('category','players');h.set('handSize',4);h.back();
 assert.doesNotMatch(h.html(),/data-action="rules-issues"/);
});

test('Player setup conflicts remain associated with both controls but display one full-row explanation',()=>{
 const h=harness();h.open('newgame','choice');h.navigate('customize');h.navigate('category','players');
 h.set('handSize',26);let html=h.html();
 const controls=html.slice(html.indexOf('class="player-setup-controls"'),html.indexOf('class="rule-conflict-message player-setup-issues"'));
 assert.match(controls,/id="rule-playerCount"[^>]*aria-invalid="true"|aria-invalid="true"[^>]*id="rule-playerCount"/);
 assert.match(controls,/aria-describedby="rule-issues-player-setup"/);
 assert.doesNotMatch(controls,/class="rule-conflict-message"/);
 assert.match(html,/<\/div><\/div><div class="rule-conflict-message player-setup-issues" id="rule-issues-player-setup"/);
 assert.equal((html.match(/id="rule-issues-player-setup"/g)||[]).length,1);
 h.set('handSize',4);html=h.html();assert.doesNotMatch(html,/rule-issues-player-setup/);
 h.set('scoreMode','basra');h.set('playerCount',3);html=h.html();
 const note=html.match(/<div class="rule-conflict-message player-setup-issues"[^>]*>([\s\S]*?)<\/div>/)?.[1];
 assert.ok(note);assert.equal((note.match(/Basra scoring is verified for two players/g)||[]).length,1);
 const sharedControls=html.slice(html.indexOf('class="player-setup-controls"'),html.indexOf('class="rule-conflict-message player-setup-issues"'));
 assert.equal((sharedControls.match(/aria-describedby="rule-issues-player-setup"/g)||[]).length,5);
});
