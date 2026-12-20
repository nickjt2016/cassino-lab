const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)+from.length));
const tabKeys=['players','deck','deal','values','capture','build','turn','score','lab','troubleshooting'];
function harness(){
  const markup=section('  const SETTING_INFO = {','  function renderMenu()');
  const state=section('  function openSettings(',"  app.addEventListener('change'");
  const h=new Function('E',`
    let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';
    const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    ${section('  function jokerEmblem()', '  function renderCard(')}${markup}${state}
    return {open:openSettings,choose:selectVariation,set:updateDraftSetting,tab:selectRulesTab,html:renderSettings,popup:renderOpeningDealPopup,steps:openingSteps,act:(action,data)=>openingEditorAction("opening-visual-"+action,{dataset:data}),
      rules:()=>JSON.parse(JSON.stringify(draft)),effective:effectiveDraftRules,input:settingControlValue,issues:()=>{rulesIssuesOpen=true;}};
  `)(E);
  h.open('newgame');return h;
}
function element(html,tag,attribute,value){
  const start=html.search(new RegExp('<'+tag+'\\b[^>]*\\s'+attribute+'="'+value+'"[^>]*>'));
  assert.notEqual(start,-1,attribute+'='+value+' exists');
  const tokens=new RegExp('<\\/?'+tag+'\\b[^>]*>','g');tokens.lastIndex=start;let depth=0,match;
  while((match=tokens.exec(html))){
    depth+=match[0][1]==='/'?-1:1;
    if(!depth)return html.slice(start,tokens.lastIndex);
  }
  assert.fail('Unclosed '+tag+' '+value);
}
const tab=(html,key)=>element(html,'button','id','rules-tab-'+key);
const row=(html,key)=>element(html,'div','data-rule-key',key);
const panelTags=html=>[...html.matchAll(/<section\b[^>]*role="tabpanel"[^>]*>/g)].map(match=>match[0]);
const warnedTabs=html=>tabKeys.filter(key=>/class="[^"]*has-rule-conflict/.test(tab(html,key)));
const blocked=html=>/data-action="apply-settings"[^>]*\bdisabled\b/.test(html);
function assertFieldWarning(html,key,blocking=true){
  const field=row(html,key);
  assert.match(field,/class="[^"]*has-rule-conflict/,key+' has conflict styling');
  assert.match(field,/class="rule-conflict-icon"[^>]*>!<\/span>/,key+' has visible exclamation');
  const shared=['playerCount','teamMode'].includes(key),id='rule-issues-'+(shared?'player-setup':key);
  assert.match(shared?html:field,new RegExp('id="'+id+'"'),key+' has explanation');
  assert.match(field,new RegExp('aria-describedby="'+id+'"'),key+' control describes explanation');
  if(shared)assert.doesNotMatch(field,/class="rule-conflict-message"/,key+' issue stays below both fields');
  assert.equal(/aria-invalid="true"/.test(field),blocking,key+' distinguishes blocking conflict from advisory warning');
}
function assertTabsWarn(html,keys){
  assert.deepEqual(warnedTabs(html).sort(),[...keys].sort());
  for(const key of keys)assert.match(tab(html,key),/class="rule-conflict-icon"[^>]*>!<\/span>/,key+' tab has visible exclamation');
}

test('Each category displays one linked active panel and switching preserves edited rules',()=>{
  const h=harness();h.set('handSize',6);h.set('winningScore',31);const draft=h.rules();
  for(const key of tabKeys){
    h.tab(key);const html=h.html(),panels=panelTags(html);
    assert.equal(panels.length,tabKeys.length);assert.equal(panels.filter(tag=>!(/\bhidden\b/.test(tag))).length,1);
    assert.match(panels.find(tag=>tag.includes('id="rules-area-'+key+'"')),new RegExp('aria-labelledby="rules-tab-'+key+'"'));
    assert.doesNotMatch(panels.find(tag=>tag.includes('id="rules-area-'+key+'"')),/\bhidden\b/);
    for(const other of tabKeys){
      assert.equal(/aria-selected="true"/.test(tab(html,other)),other===key);
      assert.match(tab(html,other),new RegExp('tabindex="'+(other===key?'0':'-1')+'"'));
      assert.match(tab(html,other),new RegExp('aria-controls="rules-area-'+other+'"'));
    }
    assert.deepEqual(h.rules(),draft);
  }
  h.tab('not-a-category');assert.match(tab(h.html(),'troubleshooting'),/aria-selected="true"/);
});

