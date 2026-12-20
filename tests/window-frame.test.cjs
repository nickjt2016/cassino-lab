const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../src/rules-menu.css'),'utf8');

function geometryHarness(){
 let reduced=false,rect={width:340,height:240};
 const calls=[];
 const panel={
  getBoundingClientRect:()=>({...rect}),
  animate(frames,options){
   const motion={frames,options,cancelled:false,cancel(){this.cancelled=true;this.oncancel?.();}};
   calls.push(motion);return motion;
  }
 };
 const source=app.slice(app.indexOf('  function windowMotionEnabled()'),app.indexOf('  function windowSnapshot('));
 const api=new Function('app',source+'return {read:readWindowSize,animate:animateWindowResize};')({
  ownerDocument:{defaultView:{matchMedia:()=>({matches:reduced})}}
 });
 return {panel,calls,...api,set:(width,height)=>{rect={width,height};},reduce:()=>{reduced=true;}};
}

test('Fixed customization and full-size editors use precisely the same viewport-bounded frame',()=>{
 const rule=css.match(/\.overlay \.dialog:has\(> \.new-game-content\[data-setup-frame="fixed"\]\),[\s\S]*?\n\}/)?.[0];
 assert.ok(rule);
 assert.match(rule,/\.dialog:has\(> \.deck-customizer-content\)/);
 assert.match(rule,/\.dialog:has\(> \.opening-deal-popup-content\)/);
 assert.match(rule,/--setup-frame-height: min\(94dvh, calc\(100dvh/);
 assert.match(rule,/height: var\(--setup-frame-height\);/);
 assert.match(rule,/max-height: var\(--setup-frame-height\);/);
 assert.match(css,/\.dialog:has\(> \.new-game-content\[data-setup-frame="fixed"\]\) > \.dialog-content,[\s\S]*?flex: 1 1 auto; min-height: 0; overflow-y: auto;/);
});

test('A content-driven size change animates both frame dimensions without scaling text',()=>{
 const h=geometryHarness(),before=h.read(h.panel);
 h.set(390,790);h.animate(h.panel,before);
 assert.equal(h.calls.length,1);
 const {frames,options}=h.calls[0];
 assert.deepEqual(frames,[{width:'340px',height:'240px',maxWidth:'340px',maxHeight:'240px'},{width:'390px',height:'790px',maxWidth:'390px',maxHeight:'790px'}]);
 assert.equal(options.duration,200);assert.equal(options.easing,'ease-in-out');
 h.calls[0].onfinish();
 h.animate(h.panel,h.read(h.panel));assert.equal(h.calls.length,1);
});

test('Rapid changes resume from the actual displayed size and cancel the previous animation',()=>{
 const h=geometryHarness(),before=h.read(h.panel);
 h.set(390,790);h.animate(h.panel,before);
 h.set(360,460);const visible=h.read(h.panel);
 assert.deepEqual(visible,{width:360,height:460});assert.ok(h.calls[0].cancelled);
 h.set(390,600);h.animate(h.panel,visible);
 assert.equal(h.calls[1].frames[0].height,'460px');
 assert.equal(h.calls[1].frames[1].height,'600px');
});

test('Stable preset frames do not replay a size animation, and reduced motion is respected',()=>{
 const h=geometryHarness();
 h.set(390,790);const fixed=h.read(h.panel);
 h.animate(h.panel,fixed);assert.equal(h.calls.length,0);
 h.reduce();assert.equal(h.read(h.panel),null);
 h.set(390,440);h.animate(h.panel,fixed);assert.equal(h.calls.length,0);
});

test('Both main and nested dialogs capture and animate geometry around rendering',()=>{
 assert.match(app,/const previous=readWindowSize\(old\?\.querySelector\(':scope > \.dialog'\)\);\s*renderApp\(mode\);[\s\S]*?animateWindowResize\(panel,previous\)/);
 assert.match(app,/const panel=popup\.querySelector\('\.dialog'\),previous=readWindowSize\(panel\);\s*syncDialogContent\(panel,markup\);[\s\S]*?animateWindowResize\(panel,previous\)/);
});

test('The flat hub retains touch targets, subtle dividers and a full-width primary button',()=>{
 assert.match(css,/\.customize-hub \.customize-category-row \{[\s\S]*?min-height: 44px;[\s\S]*?border: 0; border-bottom: 1px solid var\(--rules-divider\);[\s\S]*?background: transparent;/);
 assert.match(css,/\.customize-hub \.new-game-preset-row \{[\s\S]*?background: var\(--rules-green-soft\)/);
 assert.match(css,/\.rules-content \.new-game-reset \{[\s\S]*?min-height: 44px;[\s\S]*?border: 0;[\s\S]*?background: transparent/);
 assert.match(css,/\.dialog:has\(> \.customize-hub\) > \.rules-footer \.dialog-actions > \.action-btn\.primary \{ flex: 1 1 100%; \}/);
});

test('The flat palette preserves signature gold without disguising disabled actions',()=>{
 assert.match(css,/\.overlay \.dialog \{ background: var\(--menu-cream\); border: 1px solid var\(--menu-gold-border\)/);
 assert.match(css,/\.overlay \.dialog:has\(> \.customize-hub\) > \.rules-footer \.dialog-actions > \.action-btn\.primary:not\(:disabled\) \{\s*background: var\(--menu-gold\); border-color: var\(--menu-gold-border\); color: var\(--rules-ink\)/);
 assert.match(css,/\.overlay \.dialog \.dialog-actions \.action-btn\.primary:disabled \{ background: #dedfd2/);
});

test('The setup flow fills the viewport instead of retaining a centered popup',()=>{
 assert.match(app,/const setupPage=modal==='settings'&&!!newGameStage/);
 assert.match(app,/setupPage\?' setup-page':''/);
 assert.match(app,/setupPage\?'region':'dialog'/);
 assert.match(css,/\.overlay\.setup-page > \.dialog:has\(> \.new-game-content\[data-setup-frame="fixed"\]\),[\s\S]*?width: 100%; max-width: none; height: 100dvh; max-height: 100dvh;[\s\S]*?border: 0; border-radius: 0/);
 assert.match(css,/\.overlay\.setup-page > \.dialog > \.dialog-content \{ flex: 1 1 auto; min-height: 0; overflow-y: auto; \}/);
});
test('Forest and Gold is shared across menus and choice sheets; card art and errors remain distinct',()=>{
 assert.match(css,/--menu-forest: #123b2b;/);
 assert.match(css,/--rules-paper: var\(--menu-forest\);[\s\S]*?--rules-ink: var\(--menu-white\);[\s\S]*?--rules-error: var\(--menu-error\)/);
 assert.match(css,/\.overlay \.dialog \.customize-hub \.new-game-preset-row \{\s*background: var\(--menu-gold\);/);
 assert.match(css,/\.overlay \.themed-choice-sheet \{ background: var\(--menu-forest\); color: var\(--menu-white\);/);
 assert.match(css,/\.overlay \.dialog \.menu-row\.danger-row \{ background: var\(--menu-error-panel\)/);
 assert.match(css,/\.card-cell-grid \.card-cell \{[\s\S]*?background:var\(--menu-field\);color:var\(--menu-white\)/);
});

test('Forest and Gold text pairs meet 4.5:1 contrast, including expanded difficulty headings',()=>{
 const token=name=>[...css.matchAll(new RegExp('--menu-'+name+': *(#[0-9a-f]{6});','gi'))].at(-1)[1];
 const luminance=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 for(const [fg,bg] of [...['forest','field','raised'].flatMap(bg=>['white','muted','gold-text'].map(fg=>[fg,bg])),['dark-ink','gold'],['muted','disabled'],['error','field']]){
  const vals=[luminance(token(fg)),luminance(token(bg))].sort((a,b)=>b-a);
  assert.ok((vals[0]+.05)/(vals[1]+.05)>=4.5,fg+' on '+bg);
 }
 assert.match(css,/\.rules-help-content \.difficulty-explanations b \{ color: var\(--menu-white\);/);
 assert.match(css,/\.rules-help-content \.difficulty-explanations \.current b, [^{]+\{ color: var\(--menu-gold-text\); \}/);
 assert.match(css,/\.player-setup-controls \{\s*display: grid; grid-template-columns: repeat\(2,minmax\(0,1fr\)\)/);
});

test('Structural menu sections share one borderless surface and preserve actual controls and conflicts',()=>{
 const flat=css.slice(css.indexOf('/* One continuous menu surface.'));
 const rule=flat.slice(0,flat.indexOf('padding-inline: 0;')+'padding-inline: 0;'.length);
 for(const selector of ['rules-group','player-setup-group','custom-value-editor','card-point-editor','preset-filter-options','preset-results','difficulty-explanations','rule-option-help','sequence-step','sequence-refill','sequence-requirement','sequence-allocation','sequence-legacy-settings']){
  assert.ok(rule.includes('.'+selector),selector);
 }
 assert.match(rule,/:not\(\.has-rule-conflict\):not\(\.rule-error\)\s*\{\s*background: transparent;\s*border: 0;\s*border-radius: 0;\s*box-shadow: none;/);
 for(const selector of ['.card-cell','.rules-select-control','.team-cycle-control','.visual-deal-btn','.action-btn'])assert.ok(!rule.includes(selector),selector);
 assert.match(flat,/\.visual-deal-map,\.visual-deal-toolbar\) \{\s*background: transparent;\s*border: 0;/);
 assert.match(flat,/\.cpu-playtest-options,\.soundboard-category,\.soundboard-status,\.soundboard-summary,\.rules-points\) \{\s*background: transparent;\s*border: 0;/);
 assert.match(flat,/\.sequence-add > summary \{\s*border: 1px solid var\(--menu-gold-border\)/);
});

test('Green selector cells preserve legible ink and distinct copy counts',()=>{
 const token=name=>[...css.matchAll(new RegExp('--'+name+': *(#[0-9a-f]{6});','gi'))].at(-1)[1];
 const luminance=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 for(const [fg,bg] of [['menu-white','menu-field'],['menu-error','menu-field'],['menu-warning','menu-field'],['cell-red-ink','menu-field'],['cell-red-ink','menu-raised'],['cell-excluded-ink','menu-forest'],['cell-excluded-red','menu-forest'],['menu-white','cell-count-background'],['menu-dark-ink','menu-gold']]){
  const [b,a]=[luminance(token(fg)),luminance(token(bg))].sort((x,y)=>x-y);
  assert.ok((a+.05)/(b+.05)>=4.5,fg+' on '+bg);
 }
 assert.match(css,/\.card-cell\.is-excluded\{background:var\(--menu-forest\);border-color:var\(--cell-excluded-border\)/);
 assert.match(css,/\.deck-count-cell\.card-cell\[data-count="2"\] \{\s*background: var\(--menu-field\);\s*border: 2px solid var\(--menu-gold\)/);
 assert.match(css,/\.deck-count-cell\.card-cell\[data-count="2"\]::after \{[^}]*border: 1px solid var\(--menu-gold\)/);
 assert.doesNotMatch(css,/\[data-count="2"\][^{]*\{[^}]*background:\s*var\(--menu-gold\)/);
});

test('Error surfaces and badges stay dark across menu and legacy styles',()=>{
 const compact=fs.readFileSync(path.join(__dirname,'../src/compact.css'),'utf8');
 assert.match(css,/--menu-error-panel: var\(--menu-field\)/);
 for(const [,selector,body] of (compact+css).matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  if(/\.(?:rule-conflict-icon|rules-issue|has-rule-conflict|deal-failure|rule-error|game-error|danger-row|rules-panel-issues)\b/.test(selector)&&!selector.includes(':not(.has-rule-conflict)'))
   assert.doesNotMatch(body,/background(?:-color)?:\s*(?:#[ef][a-f0-9]{5}|white\b)/i,selector);
 }
});

test('Expanded issue list uses available space rather than a fixed height, preserving actions',()=>{
 const compact=fs.readFileSync(path.join(__dirname,'../src/compact.css'),'utf8');
 assert.doesNotMatch(compact,/\.rules-issues\{[^}]*max-height:/);
 assert.match(css,/\.dialog:has\(> \.rules-footer > \.rules-issues\) > \.rules-footer \{[^}]*display: flex;[^}]*min-height: 0; flex: 0 1 auto;/);
 assert.match(css,/\.rules-footer > \.rules-issues \{[^}]*min-height: 0; max-height: none; overflow-y: auto;/);
 assert.match(css,/\.rules-footer > :not\(\.rules-issues\) \{\s*flex: 0 0 auto;/);
 assert.match(css,/\.overlay\.setup-page > \.dialog:has\(> \.rules-footer > \.rules-issues\) > \.dialog-content \{[^}]*flex: 1 1 0; min-height: 0;/);
});

test('Player conflicts add no padding or panel; details occupy the full row below shared tracks',()=>{
 assert.match(css,/\.player-setup-controls > \.rules-setting\.has-rule-conflict \{\s*padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none;/);
 assert.match(css,/\.player-setup-controls > \.rules-setting \{ grid-row: 1 \/ span 2; grid-template-rows: subgrid; \}/);
 assert.match(css,/\.player-setup-controls \.rules-label \{[^}]*align-items: center;[^}]*min-height: max\(18px,1.5em\)/);
 assert.match(app,/teamModeSetting\(\)\+'<\/div>'\+playerSetupIssueNotes\(\)/);
});


test('Players use a gold stepper with two touch-sized buttons and equal seating spacing',()=>{
 assert.match(app,/id="rule-playerCount" class="player-count-stepper"/);
 assert.match(css,/\.player-count-stepper \{[\s\S]*?grid-template-columns: minmax\(44px,1fr\) minmax\(0,1fr\) minmax\(44px,1fr\)/);
 assert.match(css,/\.player-count-stepper > button \{[\s\S]*?min-width: 44px; min-height: 44px/);
 assert.match(css,/\.player-setup-group \.setup-table-figure \{ padding: clamp\(16px,3dvh,26px\) 0; \}/);
 assert.match(css,/\.player-difficulty \{ margin-top: 0;/);
});
