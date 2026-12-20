const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../src/rules-menu.css'),'utf8');
const source=app.slice(app.indexOf('  function windowMotionEnabled()'),app.indexOf('  function mainWindowKey()'));
function harness(){
 let reduced=false;
 const mounted=[],calls=[];
 const buildNode=(name,rect={left:0,top:0,width:360,height:800,bottom:800},child=null)=>{
   const classes=new Set(name==='choice'?['themed-choice-shade']:[]);
   const node={name,style:{},attrs:{id:name},classList:{contains:c=>classes.has(c),add:c=>classes.add(c)},inert:false,parent:false,removed:false,
    scrollTop:0,scrollLeft:0,querySelector:()=>child,querySelectorAll:selector=>child?[child]:[],getBoundingClientRect:()=>rect,
    setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},
    cloneNode(){const copy=buildNode(name+'-copy',rect,child?.cloneNode());copy.scrollTop=node.scrollTop;copy.scrollLeft=node.scrollLeft;return copy;},
    remove(){this.removed=true;this.parent=false;},
    animate(frames,options){
     let resolve;const finished=new Promise(r=>resolve=r);
     const animation={finished,cancelled:false,cancel(){this.cancelled=true;resolve();},complete:resolve};
     calls.push({node,frames,options,animation});return animation;
    }};
   return node;
 };
 const doc={defaultView:{matchMedia:()=>({matches:reduced}),getComputedStyle:()=>({backgroundColor:'rgba(18, 42, 36, 0.6)'})},
   body:{appendChild(node){node.parent=true;mounted.push(node);}}};
 const api=new Function('app',source+'return {fadeChoice,mainWindowMotion,windowSnapshot,pushWindowPage,revealWindowPopup,pushWindowSheet,dealViewDepth,cancelWindowTransition};')({ownerDocument:doc});
 const root=()=>buildNode('popup',undefined,buildNode('sheet',{left:20,top:200,width:320,height:400,bottom:600}));
 return {...api,node:buildNode,root,mounted,calls,reduce:()=>{reduced=true;}};
}
test('Menu hierarchy determines forward push, reverse push and popup reveal; gameplay is never an incoming animated page',()=>{
 const {mainWindowMotion:plan}=harness();
 assert.deepEqual(plan('','settings:choice',false,true,true,false),{kind:'push',direction:1});
 assert.deepEqual(plan('settings:choice','settings:customize',true,true,true,false),{kind:'push',direction:1});
 assert.equal(plan('settings:customize','settings:category:deck',true,true,true,false).direction,1);
 assert.equal(plan('settings:category:deck','settings:deck-editor',true,true,true,false).direction,1);
 assert.equal(plan('settings:deck-editor','settings:category:deck',true,true,true,false).direction,-1);
 assert.equal(plan('settings:category:players','settings:customize',true,true,true,false).direction,-1);
 assert.equal(plan('settings:choice','',true,false,true,true).direction,-1);
 assert.deepEqual(plan('settings:customize','',true,false,true,false),{kind:'push',direction:1});
 assert.equal(plan('','menu',false,false,true,false).kind,'reveal');
 assert.equal(plan('menu','soundboard',false,false,true,false).kind,'reveal');
 assert.equal(plan('menu','',false,false,true,true).kind,'reveal');
});
test('Full screen page transitions push both surfaces by one complete width; Back reverses both directions',()=>{
 const h=harness(),original=h.node('original'),next=h.node('next');
 const snapshot=h.windowSnapshot(original);
 h.pushWindowPage('main',snapshot,next,1);
 assert.deepEqual(h.calls.map(c=>c.frames),[
  [{transform:'translateX(0%)'},{transform:'translateX(-100%)'}],
  [{transform:'translateX(100%)'},{transform:'translateX(0%)'}]
 ]);
 assert.ok(h.calls.every(c=>c.options.duration===240&&c.options.fill==='both'));
 assert.ok(snapshot.copy.inert&&snapshot.copy.parent);
 assert.equal(snapshot.copy.attrs['aria-hidden'],'true');assert.equal(snapshot.copy.attrs.id,undefined);
 const second=h.windowSnapshot(next);
 h.pushWindowPage('main',second,original,-1);
 assert.ok(snapshot.copy.removed);assert.ok(h.calls.slice(0,2).every(c=>c.animation.cancelled));
 assert.deepEqual(h.calls.slice(2).map(c=>c.frames),[
  [{transform:'translateX(0%)'},{transform:'translateX(100%)'}],
  [{transform:'translateX(-100%)'},{transform:'translateX(0%)'}]
 ]);
 h.cancelWindowTransition('main');assert.ok(second.copy.removed);
});
test('Popup rises from below its frame and descends when dismissed; only its backdrop changes opacity',()=>{
 const h=harness(),incoming=h.root(),sheet=incoming.querySelector();
 h.revealWindowPopup('choice',null,incoming);
 assert.deepEqual(h.calls[0].frames,[{transform:'translateY(602px)'},{transform:'translateY(0px)'}]);
 assert.equal(h.calls[0].node,sheet);assert.equal(h.calls[0].options.duration,220);
 assert.deepEqual(h.calls[1].frames,[{backgroundColor:'transparent'},{backgroundColor:'rgba(18, 42, 36, 0.6)'}]);
 h.cancelWindowTransition('choice');
 const old=h.windowSnapshot(incoming);h.revealWindowPopup('choice',old,null);
 assert.deepEqual(h.calls[2].frames,[{transform:'translateY(0px)'},{transform:'translateY(602px)'}]);
 assert.equal(h.calls[2].node,old.sheet);
 assert.deepEqual(h.calls[3].frames,[{backgroundColor:'rgba(18, 42, 36, 0.6)'},{backgroundColor:'transparent'}]);
 h.cancelWindowTransition('choice');assert.ok(old.copy.removed);
});
test('Nested deal views use clipped directional pushes while retaining the task shell',()=>{
 const h=harness(),popup=h.root(),old=h.windowSnapshot(popup);
 assert.equal(h.dealViewDepth('s:seating'),0);assert.equal(h.dealViewDepth('s:hand:0'),1);
 assert.equal(h.dealViewDepth('s:deck:0:0'),2);
 h.pushWindowSheet('deal',old,popup,1);
 assert.equal(h.calls[0].node,old.sheet);
 assert.equal(h.calls[0].frames[1].clipPath,'inset(0 0 0 100%)');
 assert.equal(h.calls[1].frames[0].transform,'translateX(100%)');
 assert.equal(h.calls[1].frames[0].clipPath,'inset(0 100% 0 0)');
 assert.equal(old.copy.style.backgroundColor,'transparent');
 h.cancelWindowTransition('deal');
 const reversed=h.windowSnapshot(popup);h.pushWindowSheet('deal',reversed,popup,-1);
 assert.equal(h.calls[2].frames[1].transform,'translateX(100%)');
 assert.equal(h.calls[3].frames[0].transform,'translateX(-100%)');
 h.cancelWindowTransition('deal');
});
test('Completion removes snapshots and animation effects; reduced motion creates no moving layers',async()=>{
 const h=harness(),original=h.root(),next=h.root(),old=h.windowSnapshot(original);
 h.pushWindowPage('main',old,next,1);
 h.calls.forEach(c=>c.animation.complete());
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(old.copy.removed);assert.ok(h.calls.every(c=>c.animation.cancelled));
 h.reduce();assert.equal(h.windowSnapshot(next),null);
 h.pushWindowPage('main',null,next,1);h.revealWindowPopup('deal',null,next);
 assert.equal(h.calls.length,2);
});
test('Routing owns motion; ordinary renders retain existing resize behavior and inline dropdowns stay anchored',()=>{
 assert.match(app,/if\(changed\)\{[\s\S]*?pushWindowPage\('main',snapshot/);
 assert.match(app,/if\(change\)pushWindowSheet\('deal',snapshot,popup/);
 assert.match(app,/revealWindowPopup\('deal',null,popup\)/);
 assert.match(app,/revealWindowPopup\('deal',snapshot,null\)/);
 assert.match(app,/fadeChoice\(inline\?list:overlay\)/);
 assert.match(css,/\.window-motion-ghost \{[^}]*pointer-events: none !important/);
 assert.doesNotMatch(css,/animation: themed-inline-reveal/);
 assert.doesNotMatch(css,/window-fade-in|window-fade-out|themed-choice-appear/);
});

test('Choices and help fade both ways, preserving the displayed opacity on quick dismissal',()=>{
 const h=harness(),popup=h.root();
 h.fadeChoice(popup);
 assert.deepEqual(h.calls[0].frames,[{opacity:0},{opacity:1}]);
 const snapshot=h.windowSnapshot(popup);snapshot.opacity=.4;
 h.fadeChoice(null,snapshot);
 assert.equal(h.calls[1].node,snapshot.copy);
 assert.deepEqual(h.calls[1].frames,[{opacity:.4},{opacity:0}]);
 assert.ok(snapshot.copy.inert);
 h.cancelWindowTransition('choice');assert.ok(snapshot.copy.removed);
 h.reduce();h.fadeChoice(popup);assert.equal(h.calls.length,2);
});
test('Help opens outside the menu and restores focus and prior inert state on every close path',()=>{
 const source=app.slice(app.indexOf('  let themedChoicePanel=null;'),app.indexOf('  function showThemedConfirmation('));
 const events={},doc={activeElement:null},control=()=>({focus(){doc.activeElement=this;}});
 const close=control(),body=control(),other={inert:true},content={inert:false};
 const panel={children:[content,other],append(el){el.isConnected=true;this.popup=el;}};
 doc.createElement=()=>({querySelector:s=>s==='button'?close:body,addEventListener:(k,f)=>events[k]=f,remove(){this.isConnected=false;}});
 const trigger={...control(),closest:()=>panel,ownerDocument:doc,isConnected:true,dataset:{action:'info-setting',key:'deckPreset',title:'Deck presets'},
   setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];}};
 const api=new Function('app','cancelWindowTransition','fadeChoice','escapeHtml','ruleExplanation','difficultyExplanation',
   source+'return {showRuleHelp,closeThemedChoice};')({},()=>{},()=>{},String,k=>'Help for '+k,()=>'All levels');
 for(const how of ['backdrop','close','Escape','Back']){
   api.showRuleHelp(trigger);
   assert.match(panel.popup.innerHTML,/role="dialog"/);
   assert.ok(panel.popup.innerHTML.includes(how==='Back'?'All levels':'Help for deckPreset'));
   assert.ok(content.inert&&other.inert);assert.equal(doc.activeElement,close);
   const event={stopPropagation(){},preventDefault(){}};
   if(how==='Escape')events.keydown({...event,key:how});
   else if(how==='Back')api.closeThemedChoice();
   else events.click({...event,target:how==='close'?close:panel.popup});
   assert.equal(content.inert,false);assert.ok(other.inert);
   assert.equal(doc.activeElement,trigger);assert.equal(trigger['aria-expanded'],'false');
   assert.ok(!panel.popup.isConnected);
   if(how==='Escape')trigger.dataset.action='difficulty-info';
 }
});