test('Italian face values flag the actual value and deck controls on both tabs and clear on repair',()=>{
  const h=harness();h.set('faceMode','italian');let html=h.html();
  assertTabsWarn(html,['deck','values']);
  for(const key of ['faceMode','customizeCardValues','deckPreset','deckCounts'])assertFieldWarning(html,key);
  assert.equal(blocked(html),true);assert.match(row(html,'faceMode'),/Italian face values require removing 8/);
  h.set('faceMode','royal');html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
  assert.doesNotMatch(row(html,'faceMode'),/aria-invalid|rule-conflict-icon|rule-conflict-message/);
});

test('Complementary captures flag Capturing and Building even while another panel is selected',()=>{
  const h=harness();h.tab('deal');h.set('captureRule','total');h.issues();let html=h.html();
  assertTabsWarn(html,['capture','build']);assert.equal(blocked(html),true);
  assertFieldWarning(html,'captureRule');assertFieldWarning(html,'builds');
  assert.match(tab(html,'deal'),/aria-selected="true"/);
  for(const key of ['capture','build'])assert.match(html,new RegExp('data-action="rules-jump" data-value="'+key+'"'));
  h.tab('build',true);html=h.html();assert.match(tab(html,'build'),/aria-selected="true"/);
  assert.doesNotMatch(html,/id="rules-issues"/);
  h.set('builds',false);html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
});

test('Starting-hand conflicts mark Player Setup, Deck and Dealing, then clear when enough cards remain',()=>{
  const h=harness();h.set('handSize',26);let html=h.html();
  assertTabsWarn(html,['players','deck','deal']);assert.equal(blocked(html),true);
  for(const key of ['playerCount','deckPreset','deckCounts','openingSequence','replenishment'])assertFieldWarning(html,key);
  assert.match(row(html,'openingSequence'),/Not enough cards for all starting hands/);
  h.set('handSize',24);html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
});

test('Scoring aliases connect profile restrictions to the scoring and player controls',()=>{
  const h=harness();h.set('scoreMode','basra');h.set('playerCount',3);let html=h.html();
  assertTabsWarn(html,['players','score']);assert.equal(blocked(html),true);
  for(const key of ['scoreMode','playerCount','teamMode'])assertFieldWarning(html,key);
  assert.match(row(html,'scoreMode'),/Basra scoring is verified for two players/);
  h.set('scoreMode','cassino');html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
});

test('Advisory build obligations still warn in red but permit starting a game',()=>{
  const h=harness();h.set('buildObligation',false);let html=h.html();
  assertTabsWarn(html,['build']);assert.equal(blocked(html),false);
  assertFieldWarning(html,'buildObligation',false);assertFieldWarning(html,'builds',false);
  assert.match(row(html,'buildObligation'),/Unbacked builds are experimental/);
  h.set('buildObligation',true);html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
});

test('Seep conflicts mark aliased ace and independent-build controls, plus the opening sequence',()=>{
  const h=harness();h.choose('seep');h.set('aceMode',14);h.set('independentBuilds','1');const html=h.html();
  assertFieldWarning(html,'aceMode');assertFieldWarning(html,'independentBuilds');assertFieldWarning(html,'openingSequence');
  assert.equal(blocked(html),true);
  for(const key of ['values','build','deal'])assert.ok(warnedTabs(html).includes(key));
});

test('Tabs do not duplicate rule controls or DOM IDs, including custom editors',()=>{
  const h=harness();h.set('customizeCardValues',true);h.set('customizeCardPoints',true);h.set('buildRange','custom');
  for(const key of ['players','deck','deal','values','score','build']){
    h.tab(key);const html=h.html();
    const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(ids.length,new Set(ids).size,'IDs remain unique on '+key);
    for(const setting of ['preset','playerCount','deckPreset','faceMode','aceMode','captureRule','directCapture','builds','buildObligation','scoreMode','winningScore','customizeCardValues','customizeCardPoints']){
      assert.equal((html.match(new RegExp('data-setting="'+setting+'"','g'))||[]).length,1,setting+' rendered once');
    }
    assert.equal((html.match(/data-action="customize-deck"/g)||[]).length,1,'One custom composition entry point');
    assert.doesNotMatch(html,/data-setting="(?:deckMode|deckCards|deckSize|packCount|jokerSet|jokerCount)"/,'Legacy deck fields do not introduce competing controls');
  }
});

