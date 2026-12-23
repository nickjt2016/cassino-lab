const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const slice=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
const create=new Function(slice('  function createBackNavigation(', "  document.addEventListener('keydown', ev => {")+'return createBackNavigation;')();
function mockHistory(initialGuard=false){
 const entries=[{outside:true},{externalState:17}];if(initialGuard)entries.push({externalState:17,fishingLabBackGuard:true});
 let index=entries.length-1,pending=false,pushes=0,backs=0,notify=()=>{};
 const history={get state(){return entries[index];},pushState(state){entries.splice(index+1,entries.length,state);index++;pushes++;},back(){pending=true;backs++;}};
 return {history,listen:f=>notify=f,get index(){return index;},get pushes(){return pushes;},get backs(){return backs;},get pending(){return pending;},
  back(){history.back();this.flush();},flush(){if(!pending)return;pending=false;index=Math.max(0,index-1);notify({state:history.state});},
  forward(){index=Math.min(index+1,entries.length-1);notify({state:history.state});}};
}
test('native Back goes one level at a time and exits normally only at home',()=>{
 const h=mockHistory();let depth=0,calls=0;
 const nav=create(h.history,()=>depth>0,()=>{calls++;depth--;nav.sync();});h.listen(nav.onPopState);
 nav.sync();assert.equal(h.pushes,0);
 depth=4;nav.sync();for(let i=0;i<10;i++)nav.sync();
 assert.equal(h.pushes,1);assert.equal(h.index,2);assert.equal(h.history.state.externalState,17);
 for(let i=3;i>=0;i--){h.back();assert.equal(depth,i);assert.equal(h.index,i?2:1);}
 assert.equal(calls,4);assert.equal(h.history.state.fishingLabBackGuard,undefined);
 h.back();assert.equal(h.index,0);assert.equal(calls,4);
});
test('on-screen Back removes guard without dispatching a second Back; fast reopen is safe',()=>{
 const h=mockHistory();let inside=true,calls=0;
 const nav=create(h.history,()=>inside,()=>calls++);h.listen(nav.onPopState);nav.sync();
 inside=false;nav.sync();assert.ok(nav.isClearing());assert.ok(h.pending);
 inside=true;nav.sync();h.flush();assert.equal(calls,0);assert.equal(h.index,2);assert.equal(h.pushes,2);
 inside=false;nav.sync();h.flush();assert.equal(calls,0);assert.equal(h.index,1);
 h.forward();h.flush();assert.equal(h.index,1);assert.equal(calls,0);
});
test('reload at stale guard restores main menu and a restricted History API does not throw',()=>{
 const h=mockHistory(true);const nav=create(h.history,()=>false,()=>assert.fail('unexpected Back'));h.listen(nav.onPopState);
 nav.sync();h.flush();assert.equal(h.index,1);assert.equal(nav.isClearing(),false);
 const denied=create({get state(){throw Error('Denied');}},()=>true,()=>{});
 assert.doesNotThrow(()=>denied.sync());
});
const routeSource=slice('  function navigateScreenBack(){','  // Count the screens Back');
function route(initial={}){
 const state={dealEditor:null,screen:'home',modal:'settings',newGameStage:'category',openingDealPopupId:null,visualDealView:{group:null,deck:false,slot:null},deckEditorCounts:null,presetFilterOpen:false,presetPickerOpen:false,valuePickerOpen:false,pointPickerOpen:false,rulesIssuesOpen:false,variantEditorMode:'',choiceOpen:false,...initial};
 const keys=Object.keys(state),calls=[];
 const api=new Function('state','calls',`let {${keys.join(',')}}=state;
 function render(){calls.push('render');}
 function sound(x){calls.push(x);}
 function closeThemedChoice(){if(!choiceOpen)return false;choiceOpen=false;calls.push('choice');return true;}
 function closeOpeningDealPopup(){openingDealPopupId=null;calls.push('deal');}
 function closeDeckCustomizer(){deckEditorCounts=null;calls.push('deck');}
 function closePresetPicker(){presetPickerOpen=false;presetFilterOpen=false;calls.push('presets');}
 function clearVariantEditor(){variantEditorMode='';calls.push('variant');}
 function backNewGame(){newGameStage=newGameStage==='category'||newGameStage==='preset'?'customize':newGameStage==='customize'?'choice':'';if(!newGameStage)modal='';calls.push('page');}
 function closeSoundboard(){modal='menu';calls.push('soundboard');}
 function cancelExit(){modal='';calls.push('cancel');}
 function closeCurrentModal(){modal='';calls.push('close');}
 function showExitConfirm(){modal='exit-confirm';calls.push('exit');}
 ${routeSource}
 return {back:performScreenBack,state:()=>({${keys.join(',')}})};`)(state,calls);
 return {...api,calls};
}
test('nested opening card picker, hand and seating return in proper order',()=>{
 const h=route({openingDealPopupId:'deal',visualDealView:{group:'0',deck:true,slot:'0:0'},choiceOpen:true});
 h.back();assert.equal(h.state().choiceOpen,false);assert.equal(h.state().visualDealView.deck,true);
 h.back();assert.equal(h.state().visualDealView.deck,false);assert.equal(h.state().visualDealView.group,'0');
 h.back();assert.equal(h.state().visualDealView.group,null);assert.equal(h.state().openingDealPopupId,'deal');
 h.back();assert.equal(h.state().openingDealPopupId,null);
 h.back();assert.equal(h.state().newGameStage,'customize');
 h.back();assert.equal(h.state().newGameStage,'choice');
 h.back();assert.equal(h.state().modal,'');assert.equal(h.back(),false);
 assert.equal(h.calls.filter(x=>x==='tap').length,7);
});
test('Back closes deck, preset filter/list, value picker and modal before their parents',()=>{
 const h=route({newGameStage:'preset',deckEditorCounts:{},presetFilterOpen:true,presetPickerOpen:true,valuePickerOpen:true,variantEditorMode:'new'});
 h.back();assert.equal(h.state().deckEditorCounts,null);
 h.back();assert.equal(h.state().presetFilterOpen,false);assert.equal(h.state().presetPickerOpen,true);
 h.back();assert.equal(h.state().presetPickerOpen,false);
 h.back();assert.equal(h.state().valuePickerOpen,false);
 h.back();assert.equal(h.state().variantEditorMode,'');
 h.back();assert.equal(h.state().newGameStage,'customize');
 const b=route({modal:'soundboard'});b.back();assert.equal(b.state().modal,'menu');b.back();assert.equal(b.state().modal,'');
});
test('Back during play opens the existing exit confirmation and then cancels it',()=>{
 const h=route({screen:'game',modal:''});h.back();assert.equal(h.state().modal,'exit-confirm');
 h.back();assert.equal(h.state().modal,'');
 assert.deepEqual(h.calls,['exit','tap','cancel','tap']);
});
test('all render paths sync the guard and browser popstate routes to it',()=>{
 assert.match(app,/syncOpeningDealPopup\(\);\s*backNavigation\?\.sync\(\)/);
 assert.match(app,/createBackNavigation\(window.history,screenDepth,performScreenBack\)/);
 assert.match(app,/window.addEventListener\('popstate',event=>\{backNavigation.onPopState\(event\)/);
});

test('nested history entries survive repeated native Back without a fresh tap',()=>{
 const h=mockHistory();let depth=0;
 const nav=create(h.history,()=>depth,()=>{depth--;nav.sync();});h.listen(nav.onPopState);
 for(depth=1;depth<=6;depth++){nav.sync();nav.sync();}
 depth=6;
 for(let i=5;i>=0;i--){h.back();assert.equal(depth,i);assert.equal(h.index,1+i);}
 assert.equal(h.pushes,6);
});
test('game submenus and issue details return to the immediate parent',()=>{
 for(const modal of ['history','rules']){
  const h=route({screen:'game',modal});h.back();assert.equal(h.state().modal,'menu');h.back();assert.equal(h.state().modal,'');
 }
 const h=route({rulesIssuesOpen:true});h.back();assert.equal(h.state().rulesIssuesOpen,false);assert.equal(h.state().newGameStage,'category');
});

test('Back closes the rule before the target checklist and deal circle',()=>{
 let calls=0;
 const h=route({openingDealPopupId:'deal',visualDealView:{ruleSelection:{targets:[0]}},dealEditor:{back(){calls++}}});
 h.back();assert.equal(calls,1);assert.deepEqual(h.state().visualDealView.ruleSelection.targets,[0]);
 const picker=route({openingDealPopupId:'deal',visualDealView:{ruleSelection:{targets:[0]}}});
 picker.back();assert.equal(picker.state().visualDealView.ruleSelection,undefined);
 assert.equal(picker.state().openingDealPopupId,'deal');
});

test('Back from deal options returns to seating before closing the deal',()=>{
 const h=route({openingDealPopupId:'deal',visualDealView:{options:true}});
 h.back();assert.equal(h.state().visualDealView.options,false);
 assert.equal(h.state().openingDealPopupId,'deal');
 h.back();assert.equal(h.state().openingDealPopupId,null);
});
