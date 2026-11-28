const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../src/engine.js'),source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
function section(from,to){
  const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
  assert.ok(start>=0&&end>start,'Setup implementation section is available');
  return source.slice(start,end);
}
function harness(nodes=new Map()){
  const markup=section('  const SETTING_INFO = {','  function renderRules()');
  const state=section('  function openSettings(',"  app.addEventListener('change'");
  const menuState=/\b(?:let|const|var)\s+[^;\n]*\bmenuSection\b/.test(markup+state)?'':"let menuSection='general';";
  const h=new Function('E','nodes',`
    let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;
    let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';
    ${menuState}
    let busy=false,dealing=false,turnInMotion=false;
    const prefs={sound:true,undo:true,cpuPlaytest:{noCapture:true,noBuild:false,noMultiBuild:true}};
    let renderCount=0;
    const app={querySelector:selector=>nodes.get(selector)||null,querySelectorAll:()=>[]},render=()=>{renderCount++;},escapeHtml=String;
    ${markup}${state}
    return {open:openSettings,choose:selectVariation,set:updateDraftSetting,value:ruleValue,tab:selectRulesTab,
      html:renderSettings,menu:renderMenu,menuTab:key=>{modal='menu';selectMenuTab(key);},
      rules:()=>JSON.parse(JSON.stringify(draft)),effective:effectiveDraftRules,renders:()=>renderCount,
      inject:values=>{Object.assign(draft,values);refreshRulesValidation();}};
  `)(E,nodes);
  h.open('newgame');return h;
}
function element(html,tag,attribute,value){
  const start=html.search(new RegExp('<'+tag+'\\b[^>]*\\s'+attribute+'="'+value+'"[^>]*>'));
  assert.notEqual(start,-1,attribute+'='+value+' exists');
  const tokens=new RegExp('<\\/?'+tag+'\\b[^>]*>','g');tokens.lastIndex=start;let depth=0,match;
  while((match=tokens.exec(html))){depth+=match[0][1]==='/'?-1:1;if(!depth)return html.slice(start,tokens.lastIndex);}
  assert.fail('Unclosed '+tag+' '+value);
}
const panel=(html,key)=>element(html,'section','id','rules-area-'+key);
const control=(html,key)=>element(html,'select','data-setting',key);
const row=(html,key)=>element(html,'div','data-rule-key',key);
const options=html=>[...html.matchAll(/<option\b[^>]*value="([^"]*)"/g)].map(match=>match[1]);
const selected=html=>html.match(/<option\b[^>]*value="([^"]*)"[^>]*\bselected\b/)?.[1];
const inputTag=(html,key)=>html.match(new RegExp('<input\\b[^>]*data-setting="'+key+'"[^>]*>'))?.[0];
const isDisabled=html=>/\bdisabled\b/.test(html.slice(0,html.indexOf('>')+1));
const cpuCount=html=>(html.match(/data-action="toggle-cpu-playtest"/g)||[]).length;

test('Bidding has one protocol selector and one Seep-tradition selector, separate from ordinary dealing',()=>{
  const h=harness(),html=h.html(),bidding=panel(html,'bidding'),deal=panel(html,'deal');
  assert.deepEqual(options(control(bidding,'biddingMode')),['none','seep']);
  assert.deepEqual(options(control(deal,'dealMode')),['batch','draw','full']);
  assert.equal(selected(control(bidding,'biddingMode')),'none');
  assert.match(bidding,/data-setting="seepVariant"/);
  assert.doesNotMatch(panel(html,'score'),/data-setting="seepVariant"/);
  assert.equal((html.match(/data-setting="biddingMode"/g)||[]).length,1);
  assert.equal((html.match(/data-setting="seepVariant"/g)||[]).length,1);
  assert.equal(isDisabled(control(bidding,'seepVariant')),true,'Seep tradition is inactive without its bidding protocol');
});