test('Combined-hand and exposed-pile conflicts highlight both new options and their containing tabs',()=>{
  const h=harness();h.set('multiHandCapture',true);let html=h.html();
  assert.equal(h.rules().handCardsPerTurn,'multiple');assertTabsWarn(html,[]);assert.equal(blocked(html),false);
  h.set('actionsPerTurn','multiple');html=h.html();
  assertTabsWarn(html,['capture','turn']);assertFieldWarning(html,'multiHandCapture');assertFieldWarning(html,'actionsPerTurn');assert.ok(blocked(html));
  h.set('actionsPerTurn','single');html=h.html();assertTabsWarn(html,[]);assert.equal(blocked(html),false);
  h.choose('classic');h.set('pileAccess','capture');html=h.html();
  assertTabsWarn(html,['capture','build']);assertFieldWarning(html,'pileAccess');assertFieldWarning(html,'africanRules');assert.ok(blocked(html));
  h.set('pileAccess','none');assert.equal(blocked(h.html()),false);
});

test('Every new mechanic has a real control in its declared category, and named unusual values remain selected',()=>{
  const h=harness();h.set('matchLengthMode','rounds');const html=h.html();
  const consolidated={rankCaptureCount:['capture','rankCapturePolicy'],allMatchingFaces:['capture','rankCapturePolicy'],handCardsPerTurn:['capture','multiHandCapture'],dealsPerPlayer:['score','matchLengthCount'],seepVariant:['score','seepVariant'],packCount:['deck','deckPreset'],jokerSet:['deck','deckPreset']};
  for(const option of [...(E.BUILDING_RULE_OPTIONS||[]),...(E.CAPTURE_RULE_OPTIONS||[]),...(E.PROFILE_RULE_OPTIONS||[])]){
    if(['scoreProfile','dealSchedule','profileOpening'].includes(option.key))continue;
    const [category,key]=consolidated[option.key]||[option.tab,option.key];
    const panel=element(html,'section','id','rules-area-'+category);
    assert.match(panel,new RegExp('data-setting="'+key+'"'),option.key+' is editable through '+key+' in '+category);
  }
  h.choose('zwicker');let chosen=h.html();
  assert.match(row(chosen,'faceMode'),/<option value="zwicker" selected/);
  assert.match(row(chosen,'deckPreset'),/<option value="55" selected/);
  assert.equal(h.rules().jokerSet,'zwicker','The named joker values remain part of the preset rules');
  assert.equal(E.makeDeck(h.rules()).length,55);
  h.choose('mulle');chosen=h.html();
  assert.match(row(chosen,'deckPreset'),/<option value="104" selected/);
  assert.equal(E.makeDeck(h.rules()).length,104);
  assert.match(row(chosen,'openingSequence'),/Edit dealt cards/);
 h.act('open',{id:h.steps()[0].id});assert.match(h.popup(),/data-group="table" data-deal-count="5"/);
 h.act('close',{id:h.steps()[0].id});
  assert.match(row(html,'replenishment'),/data-field="schedule"/);
});


test('Descriptor select controls preserve numeric and null types through edits',()=>{
 const h=harness();h.choose('cirulla');
 assert.equal(h.input('highSequenceMax',{type:'select-one',value:'3'}),3);
 h.set('highSequenceMax',h.input('highSequenceMax',{type:'select-one',value:'3'}));assert.equal(h.rules().highSequenceMax,3);
 assert.equal(h.input('highSequenceMax',{type:'select-one',value:'none'}),null);
 h.set('highSequenceMax',h.input('highSequenceMax',{type:'select-one',value:'none'}));assert.equal(h.rules().highSequenceMax,null);
 assert.match(row(h.html(),'highSequenceMax'),/<option value="none" selected/);
 h.choose('chkobba');assert.equal(h.rules().faceValues,'tunisian');assert.match(row(h.html(),'faceMode'),/<option value="tunisian" selected/);
 h.choose('classic');h.set('scoreMode','skwitz');assert.equal(h.rules().scoreProfile,'skwitz');assert.equal(E.validateRules(h.effective()).playable,true);
});


test('Starting thirty-point Seep through setup preserves its variable-sweep exclusions',()=>{
 const h=harness();h.choose('seepThirty');const rules=h.effective(),html=h.html();
 assert.equal(rules.ignoreFinalSweep,true);assert.equal(E.validateRules(rules).playable,true);
 assert.match(row(html,'ignoreFinalSweep'),/<input[^>]* checked/);
 assert.doesNotMatch(row(html,'ignoreFinalSweep'),/<input[^>]* disabled/);
 h.choose('california');assert.match(row(h.html(),'winningScore'),/<select[^>]* disabled/);
});
