// Injected inside the app closure only by menu-state-browser.html.
// Every assertion exercises actual production renderers and DOM nodes.
  const menuStateAudit={running:false,tests:[],errors:[],revision:0};
  const auditAssert=(condition,message)=>{if(!condition)throw Error(message);};
  const auditNear=(actual,expected,message)=>auditAssert(Math.abs(actual-expected)<=1,message+' ('+actual+' vs '+expected+')');
  const auditNode=selector=>{const node=app.querySelector(selector);auditAssert(node,'Missing '+selector);return node;};
  const auditChange=(node,value)=>{
    if(node.type==='checkbox')node.checked=!!value;else node.value=String(value);
    node.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const auditFrames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  function auditReset(inGame=false){
    cancelMotion();cancelComputerSearch();
    if(pendingBot!==null){clearTimeout(pendingBot);pendingBot=null;}
    game=E.newMatch(E.rulesFor('classic'),()=>.61);game.turn=0;
    prefs={...prefs,sound:false,animations:false,undo:true,cpuPlaytest:{}};
    checkpoint=null;lastMotion='';toast='';modal='';draft=null;menuSection='general';
    busy=dealing=turnInMotion=false;resetSelection();
    screen=inGame?'game':'home';app.innerHTML='';render();
    if(!inGame)openSettings('newgame');
  }
  function auditScrollableArea(){
    const area=auditNode('.variations-content');
    area.scrollTop=Math.min(140,Math.max(0,area.scrollHeight-area.clientHeight));
    return area;
  }
  function auditReport(){
    parent.postMessage({kind:'menu-state-result',result:{revision:++menuStateAudit.revision,
      running:menuStateAudit.running,viewport:[innerWidth,innerHeight],version:APP_VERSION,
      passed:menuStateAudit.tests.filter(test=>test.passed).length,
      failed:menuStateAudit.tests.filter(test=>!test.passed).length,
      tests:menuStateAudit.tests,errors:menuStateAudit.errors}},'*');
  }
  async function auditCase(name,run){
    try{await run();menuStateAudit.tests.push({name,passed:true});}
    catch(error){menuStateAudit.tests.push({name,passed:false,error:String(error.stack||error)});}
  }
  async function runMenuStateChecks(){
    if(menuStateAudit.running)return;
    menuStateAudit.running=true;menuStateAudit.tests=[];menuStateAudit.errors=[];auditReport();
    await auditCase('Dialog reconciliation retains scroll, focus and keyed controls while applying checked/select state',()=>{
      auditAssert(typeof syncDialogContent==='function','Stable dialog synchronization helper is missing');
      const host=document.createElement('section');
      host.style.cssText='position:fixed;left:-10000px;top:0;width:300px';
      document.body.append(host);
      const markup=(checked,selected,extra)=>'<div id="fixture-scroll" class="dialog-content" style="height:90px;overflow:auto"><div style="height:180px"></div><input id="fixture-number" type="number" value="9"><input id="fixture-checkbox" type="checkbox" '+(checked?'checked':'')+'><select id="fixture-select"><option value="a" '+(selected==='a'?'selected':'')+'>A</option><option value="b" '+(selected==='b'?'selected':'')+'>B</option></select><button data-action="fixture-action" data-value="same">'+(extra?'Updated':'Original')+'</button>'+(extra?'<p id="fixture-note">New dependent help</p>':'')+'<div style="height:200px"></div></div>';
      try{
        host.innerHTML=markup(true,'a',false);
        const area=host.querySelector('#fixture-scroll'),input=host.querySelector('#fixture-number'),checkbox=host.querySelector('#fixture-checkbox');
        const select=host.querySelector('#fixture-select'),button=host.querySelector('[data-action="fixture-action"]');
        area.scrollTop=55;input.focus({preventScroll:true});
        syncDialogContent(host,markup(false,'b',true));
        auditAssert(host.querySelector('#fixture-scroll')===area,'Scroll container was replaced');
        auditAssert(host.querySelector('#fixture-number')===input,'Focused numeric control was replaced');
        auditAssert(document.activeElement===input,'Numeric focus was lost');
        auditAssert(host.querySelector('#fixture-checkbox')===checkbox&&!checkbox.checked,'Unchecked state failed to synchronize');
        auditAssert(host.querySelector('#fixture-select')===select&&select.value==='b','Selected option failed to synchronize');
        auditAssert(host.querySelector('[data-action="fixture-action"]')===button&&button.textContent==='Updated','Keyed action was replaced or stale');
        auditNear(area.scrollTop,55,'Nested dialog scroll changed');
      }finally{host.remove();}
    });
    await auditCase('Removing preceding content preserves focus and the text selection inside a moved keyed group',()=>{
      const host=document.createElement('section');
      host.style.cssText='position:fixed;left:-10000px;top:0;width:300px';document.body.append(host);
      const field='<label id="fixture-keyed-group"><input id="fixture-caret" type="text" value="12345"></label>';
      try{
        host.innerHTML='<p id="fixture-old-help">Previous explanatory block</p>'+field;
        const group=host.querySelector('#fixture-keyed-group'),input=host.querySelector('#fixture-caret');
        input.focus({preventScroll:true});input.setSelectionRange(2,4);
        syncDialogContent(host,field);
        auditAssert(host.querySelector('#fixture-keyed-group')===group&&host.querySelector('#fixture-caret')===input,'Existing field group was recreated');
        auditAssert(document.activeElement===input,'Moving the retained field group dropped focus');
        auditAssert(input.selectionStart===2&&input.selectionEnd===4,'Moving the retained field group reset the text selection');
      }finally{host.remove();}
    });
    await auditCase('Changing a select keeps the active tab, focused control and menu scroll',()=>{
      auditReset();selectRulesTab('score');
      const area=auditScrollableArea(),top=area.scrollTop,select=auditNode('[data-setting="sweepPoints"]');
      const tab=auditNode('#rules-tab-score');select.focus({preventScroll:true});
      auditChange(select,5);
      auditAssert(auditNode('.variations-content')===area,'Setup scroll container was replaced');
      auditAssert(auditNode('[data-setting="sweepPoints"]')===select,'Selected rule control was replaced');
      auditAssert(document.activeElement===select,'Select focus was lost');
      auditAssert(select.value==='5'&&draft.sweepPoints===5,'Edited option was reset');
      auditAssert(auditNode('#rules-tab-score')===tab&&tab.getAttribute('aria-selected')==='true','Selected tab reset');
      auditNear(area.scrollTop,top,'Option change reset menu scroll');
    });
    await auditCase('Checkbox edits and preset changes update the same controls in both directions',()=>{
      auditReset();selectRulesTab('build');
      const control=auditNode('[data-setting="builds"]');
      auditAssert(control.checked,'Classic building should begin enabled');
      auditChange(control,false);
      auditAssert(auditNode('[data-setting="builds"]')===control&&!control.checked&&!draft.builds,'Switch off was not retained');
      selectVariation('royal');
      auditAssert(auditNode('[data-setting="builds"]')===control&&control.checked&&draft.builds,'Preset did not restore checked state');
      selectVariation('scopa');
      auditAssert(auditNode('[data-setting="builds"]')===control&&!control.checked&&!draft.builds,'Preset did not clear checked state');
      auditAssert(activeRulesTab()==='build','Choosing a variation reset the active tab');
    });
    await auditCase('Numeric validation does not detach a tab being clicked during blur',()=>{
      auditReset();selectRulesTab('score');
      const input=auditNode('[data-setting="sameSuitBonus"]'),tab=auditNode('#rules-tab-capture');
      input.focus({preventScroll:true});input.value='3';
      // Browser change fires as a numeric input loses focus before the target's
      // click. Reuse the original target, just as that pending click would.
      input.dispatchEvent(new Event('change',{bubbles:true}));
      auditAssert(tab.isConnected&&auditNode('#rules-tab-capture')===tab,'Validation detached the pending tab target');
      tab.click();
      auditAssert(activeRulesTab()==='capture','The original tab click was lost after validation');
      auditAssert(draft.sameSuitBonus===3,'Numeric value was lost while leaving its tab');
    });
    await auditCase('Clicking the selected tab again preserves its current reading position',()=>{
      auditReset();selectRulesTab('score');
      const area=auditScrollableArea(),top=area.scrollTop,tab=auditNode('#rules-tab-score');
      tab.click();
      auditAssert(auditNode('.variations-content')===area,'Same-tab click recreated the menu');
      auditNear(area.scrollTop,top,'Same-tab click forced a scroll reset');
      auditAssert(tab===auditNode('#rules-tab-score'),'Same-tab click replaced its button');
    });
    await auditCase('Long and short tab changes keep their panels and all draft edits',()=>{
      auditReset();updateDraftSetting('winningScore',31);updateDraftSetting('handSize',6);
      const area=auditNode('.variations-content'),snapshot=JSON.stringify(draft);
      const panels=new Map(RULE_TABS.map(([key])=>[key,auditNode('#rules-area-'+key)]));
      for(const [key] of RULE_TABS){
        selectRulesTab(key);
        auditAssert(auditNode('.variations-content')===area,'Scroll container replaced on '+key);
        for(const [other,panel] of panels){
          auditAssert(auditNode('#rules-area-'+other)===panel,'Panel replaced on '+key+': '+other);
          auditAssert(panel.hidden===(other!==key),'Incorrect panel visibility on '+key+': '+other);
        }
        auditAssert(JSON.stringify(draft)===snapshot,'Draft changed when switching to '+key);
        auditAssert(area.scrollTop>=0&&area.scrollTop<=Math.max(0,area.scrollHeight-area.clientHeight)+1,'Scroll escaped the content bounds on '+key);
      }
    });
    await auditCase('Conflict markers update without recreating their tabs or rule controls',()=>{
      auditReset();selectRulesTab('capture');
      const captureTab=auditNode('#rules-tab-capture'),buildTab=auditNode('#rules-tab-build');
      const control=auditNode('[data-setting="captureRule"]');
      auditChange(control,'total');
      auditAssert(captureTab===auditNode('#rules-tab-capture')&&buildTab===auditNode('#rules-tab-build'),'Conflict update replaced tab buttons');
      auditAssert(captureTab.classList.contains('has-rule-conflict')&&buildTab.classList.contains('has-rule-conflict'),'Cross-tab warnings were not applied');
      auditAssert(auditNode('[data-action="apply-settings"]').disabled,'Conflicting configuration was startable');
      auditChange(control,'match');
      auditAssert(control===auditNode('[data-setting="captureRule"]'),'Conflict repair replaced the edited control');
      auditAssert(!captureTab.classList.contains('has-rule-conflict')&&!buildTab.classList.contains('has-rule-conflict'),'Repaired conflicts remained highlighted');
      auditAssert(!auditNode('[data-action="apply-settings"]').disabled,'Repaired configuration stayed blocked');
    });
    await auditCase('In-game Settings options keep the menu and focused action mounted',()=>{
      auditReset(true);modal='menu';render('overlay');
      const dialog=auditNode('.overlay .dialog'),area=auditNode('.menu-list'),button=auditNode('[data-action="toggle-undo"]');
      area.scrollTop=Math.min(40,Math.max(0,area.scrollHeight-area.clientHeight));const top=area.scrollTop;
      button.focus({preventScroll:true});button.click();
      auditAssert(auditNode('.overlay .dialog')===dialog,'Settings dialog was replaced');
      auditAssert(auditNode('.menu-list')===area,'Settings body was replaced');
      auditAssert(auditNode('[data-action="toggle-undo"]')===button,'Settings action was replaced');
      auditAssert(document.activeElement===button,'Settings action lost focus');
      auditAssert(prefs.undo===false,'Undo option did not update');
      auditNear(area.scrollTop,top,'In-game option reset menu scroll');
    });
    await auditCase('Troubleshooting remains selected while CPU restrictions are changed in game',()=>{
      auditReset(true);modal='menu';render('overlay');
      const area=auditNode('.menu-list'),tab=auditNode('#menu-tab-troubleshooting');tab.click();
      const control=auditNode('#menu-area-troubleshooting [data-action="toggle-cpu-playtest"][data-key="noCapture"]');
      control.focus({preventScroll:true});control.click();
      auditAssert(menuSection==='troubleshooting'&&tab.getAttribute('aria-selected')==='true','CPU toggle reset the selected menu tab');
      auditAssert(auditNode('.menu-list')===area&&auditNode('#menu-tab-troubleshooting')===tab,'CPU toggle replaced the menu or its tab');
      auditAssert(auditNode('[data-action="toggle-cpu-playtest"][data-key="noCapture"]')===control&&document.activeElement===control,'CPU restriction action lost its identity or focus');
      auditAssert(prefs.cpuPlaytest.noCapture===true&&control.getAttribute('aria-pressed')==='true','CPU restriction state did not synchronize');
      auditNode('#menu-tab-general').click();tab.click();
      auditAssert(control.getAttribute('aria-pressed')==='true'&&!auditNode('#menu-area-troubleshooting').hidden,'CPU restriction was lost after changing menu tabs');
    });
    await auditCase('A full game-board redraw preserves the open setup, focused input and draft',()=>{
      auditReset(true);openSettings('game');selectRulesTab('score');
      const area=auditScrollableArea(),top=area.scrollTop,dialog=auditNode('.overlay .dialog');
      const control=auditNode('[data-setting="sameSuitBonus"]');control.focus({preventScroll:true});
      control.value='4';auditChange(control,4);const snapshot=JSON.stringify(draft);
      render();
      auditAssert(auditNode('.overlay .dialog')===dialog,'Background redraw replaced Game Setup');
      auditAssert(auditNode('.variations-content')===area,'Background redraw replaced setup body');
      auditAssert(auditNode('[data-setting="sameSuitBonus"]')===control&&document.activeElement===control,'Background redraw reset the focused input');
      auditAssert(activeRulesTab()==='score'&&JSON.stringify(draft)===snapshot,'Background redraw changed setup state');
      auditNear(area.scrollTop,top,'Background redraw reset setup scroll');
    });
    await auditFrames();
    if(menuStateAudit.errors.length)menuStateAudit.tests.push({name:'No uncaught application errors',passed:false,error:menuStateAudit.errors.join('\n')});
    else menuStateAudit.tests.push({name:'No uncaught application errors',passed:true});
    menuStateAudit.running=false;auditReport();
  }
  addEventListener('error',event=>menuStateAudit.errors.push(String(event.error||event.message)));
  addEventListener('unhandledrejection',event=>menuStateAudit.errors.push(String(event.reason)));
  addEventListener('message',event=>{
    if(event.source===parent&&event.data?.kind==='menu-state-command'&&event.data.command==='run')runMenuStateChecks();
  });
  auditFrames().then(runMenuStateChecks);