test('Selected Seep bidding appears as a derived disabled dealing mode, with house limits still in Building',()=>{
  const h=harness();h.choose('seep');let html=h.html();
  assert.equal(selected(control(panel(html,'bidding'),'biddingMode')),'seep');
  const dealing=control(panel(html,'deal'),'dealMode');
  assert.equal(selected(dealing),'bid');assert.equal(isDisabled(dealing),true);
  assert.equal(isDisabled(control(panel(html,'bidding'),'seepVariant')),false);
  assert.match(panel(html,'build'),/data-setting="seepHouseLimit"/);
  assert.doesNotMatch(panel(html,'bidding'),/data-setting="seepHouseLimit"/);
  assert.equal(E.validateRules(h.effective()).playable,true);
  h.set('biddingMode','none');html=h.html();
  assert.equal(h.rules().seepRules,false);assert.notEqual(h.rules().dealMode,'bid');
  assert.deepEqual(options(control(panel(html,'deal'),'dealMode')),['batch','draw','full']);
  assert.equal(isDisabled(control(panel(html,'deal'),'dealMode')),false);
});

test('Enabling bidding preserves other custom rules and reports missing protocol requirements on its own tab',()=>{
  const h=harness();h.set('winningScore',31);h.set('handSize',6);h.set('biddingMode','seep');
  assert.equal(h.rules().seepRules,true);assert.equal(h.rules().dealMode,'bid');assert.equal(h.rules().drawMode,false);
  assert.equal(h.rules().winningScore,31);assert.equal(h.rules().handSize,6);
  const html=h.html();
  assert.match(row(html,'biddingMode'),/has-rule-conflict/);
  assert.match(element(html,'button','id','rules-tab-bidding'),/has-rule-conflict/);
  assert.equal(E.validateRules(h.effective()).playable,false);
  assert.equal(Object.hasOwn(h.rules(),'biddingMode'),false,'UI alias does not introduce a competing engine rule');
});

test('Changing Seep traditions updates only their still-standard targets and sweep values',()=>{
  const h=harness();h.choose('seep');h.set('seepVariant','thirty');
  assert.equal(h.rules().winningScore,30);assert.equal(h.rules().sweepPoints,0);
  assert.equal(E.validateRules(h.effective()).playable,true);
  h.set('seepVariant','hundred');
  assert.equal(h.rules().winningScore,100);assert.equal(h.rules().sweepPoints,50);
  assert.equal(E.validateRules(h.effective()).playable,true);
  h.set('winningScore',31);h.set('sweepPoints',5);h.set('seepVariant','thirty');
  assert.equal(h.rules().winningScore,31);assert.equal(h.rules().sweepPoints,5);
  assert.equal(E.validateRules(h.effective()).playable,false,'Explicitly conflicting custom values are not silently overwritten');
});

test('A conflicting custom sweep value can still be repaired after changing to thirty-point Seep',()=>{
  const h=harness();h.choose('seep');h.set('sweepPoints',5);h.set('seepVariant','thirty');
  let html=h.html();
  assert.equal(h.rules().winningScore,30);assert.equal(h.rules().sweepPoints,5);
  assert.equal(E.validateRules(h.effective()).playable,false);
  assert.match(row(html,'sweepPoints'),/has-rule-conflict/);
  assert.equal(isDisabled(control(html,'sweepPoints')),false,'A conflicting value stays editable so the user can fix it');
  h.set('sweepPoints',0);html=h.html();
  assert.equal(E.validateRules(h.effective()).playable,true);
  assert.doesNotMatch(row(html,'sweepPoints'),/has-rule-conflict/);
  assert.equal(isDisabled(control(html,'sweepPoints')),true,'Correct fixed points become inactive under Seep’s variable sweep scoring');
});

test('CPU restrictions live only in Troubleshooting and remain separate from the Rules lab',()=>{
  const h=harness(),html=h.html(),troubleshooting=panel(html,'troubleshooting');
  assert.equal(cpuCount(troubleshooting),3);assert.equal(cpuCount(html.replace(troubleshooting,'')),0);
  assert.match(panel(html,'lab'),/data-action="run-rules-lab"/);
  assert.doesNotMatch(troubleshooting,/data-action="run-rules-lab"/);
  h.tab('troubleshooting');assert.doesNotMatch(panel(h.html(),'troubleshooting').split('>')[0],/\bhidden\b/);
  assert.equal(Object.hasOwn(h.effective(),'cpuPlaytest'),false,'CPU restrictions are preferences, not saved game rules');
});

