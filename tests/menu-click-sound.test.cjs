const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const source=app.slice(app.indexOf('  function playControlClick('),app.indexOf("  app.addEventListener('click',playControlClick,true);"));
function harness(){
 const sounds=[],sound=x=>sounds.push(x),play=new Function('sound',source+'return playControlClick;')(sound);
 const control=(action,disabled=false,inert=false)=>({dataset:{action},disabled,closest:()=>inert?{}:null});
 const hit=(action,disabled=false,inert=false)=>play({target:{closest:()=>control(action,disabled,inert)}});
 return {sounds,hit,play,control};
}
test('enabled menu buttons, options, checkboxes, card cells and confirmations share one click',()=>{
 const h=harness();
 for(const action of ['setup-new-game','new-game-customize','new-game-category','new-game-back','choose-preset','player-count-step','themed-select','deck-count','toggle-undo','setup-difficulty','reset-defaults','apply-settings',undefined])h.hit(action);
 assert.equal(h.sounds.length,13);assert.ok(h.sounds.every(x=>x==='tap'));
});
test('disabled and inert controls, playing-card selections and audition samples do not duplicate sound',()=>{
 const h=harness();h.hit('new-game-previous',true);h.hit('new-game-category',false,true);
 for(const action of ['hand','table','inspect-build','captured-pile','soundboard-play'])h.hit(action);
 h.play({target:{closest:()=>null}});
 assert.deepEqual(h.sounds,[]);
});
test('a hidden select label gets feedback without generating an extra button click',()=>{
 const h=harness(),trigger=h.control('themed-select');
 const select={tagName:'SELECT',hidden:true,closest:()=>({querySelector:()=>trigger})};
 const label={htmlFor:'rule-playerCount',ownerDocument:{getElementById:()=>select}};
 h.play({target:{closest:selector=>selector==='label[for]'?label:null}});
 assert.deepEqual(h.sounds,['tap']);
});
test('click capture precedes destructive or propagation-stopping editor handlers; legacy menu taps removed',()=>{
 assert.match(app,/app.addEventListener\('click',playControlClick,true\)/);
 assert.doesNotMatch(app,/action === 'setup-new-game'[^\n]*sound\('tap'\)/);
 assert.doesNotMatch(app,/action === 'resume-game'[^\n]*sound\('tap'\)/);
 assert.doesNotMatch(app,/action === 'menu'[^\n]*sound\('tap'\)/);
 assert.match(app,/if \(!prefs.sound\) return;/);
});
test('A group deal, rapid duplicate click and double-tap flip each use one tick',()=>{
 const sounds=[],pending={button:null},clock={now:()=>time};
 let time=100;
 const play=new Function('sound','pendingDealTap','performance',source+'return playControlClick;')(x=>sounds.push(x),pending,clock);
 const button={dataset:{action:'opening-visual-count'},closest:()=>null};
 const click=()=>play({target:{closest:()=>button}});
 click();time+=5;click();
 assert.deepEqual(sounds,['tap']);
 time+=100;button.dataset.action='opening-visual-pick';click();
 pending.button=button;time+=135;click();
 assert.deepEqual(sounds,['tap','tap']);
});
