const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.FishingPresetOptions=require('../src/preset-options.js');
const E=require('../src/engine.js'),app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
function harness(){
 const markup=app.slice(app.indexOf('  const SETTING_INFO = {'),app.indexOf('  function renderMenu()'));
 const state=app.slice(app.indexOf('  function openSettings('),app.indexOf("  app.addEventListener('change'"));
 return new Function('E',"let game={rules:E.rulesFor()},draft=null,draftPreset='classic',customDraft=null,customRules=null;let variationsScrollTop=0,detailSetting='',settingsOrigin='home',screen='home',modal='';const app={querySelector:()=>null,querySelectorAll:()=>[]},render=()=>{},escapeHtml=String;"+markup+state+"return {open:openSettings,set:updateDraftSetting,cycle:cycleTeamMode,step:stepPlayerCount,choose:selectVariation,html:renderSettings,rules:()=>({...draft}),effective:effectiveDraftRules,teams:playerTeamOptions,diagram:seatingDiagram,maximum:handMaximum,help:key=>{detailSetting=key;},summary:playerSetupSummary};")(E);
}
test('Team options follow the exact requested player counts',()=>{
 assert.deepEqual(E.teamModesFor(2),['freeForAll']);
 assert.deepEqual(E.teamModesFor(3),['freeForAll']);
 assert.deepEqual(E.teamModesFor(4),['freeForAll','pairs']);
 assert.deepEqual(E.teamModesFor(5),['freeForAll']);
 assert.deepEqual(E.teamModesFor(6),['freeForAll','pairs','triples']);
});
test('Team assignment alternates seats and always puts human on team zero',()=>{
 assert.deepEqual(E.seatAssignments(4,'pairs').map(s=>s.team),[0,1,0,1]);
 assert.deepEqual(E.seatAssignments(6,'pairs').map(s=>s.team),[0,1,2,0,1,2]);
 assert.deepEqual(E.seatAssignments(6,'triples').map(s=>s.team),[0,1,0,1,0,1]);
 assert.deepEqual(E.seatAssignments(3,'freeForAll').map(s=>s.team),[null,null,null]);
 for(let n=2;n<=6;n++)for(const mode of E.teamModesFor(n))assert.equal(E.seatAssignments(n,mode).filter(s=>s.human)[0].seat,0);
});
test('Player Setup exposes all counts; Custom seats and team choices follow every count',()=>{
 const h=harness();h.open('newgame');
 let html=h.html();assert.ok(html.indexOf('id="rules-area-players"')<html.indexOf('id="rules-area-deal"'));
 assert.doesNotMatch(html,/<select[^>]*data-setting="playerCount"/);
 assert.match(html,/id="rule-playerCount" class="player-count-stepper"/);
 h.set('playerCount',6);assert.equal(h.rules().playerCount,6);assert.equal(h.rules().name,'Custom Fishing');assert.equal(E.validateRules(h.effective()).playable,true);h.choose('custom');
 for(let n=2;n<=6;n++){
   h.set('playerCount',n);html=h.html();
   assert.equal((html.match(/data-seat="/g)||[]).length,n);
   assert.match(html,/data-seat="0" data-team="none" data-seat-x="160\.00" data-seat-y="190\.00"/);
   assert.equal(h.maximum(),Math.floor(52/n));
   const control=html.match(/<button[^>]*id="rule-teamMode-trigger"[\s\S]*?<\/button>/)[0];
   assert.match(control,/data-action="themed-select"/);
   assert.equal(/\bdisabled\b/.test(control),n!==4&&n!==6);
   assert.match(html,/<select[^>]*id="rule-teamMode"[^>]*>/);
   assert.doesNotMatch(html,/setup-seat-legend/);
 }
 h.set('teamMode','pairs');html=h.html();assert.match(html,/data-seat="3" data-team="0"/);assert.doesNotMatch(html,/setup-seat-legend|>Team 3</);
 h.set('teamMode','triples');html=h.html();assert.match(html,/data-seat="2" data-team="0"/);assert.doesNotMatch(html,/Team 3/);
 h.set('playerCount',5);assert.equal(h.rules().teamMode,'freeForAll');assert.ok(!E.validateRules(h.effective()).errors.some(s=>/team arrangement/.test(s)));
 h.set('playerCount',4);h.set('teamMode','pairs');h.set('playerCount',6);assert.equal(h.rules().teamMode,'freeForAll');
});
test('Player-count changes preserve impossible preferences for explicit review and use actual seats',()=>{
 const h=harness();h.open('newgame');h.set('handSize',25);h.set('playerCount',6);
 assert.equal(h.maximum(),8);assert.equal(h.rules().handSize,25);assert.equal(E.validateRules(h.effective()).playable,false);
 assert.equal(E.validateRules(E.rulesFor('classic',{playerCount:3,handSize:16})).errors.length,0);
 assert.ok(E.validateRules(E.rulesFor('classic',{playerCount:5,handSize:10})).errors.some(s=>/starting hands/.test(s)));
 assert.ok(E.validateRules(E.rulesFor('classic',{playerCount:5,teamMode:'pairs'})).errors.some(s=>/team arrangement/.test(s)));
});
test('Legacy partnerships migrate; every competitive arrangement is playable',()=>{
 const legacy=E.normalizeRules({playerCount:'4team'});assert.equal(legacy.playerCount,4);assert.equal(legacy.teamMode,'pairs');
 assert.equal(E.rulesFor('partnership').teamMode,'pairs');
 assert.equal(E.rulesFor('fivePlayer').playerCount,5);
 for(let n=2;n<=6;n++)for(const mode of E.teamModesFor(n)){
   const r=E.rulesFor('classic',{playerCount:n,teamMode:mode,remainderMode:'uneven'});
   assert.equal(E.validateRules(r).playable,true);
 }
 assert.equal(E.validateRules(E.rulesFor('classic',{teamMode:'pairs'})).playable,false);
 const h=harness();h.open('newgame');h.set('teamMode','pairs');
 assert.equal(h.rules().teamMode,'freeForAll');
 assert.match(h.html(),/<button[^>]*id="rule-teamMode-trigger"[^>]*disabled[^>]*><span class="rules-select-value">1 vs\. 1<\/span>/);
 h.set('playerCount',4);h.set('teamMode','pairs');assert.equal(h.rules().teamMode,'pairs');
 assert.doesNotMatch(h.html(),/data-action="apply-settings"[^>]*disabled/);
 h.set('playerCount',2);assert.equal(h.rules().teamMode,'freeForAll');assert.equal(E.validateRules(h.effective()).playable,true);
});
test('Count steps commit their value while only legacy range inputs get transient previews',()=>{
 assert.match(app,/target\?\.dataset\?\.setting==='playerCount'\s*&&\s*target.type==='range'/);
 assert.match(app,/diagram\.innerHTML=seatingDiagram\(preview\)/);
 assert.match(app,/if\(prop==='playerCount'\)/);
});

test('Every seat is a fixed-size polar rectangle with an empty center, at every player count',()=>{
 const h=harness();h.open('newgame');
 for(let n=2;n<=6;n++){
  h.set('playerCount',n);
  const svg=h.html().match(/<svg viewBox="0 0 320 220" class="setup-table-svg"[\s\S]*?<\/svg>/)[0];
  assert.doesNotMatch(svg,/<(?:ellipse|rect|circle)\b/);
  assert.equal((svg.match(/class="polar-seat"/g)||[]).length,n);
  const points=[...svg.matchAll(/data-seat-x="([\d.]+)" data-seat-y="([\d.]+)"/g)].map(m=>[Number(m[1]),Number(m[2])]);
  assert.deepEqual(points[0],[160,190]);
  for(let i=0;i<n;i++){
   const angle=Math.PI/2+2*Math.PI*i/n;
   assert.ok(Math.abs(points[i][0]-(160+80*Math.cos(angle)))<.006);
   assert.ok(Math.abs(points[i][1]-(110+80*Math.sin(angle)))<.006);
  }
  const paths=[...svg.matchAll(/class="polar-seat" d="([^"]+)"/g)].map(m=>m[1]);
  for(const path of paths){
   const nums=path.match(/^M ([\d.]+) ([\d.]+) A 100 100 0 0 1 ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+) A 60 60 0 0 0 ([\d.]+) ([\d.]+) Z$/);
   assert.ok(nums,path);
   const p=nums.slice(1).map(Number);
   for(let i=0;i<4;i++)assert.ok(Math.abs(Math.hypot(p[2*i]-160,p[2*i+1]-110)-(i<2?100:60))<.002);
   assert.ok(Math.abs(Math.hypot(p[0]-p[2],p[1]-p[3])-200*Math.sin(22*Math.PI/180))<.003);
  }
 }
 h.set('teamMode','pairs');const svg=h.html().match(/<svg viewBox="0 0 320 220" class="setup-table-svg"[\s\S]*?<\/svg>/)[0];
 for(const color of ['#346da8','#ac4847','#367c55'])assert.equal((svg.match(new RegExp('fill="'+color+'"','g'))||[]).length,2);
});

test('Arrangement labels match the selected player count without redundant help',()=>{
 const h=harness();h.open('newgame');h.help('teamMode');
 const expected={2:['1 vs. 1'],3:['FFA'],4:['FFA','2 vs. 2'],5:['FFA'],6:['FFA','2 vs. 2 vs. 2','3 vs. 3']};
 for(let n=2;n<=6;n++){
  h.set('playerCount',n);
  assert.deepEqual(h.teams(n).map(row=>row[1]),expected[n]);
  const select=h.html().match(/<select[^>]*id="rule-teamMode"[^>]*>([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...select.matchAll(/<option[^>]*>([^<]+)<\/option>/g)].map(m=>m[1]),expected[n]);
  const labels=[];
  for(let i=0;i<expected[n].length;i++){
   const html=h.html(),control=html.match(/<button[^>]*id="rule-teamMode-trigger"[\s\S]*?<\/button>/)[0];
   labels.push(control.match(/<span class="rules-select-value">([^<]+)<\/span>/)[1]);
   h.cycle();
  }
  assert.deepEqual(labels,expected[n]);
  assert.equal(h.rules().teamMode,'freeForAll');
  const html=h.html();
  assert.doesNotMatch(html,/data-action="info-setting" data-key="(?:playerCount|teamMode)"/);
  assert.doesNotMatch(html,/id="rule-help-(?:playerCount|teamMode)"/);
 }
 h.set('teamMode','pairs');assert.equal(h.summary(),'6 players · 2 vs. 2 vs. 2');
 h.set('playerCount',4);assert.equal(h.summary(),'4 players · FFA');
 h.set('playerCount',2);assert.equal(h.summary(),'2 players · 1 vs. 1');
 const fixed=h.html().match(/<button[^>]*id="rule-teamMode-trigger"[^>]*>/)[0];assert.match(fixed,/disabled/);
});

test('Team cycle wraps, preserves color assignments, and is fixed for 2, 3 and 5 players',()=>{
 const h=harness();h.open('newgame');
 for(const n of [2,3,5]){h.set('playerCount',n);h.cycle();assert.equal(h.rules().teamMode,'freeForAll');}
 h.set('playerCount',4);h.cycle();assert.equal(h.rules().teamMode,'pairs');
 assert.match(h.diagram(),/data-seat="2" data-team="0"/);
 assert.doesNotMatch(h.diagram(),/setup-seat-legend|>Your team<|>Team 2</);
 h.cycle();assert.equal(h.rules().teamMode,'freeForAll');
 h.set('playerCount',6);
 for(const mode of ['pairs','triples','freeForAll']){h.cycle();assert.equal(h.rules().teamMode,mode);}
 assert.match(app,/control\.outerHTML=teamDropdownControl\(preview\)/);
 assert.match(app,/action==='cycle-team-mode'&&modal==='settings'/);
});

test('Two-player seating preview has blue and red; multiplayer FFA CPUs are grey',()=>{
 const h=harness();h.open('newgame');
 for(let n=2;n<=6;n++){
  h.set('playerCount',n);
  const colors=[...h.diagram().matchAll(/class="polar-seat" d="[^"]+" fill="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(colors,['#346da8',...Array(n-1).fill(n===2?'#ac4847':'#777b73')]);
 }
});

test('Fixed team options retain the same alignment as the player stepper',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/rules-menu.css'),'utf8');
 assert.match(css,/\.player-setup-controls \.rules-select-control:has\(select:disabled\)::after \{ display: none;/);
 const h=harness();h.open('newgame');
 for(const n of [2,3,5]){
  h.set('playerCount',n);
  const control=h.html().match(/<button[^>]*id="rule-teamMode-trigger"[\s\S]*?<\/button>/)[0];
  assert.match(control,/\bdisabled\b/);assert.doesNotMatch(control,/<svg/);
  assert.match(control,n===2?/>1 vs\. 1<\/span>/:/>FFA<\/span>/);
 }
});

test('Every player-count change resets teams, but reselecting the same count does not',()=>{
 const h=harness();h.open('newgame');
 for(const [count,mode] of [[4,'pairs'],[6,'pairs'],[6,'triples']]){
  for(const next of [2,3,4,5,6]){
   h.set('playerCount',count);h.set('teamMode',mode);h.set('playerCount',next);
   assert.equal(h.rules().teamMode,next===count?mode:'freeForAll');
   assert.ok(E.teamModesFor(next).includes(h.rules().teamMode));
  }
 }
 h.choose('partnership');assert.equal(h.rules().teamMode,'pairs');
});


test('Player stepper is bounded, changes by exactly one, resets teams and disables unavailable buttons',()=>{
 const h=harness();h.open('newgame');h.set('playerCount',2);
 const button=(id)=>h.html().match(new RegExp('<button[^>]*id="player-count-'+id+'"[^>]*>'))[0];
 assert.match(button('minus'),/ disabled/);assert.doesNotMatch(button('plus'),/ disabled/);
 assert.equal(h.step(-1),false);assert.equal(h.step(2),false);
 for(let n=3;n<=6;n++){assert.equal(h.step(1),true);assert.equal(h.rules().playerCount,n);assert.match(h.html(),new RegExp('id="player-count-output"[^>]*>'+n+'</output>'));}
 assert.match(button('plus'),/ disabled/);assert.equal(h.step(1),false);
 h.set('teamMode','triples');assert.equal(h.step(-1),true);assert.equal(h.rules().teamMode,'freeForAll');assert.equal(h.rules().playerCount,5);
 for(let n=4;n>=2;n--){assert.equal(h.step(-1),true);assert.equal(h.rules().playerCount,n);}
 assert.match(button('minus'),/ disabled/);
});
test('The human seat stays fixed as bots enter and leave',()=>{
 const h=harness();h.open('newgame');
 for(const n of [2,3,4,5,6,5,4,3,2]){
  h.set('playerCount',n);
  const graphic=h.diagram();
  assert.match(graphic,/class="setup-seat-layout" transform="translate\(0 0\)"/);
  assert.match(graphic,/human-seat"[^>]*data-seat-x="160.00" data-seat-y="190.00"/);
 }
});
test('Seat motion follows the arc, honors reduced motion and removes departing bots',()=>{
 const code=app.slice(app.indexOf('  function animatePlayerSeats('),app.indexOf('  function stepPlayerCount('));
 const path=app.slice(app.indexOf('  function polarSeatPath('),app.indexOf('  function seatingDiagram('));
 const layout=n=>{
  const seats=Array.from({length:n-1},(_,i)=>({
   dataset:{seat:String(i+1)},style:{},getAttribute:()=>null,
   querySelector:()=>({setAttribute(){},getAttribute:()=>null}),
   cloneNode:()=>({style:{},setAttribute(){},removeAttribute(){},remove(){this.removed=true;}})
  }));
  return {isConnected:true,seats,querySelectorAll:()=>seats,querySelector:s=>seats[Number(s.split('"')[1])-1],append(node){this.exiting=node;}};
 };
 for(const [from,to] of [[2,3],[5,6],[6,5],[3,2]]){
  let frame,enabled=false;
  const next=layout(to),old=layout(from);
  const root={querySelector:()=>next};
  const run=new Function('app','performance','requestAnimationFrame','windowMotionEnabled',path+code+'return animatePlayerSeats;')(
    root,{now:()=>0},fn=>frame=fn,()=>enabled);
  run(old,from,to);assert.equal(frame,undefined);
  if(to>from)enabled=true;else root.seatMotionOptIn=true;
  run(old,from,to);
  const first=next.seats[0],initial=first.dataset.angle;
  if(to>from)assert.equal(next.seats.at(-1).style.opacity,0);
  frame(400);
  assert.equal(first.dataset.angle,initial);
  frame(650);
  frame(680);
  frame(710);
  const middle=first.dataset.angle;
  for(const now of [740,770,800,820])frame(now);
  assert.ok((middle-initial)*(first.dataset.angle-middle)>0);
  assert.equal(first.dataset.angle,Math.PI/2+2*Math.PI/to);
  if(to<from)assert.ok(next.exiting.removed);
  else assert.equal(next.seats.at(-1).style.opacity,1);
 }
});

test('Stepper snapshots seat positions before the mounted SVG is updated in place',()=>{
 const source=app.slice(app.indexOf('  function stepPlayerCount('),app.indexOf('  function cycleTeamMode('));
 const draft={playerCount:2},layout={angle:Math.PI*1.5,seatMotion:()=>{},cloneNode(){return {...this};}};
 const transitions=[];
 const step=new Function('app','draft','updateDraftSetting','animatePlayerSeats',source+'return stepPlayerCount;')(
  {querySelector:()=>layout},draft,(key,n)=>{draft[key]=n;layout.angle=Math.PI/2+2*Math.PI/n;},
  (before,from,to)=>{assert.notEqual(before,layout);assert.equal(layout.seatMotion,null);transitions.push([before.angle,layout.angle,from,to]);});
 step(1);step(-1);
 assert.deepEqual(transitions,[[Math.PI*1.5,Math.PI/2+2*Math.PI/3,2,3],[Math.PI/2+2*Math.PI/3,Math.PI*1.5,3,2]]);
});