test('In-game Settings separates General and Troubleshooting without duplicating CPU switches',()=>{
  const h=harness();
  for(const key of ['general','troubleshooting']){
    h.menuTab(key);const html=h.menu();
    for(const area of ['general','troubleshooting']){
      const tab=element(html,'button','id','menu-tab-'+area),body=element(html,'section','id','menu-area-'+area);
      assert.equal(/aria-selected="true"/.test(tab),key===area);
      assert.equal(/\bhidden\b/.test(body.split('>')[0]),key!==area);
      assert.equal(cpuCount(body),area==='troubleshooting'?3:0);
    }
    assert.equal(cpuCount(html),3);
  }
});

test('One rank-capture policy faithfully selects one, odd, or any number of matching faces',()=>{
  const h=harness();
  for(const [mode,rankCaptureCount,allMatchingFaces] of [['one','one',false],['odd','odd',false],['any','one',true]]){
    h.set('rankCapturePolicy',mode);
    assert.equal(h.rules().rankCaptureCount,rankCaptureCount);assert.equal(h.rules().allMatchingFaces,allMatchingFaces);
    assert.equal(h.value('rankCapturePolicy'),mode);assert.equal(E.validateRules(h.effective()).playable,true);
  }
  const html=h.html();assert.match(panel(html,'capture'),/data-setting="rankCapturePolicy"/);
  assert.doesNotMatch(html,/data-setting="(?:rankCaptureCount|allMatchingFaces)"/);
  h.inject({rankCaptureCount:'odd',allMatchingFaces:true});
  assert.equal(h.value('rankCapturePolicy'),'any','Legacy overlapping flags retain the engine’s any-match behavior');
});

test('The rank-capture policy preserves legal any-face captures even with ordinary direct captures off',()=>{
  const h=harness();h.set('directCapture',false);h.set('rankCapturePolicy','any');
  assert.equal(isDisabled(control(h.html(),'rankCapturePolicy')),false);
  assert.equal(h.rules().directCapture,false);assert.equal(h.rules().allMatchingFaces,true);
  function position(){
    const state=E.newMatch(h.effective(),()=>.5),deck=E.makeDeck(state.rules),card=id=>deck.find(c=>c.id===id);
    const hands=[['S11','S5'],['C7']],table=['H11','D11','C11','H6'];
    state.players.forEach((p,i)=>{p.hand=hands[i].map(card);p.captured=[];});
    state.table=table.map((id,i)=>({id:'t'+i,type:'loose',card:card(id)}));
    const used=new Set([...hands.flat(),...table]);state.stock=deck.filter(c=>!used.has(c.id));
    state.turn=0;state.moveNumber=3;state.lastCapture=null;state.previousPlay=null;
    assert.equal(E.checkInvariants(state),null);return state;
  }
  const state=position(),move={kind:'capture',cardId:'S11',targetIds:['t0','t1']};
  assert.equal(E.validateAction(state,move).ok,true,'The existing any-matching-face rule allows this two-card capture');
  assert.equal(E.applyAction(state,move).ok,true);
  assert.deepEqual(state.players[0].captured.map(c=>c.id).sort(),['D11','H11','S11']);
  assert.equal(E.checkInvariants(state),null);
  for(const policy of ['one','odd']){
    h.set('rankCapturePolicy',policy);assert.equal(h.rules().directCapture,false);
    assert.equal(isDisabled(control(h.html(),'rankCapturePolicy')),false);
    assert.equal(E.validateAction(position(),{kind:'capture',cardId:'S11',targetIds:policy==='one'?['t0']:['t0','t1','t2']}).ok,false,
      'The ordinary '+policy+' policy continues to respect the disabled direct-capture setting');
  }
});

