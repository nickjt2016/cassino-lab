const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root=path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'src/compact.css'),'utf8');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');

test('Reference stage keeps stock, loose cards and builds in separate lanes',()=>{
  assert.match(css,/--stock-lane:clamp\(39px,12vw,53px\)/);
  assert.match(css,/--build-lane:clamp\(74px,20\.5vw,98px\)/);
  assert.match(css,/\.table-stage:has\(\.table-builds:not\(:empty\)\) \.table-cards/);
  assert.match(css,/position:absolute!important;\s*left:var\(--stock-lane\)!important/);
  assert.match(css,/\.table-stage \.table-builds:not\(:empty\) \{/);
  assert.match(css,/right:2px!important/);
});

test('Four loose cards have predictable row slots even with a build',()=>{
  assert.match(css,/flex:0 0 calc\(\(100% - 3\*clamp\(4px,1\.4vw,8px\) - 8px\)\/4\)/);
  assert.match(css,/max-width:68px/);
  assert.match(css,/justify-content:flex-start/);
});

test('Reference-style build animation shows real card layers and final owner/value panel',()=>{
  assert.match(app,/const layers=cards\.map\(\(card,i\)=>/);
  assert.match(app,/class="build-value-owner"/);
  assert.match(app,/class="build-value-number"/);
  assert.match(app,/await Promise\.all\(buildGhosts\.map/);
  assert.match(app,/const label=destination\.querySelector\('\.build-value'\)/);
});

test('Legal moves remain contextual; capture cards gather before moving as a stack',()=>{
  assert.match(app,/selectable && pickedCard && visibleActionCount/);
  assert.match(app,/captureTrack\(entry,frontPositions\[i\]/);
  assert.match(app,/const stack=ghosts\.map/);
  assert.match(app,/await flipComputerCard\(\)/);
  assert.match(app,/if\(capture\)/);
});

test('Unified setup and exit confirmation are preserved',()=>{
  assert.match(app,/return openSettings\('newgame','choice'\)/);
  assert.match(app,/data-action="new-game-back"/);
  assert.doesNotMatch(app,/overlay\.classList\.add\('modal-stack'\)/);
  assert.match(app,/function showExitConfirm\(\)/);
  assert.match(app,/function cancelExit\(\)/);
  assert.match(app,/function exitGameToMenu\(\)/);
});

test('General and Troubleshooting settings retain Exit to menu as the final footer action',()=>{
 const source=app.slice(app.indexOf('  function renderCpuPlaytestOptions()'),app.indexOf('  function renderRules()'));
 const render=new Function('prefs','busy','dealing','turnInMotion','menuSection',source+'return renderMenu();');
 const html=render({sound:true,undo:true},false,false,false,'general');
 assert.match(html,/<h2>Settings<\/h2>/);
 assert.doesNotMatch(html,/Single-player|Hand 1|Classic Casino|data-action="(?:settings|toggle-animations)"/i);
 assert.match(html,/data-action="rules"[^>]*>[\s\S]*?Current rules/);
 assert.match(html,/data-action="new-match"[^>]*>[\s\S]*?Restart game/);
 assert.match(html,/<div class="dialog-actions"><button data-action="home" class="action-btn primary">Exit to menu<\/button><\/div>$/);
 assert.match(html,/<section id="menu-area-troubleshooting"[^>]* hidden>/);
 assert.match(html,/id="menu-tab-general"[^>]*aria-selected="true"/);
 const troubleshooting=render({sound:true,undo:true,cpuPlaytest:{noCapture:true}},false,false,false,'troubleshooting');
 assert.match(troubleshooting,/<section id="menu-area-general"[^>]* hidden>/);
 assert.match(troubleshooting,/id="menu-tab-troubleshooting"[^>]*aria-selected="true"/);
 const tools=troubleshooting.slice(troubleshooting.indexOf('<section id="menu-area-troubleshooting"'));
 assert.match(tools,/data-action="toggle-cpu-playtest" data-key="noCapture" aria-pressed="true"/);
 assert.match(tools,/<div class="dialog-actions"><button data-action="home" class="action-btn primary">Exit to menu<\/button><\/div>$/);
 assert.doesNotMatch(app,/data-action="rules" class="launch-tile"/);
 assert.match(app,/action === 'toggle-animations' && screen === 'home'/);
 assert.match(app,/action === 'settings' && screen === 'home'/);
});
test('Exit confirmation supports restart, keep playing and save-and-exit',()=>{
 const source=app.slice(app.indexOf('  function renderExitConfirm()'),app.indexOf('  function renderDialogBody()'));
 const html=new Function(source+'return renderExitConfirm;')()();
 assert.match(html,/data-action="new-match"[^>]*>Restart game<\/button>/);
 assert.match(html,/data-action="cancel-exit"[^>]*>Keep playing<\/button>/);
 assert.match(html,/data-action="confirm-exit"[^>]*>Exit to menu<\/button>/);
 assert.match(app,/if \(action === 'new-match'\) return startNewMatch\(game.rules, true\)/);
 assert.match(app,/showThemedConfirmation\('Restart game\?', 'Your current match will be replaced\.'/);
});

test('The simplified home menu offers only available main actions',()=>{
 const source=app.slice(app.indexOf('  function renderHome()'),app.indexOf('  // The six original audition recordings'));
 const home=new Function('hasSavedMatch','game','APP_VERSION','modal','escapeHtml',source+'return renderHome();');
 const game={rules:{name:'Classic Cassino'},players:[{},{}],round:3};
 const saved=home(true,game,'0.13.6','',String);
 const actions=html=>[...html.matchAll(/data-action="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(actions(saved),['resume-game','setup-new-game','settings']);
 assert.match(saved,/Classic Cassino · 2 players · Hand 3/);
 assert.doesNotMatch(saved,/FISHING CARD GAMES|Coming later|Multiplayer|Game Variations|Offline-ready|vs Bot/);
 assert.match(saved,/launch-logo-art/);
 assert.match(saved,/v0\.13\.6/);
 const fresh=home(false,game,'0.13.6','',String);
 assert.deepEqual(actions(fresh),['setup-new-game','settings']);
 assert.match(fresh,/class="launch-primary" data-action="setup-new-game"/);
});

test('Home Settings contains preferences and testing tools but not in-game actions',()=>{
 const source=app.slice(app.indexOf('  function renderCpuPlaytestOptions()'),app.indexOf('  function renderRules()'));
 const render=new Function('prefs','busy','dealing','turnInMotion','menuSection','screen',source+'return renderMenu();');
 const prefs={sound:true,undo:true,animations:false,cpuPlaytest:{noCapture:true}};
 const html=render(prefs,false,false,false,'general','home');
 for(const action of ['toggle-sound','toggle-animations','open-soundboard','toggle-undo'])assert.ok(html.includes('data-action="'+action+'"'),action);
 assert.doesNotMatch(html,/data-action="(?:rules|history|new-match|home)"|Continue playing/);
 assert.match(html,/id="menu-tab-troubleshooting"/);
 const tools=render(prefs,false,false,false,'troubleshooting','home');
 assert.match(tools,/id="menu-tab-troubleshooting"[^>]*aria-selected="true"/);
 assert.match(tools,/data-action="toggle-cpu-playtest" data-key="noCapture" aria-pressed="true"/);
});

test('Closing the Soundboard returns to Settings',()=>{
 const source=app.slice(app.indexOf('  function closeSoundboard()'),app.indexOf('  // Reconcile mounted dialogs'));
 const run=new Function('stopSoundboard','render','applyPendingUpdate','let modal="soundboard";'+source+'closeSoundboard();return modal;');
 const calls=[];
 assert.equal(run(()=>calls.push('stop'),area=>calls.push(area),()=>calls.push('update')),'menu');
 assert.deepEqual(calls,['stop','overlay','update']);
});

test('Flat menu palette removes decorative gradients without changing shared card state highlights',()=>{
 const rules=fs.readFileSync(path.join(root,'src/rules-menu.css'),'utf8');
 const flat=rules.slice(rules.indexOf('/* Flat Fishing Lab palette'));
 assert.match(flat,/--menu-forest: #12442d/);
 assert.match(flat,/--menu-gold: #e9cc78/);
 assert.match(flat,/\.launch-screen \{ background: var\(--menu-forest\); \}/);
 assert.match(flat,/\.launch-screen \.launch-actions \.launch-primary \{ background: var\(--menu-gold\)/);
 assert.doesNotMatch(flat,/gradient\(/);
 assert.match(flat,/card-cell:not\(\.selected,\.is-current,\.is-assigned,\.is-reserved\)/);
});

test('All destructive confirmations are app-rendered instead of native browser prompts',()=>{
 assert.doesNotMatch(app,/\b(?:confirm|alert|prompt)\s*\(/);
 for(const label of ['Restart game?','Delete saved variant?','Start a new match?']){
  assert.ok(app.includes("showThemedConfirmation('"+label+"'"),label);
 }
 const source=app.slice(app.indexOf('  let themedChoicePanel=null;'),app.indexOf('  function showThemedCopy('));
 const doc={activeElement:null};
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.inert=false;this.disabled=false;}
  append(...nodes){for(const node of nodes){this.children.push(node);node.parent=this;}}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
  get isConnected(){return this===panel||!!this.parent?.isConnected;}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(type,cb){this.events[type]=cb;}
  focus(){doc.activeElement=this;}
 }
 const panel=new Node('panel');panel.ownerDocument=doc;
 const trigger=new Node('button'),previouslyInert=new Node('section');previouslyInert.inert=true;
 panel.append(trigger,previouslyInert);trigger.focus();
 doc.createElement=tag=>new Node(tag);
 const h=new Function('app',source+'return {show:showThemedConfirmation,close:closeThemedChoice};')({querySelector:()=>panel});
 let confirmed=0;
 const show=()=>{
  h.show('Delete saved variant?','Keep the current match.','Delete',()=>confirmed++);
  const shade=panel.children.at(-1),sheet=shade.children[0],[cancel,accept]=sheet.children[2].children;
  assert.equal(sheet.attrs.role,'alertdialog');assert.equal(doc.activeElement,cancel);
  assert.ok(trigger.inert);assert.equal(confirmed,0);
  return {shade,cancel,accept};
 };
 const event={stopPropagation(){},preventDefault(){}};
 let {shade,cancel,accept}=show();
 shade.events.keydown({...event,key:'Tab'});assert.equal(doc.activeElement,accept);
 shade.events.keydown({...event,key:'Escape'});
 assert.equal(confirmed,0);assert.equal(doc.activeElement,trigger);
 assert.equal(trigger.inert,false);assert.equal(previouslyInert.inert,true);
 assert.equal(panel.children.length,2);
 ({cancel}=show());cancel.events.click(event);
 assert.equal(confirmed,0);assert.equal(panel.children.length,2);
 ({accept}=show());accept.events.click(event);
 assert.equal(confirmed,1);assert.equal(panel.children.length,2);
 assert.equal(trigger.inert,false);assert.equal(previouslyInert.inert,true);
});