test('One combined-hand capture switch keeps its engine fields synchronized',()=>{
  const h=harness();
  for(const enabled of [true,false,true]){
    h.set('multiHandCapture',enabled);const rules=h.rules();
    assert.equal(rules.multiHandCapture,enabled);assert.equal(rules.handCardsPerTurn,enabled?'multiple':'one');
    assert.equal(E.validateRules(h.effective()).playable,true);
  }
  const html=h.html();
  assert.equal((html.match(/data-setting="multiHandCapture"/g)||[]).length,1);
  assert.doesNotMatch(html,/data-setting="handCardsPerTurn"/);
});

test('Match length has one mode and count, preserving dealer circuits and legacy profiles',()=>{
  const h=harness();h.set('winningScore',31);
  h.set('matchLengthMode','deals');h.set('matchLengthCount',4);
  assert.equal(h.rules().matchDeals,4);assert.equal(h.rules().dealsPerPlayer,0);
  assert.equal(h.value('matchLengthMode'),'deals');assert.equal(Number(h.value('matchLengthCount')),4);
  h.set('matchLengthMode','rounds');h.set('matchLengthCount',2);
  assert.equal(h.rules().matchDeals,0);assert.equal(h.rules().dealsPerPlayer,2);
  assert.equal(h.value('matchLengthMode'),'rounds');assert.equal(Number(h.value('matchLengthCount')),2);
  assert.equal(E.validateRules(h.effective()).playable,true);
  h.set('playerCount',4);assert.equal(Number(h.value('matchLengthCount')),2,'Dealer circuits keep their meaning when player count changes');
  h.set('matchLengthMode','score');assert.equal(h.rules().matchDeals,0);assert.equal(h.rules().dealsPerPlayer,0);assert.equal(h.rules().winningScore,31);
  h.choose('california');assert.equal(h.value('matchLengthMode'),'rounds');assert.equal(Number(h.value('matchLengthCount')),2);
  const html=h.html();assert.match(panel(html,'score'),/data-setting="matchLengthMode"/);
  assert.doesNotMatch(html,/data-setting="(?:matchDeals|dealsPerPlayer)"/);
});

test('Typing a match-length count refreshes its visible total without rebuilding the menu',()=>{
  const hint={textContent:''},summary={textContent:''},input={value:'1'};
  const nodes=new Map([
    ['[data-rule-key="matchLengthCount"] .rules-setting-label small',hint],
    ['#rules-area-score .rules-page-heading small',summary],
    ['#rule-matchLengthCount',input]
  ]);
  const h=harness(nodes);h.set('matchLengthMode','rounds');const before=h.renders();
  h.set('matchLengthCount',3,true);
  assert.equal(hint.textContent,'6 deals with 2 players');assert.match(summary.textContent,/^6 deals/);
  assert.equal(h.renders(),before,'A numeric edit uses the existing menu nodes');
  assert.equal(nodes.get('#rule-matchLengthCount'),input,'The count input is retained');
  h.set('matchLengthMode','deals');const afterModeChange=h.renders();h.set('matchLengthCount',5,true);
  assert.equal(hint.textContent,'','An obsolete dealer-circuit hint is cleared');
  assert.match(summary.textContent,/^5 deals/);assert.equal(h.renders(),afterModeChange);
});

test('Covered sweep controls become inactive without erasing the stored preference',()=>{
  const h=harness();h.set('sweepPoints',5);h.set('sweepValue','tuxedo');
  assert.equal(isDisabled(control(h.html(),'sweepPoints')),true);assert.equal(h.rules().sweepPoints,5);
  h.set('sweepValue','fixed');assert.equal(isDisabled(control(h.html(),'sweepPoints')),false);assert.equal(h.rules().sweepPoints,5);
  h.set('ignoreFinalSweep',true);h.set('ignoreLastBatchSweep',true);
  assert.match(inputTag(h.html(),'ignoreFinalSweep'),/\bdisabled\b/);assert.equal(h.rules().ignoreFinalSweep,true);
  h.set('ignoreLastBatchSweep',false);assert.doesNotMatch(inputTag(h.html(),'ignoreFinalSweep'),/\bdisabled\b/);assert.equal(h.rules().ignoreFinalSweep,true);
});
