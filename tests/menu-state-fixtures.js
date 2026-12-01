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
  const auditDeckIds=[...Array.from({length:13},(_,rank)=>['S','H','C','D'].map(suit=>suit+(rank+1))).flat(),...Array.from({length:6},(_,index)=>'X'+(index+1))];
  const auditDeckCell=id=>auditNode('[data-action="deck-count"][data-id="'+id+'"]');
  function auditExpectedDeck(preset){
    const copies=['104','108'].includes(preset)?2:1;
    return Object.fromEntries(auditDeckIds.map(id=>{
      const joker=id[0]==='X',rank=Number(id.slice(1));
      const included=joker?(preset==='54'||preset==='108'?rank<=2:preset==='55'?rank<=3:false):
        preset==='40-numbers'?rank<=10:preset==='40-courts'?rank<=7||rank>=11:true;
      return [id,included?copies:0];
    }));
  }
  function auditDeckCounts(expected,context){
    const cells=[...app.querySelectorAll('[data-action="deck-count"]')];
    auditAssert(cells.length===58,context+': expected 58 card controls, got '+cells.length);
    for(const id of auditDeckIds){
      const cell=auditDeckCell(id),count=expected[id];
      auditAssert(Number(cell.dataset.count)===count,context+': wrong displayed count for '+id);
      auditAssert(deckEditorCounts[id]===count,context+': wrong temporary count for '+id);
      auditAssert(cell.classList.contains('is-excluded')===(count===0),context+': zero-count grey state is wrong for '+id);
      auditAssert(cell.getAttribute('aria-pressed')===String(count>0),context+': accessible included state is wrong for '+id);
    }
    const total=Object.values(expected).reduce((sum,count)=>sum+count,0);
    auditAssert(auditNode('.deck-customizer-footer [role="status"] b').textContent===total+' cards',context+': displayed total is wrong');
  }
  function auditReset(inGame=false){
    cancelMotion();cancelComputerSearch();
    if(pendingBot!==null){clearTimeout(pendingBot);pendingBot=null;}
    game=E.newMatch(E.rulesFor('classic'),()=>.61);game.turn=0;
    prefs={...prefs,sound:false,animations:false,undo:true,cpuPlaytest:{}};
    checkpoint=null;lastMotion='';toast='';modal='';draft=null;menuSection='general';deckEditorCounts=null;
    busy=dealing=turnInMotion=false;presetFilters=[];presetFilterOpen=false;presetSearch='';openingEditorId=null;resetSelection();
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
    await auditCase('Preset search retains its input, focus and caret; keyboard selection clears the query',()=>{
      auditReset();const input=auditNode('#preset-search');input.focus({preventScroll:true});
      input.value='pisti';input.setSelectionRange(2,4);input.dispatchEvent(new Event('input',{bubbles:true}));
      auditAssert(auditNode('#preset-search')===input&&document.activeElement===input,'Searching replaced the input or lost focus');
      auditAssert(input.selectionStart===2&&input.selectionEnd===4,'Searching moved the text caret');
      const entries=visiblePresetEntries();auditAssert(entries.length>0&&entries.every(entry=>entry.name.includes('Pişti')),'Accent-insensitive search missed Pişti');
      input.value='seep';input.setSelectionRange(4,4);input.dispatchEvent(new Event('input',{bubbles:true}));
      const results=visiblePresetEntries();auditAssert(results.length>1,'Expected several distinct Seep choices');
      input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
      const selected=results[1];input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      auditAssert(draftPreset===selected.id,'Keyboard selection chose the wrong result');
      auditAssert(draft.playerCount===Math.min(...selected.players),'Selection did not choose the minimum eligible count');
      auditAssert(input.value===''&&input.getAttribute('aria-expanded')==='false','Committed search query remained open or uncleared');
      auditAssert(document.activeElement===input,'Keyboard selection lost the search input focus');
    });
    await auditCase('Player-count filters use OR, preserve controls and leave the configured game unchanged',()=>{
      auditReset();selectVariation('custom');updateDraftSetting('playerCount',5);
      const snapshot=JSON.stringify(draft),match=JSON.stringify(game);
      auditNode('[data-action="toggle-preset-filter"]').click();
      const two=auditNode('[data-setting="presetCountFilter"][value="2"]');two.focus({preventScroll:true});auditChange(two,true);
      auditAssert(auditNode('[data-setting="presetCountFilter"][value="2"]')===two&&document.activeElement===two,'Filtering replaced or defocused its checkbox');
      auditChange(auditNode('[data-setting="presetCountFilter"][value="4"]'),true);
      const expected=presetPickerEntries().filter(entry=>entry.players.some(count=>count===2||count===4));
      const actual=[...app.querySelectorAll('#preset-results [data-action="choose-preset"]')].map(node=>node.dataset.value);
      auditAssert(actual.join(',')===expected.map(entry=>entry.id).join(','),'Filters did not produce the alphabetical union');
      auditAssert(JSON.stringify(draft)===snapshot&&JSON.stringify(game)===match,'Filtering changed the player count or rules');
      auditNode('[data-action="preset-clear-filters"]').click();
      auditAssert(visiblePresetEntries().length===presetPickerEntries().length,'Clearing filters did not restore all choices');
      auditAssert(draft.playerCount===5,'Clearing filters changed the configured player count');
    });
    await auditCase('Opening edits preserve focused controls; steps reorder and retain one terminal Begin',()=>{
      auditReset();selectRulesTab('deal');
      const first=openingSteps()[0],input=auditNode('[data-setting="openingField"][data-step="'+first.id+'"][data-field="hand"]');
      const area=auditScrollableArea(),top=area.scrollTop;input.focus({preventScroll:true});input.value='6';input.dispatchEvent(new Event('input',{bubbles:true}));
      auditAssert(auditNode('#'+input.id)===input&&document.activeElement===input,'Editing an opening quantity replaced or defocused its input');
      auditAssert(draft.openingSequence[0].hand===6,'Opening quantity was not committed');auditNear(area.scrollTop,top,'Opening edit reset scroll');
      auditNode('#opening-add > summary').click();auditNode('[data-action="opening-add"][data-value="deal"]').click();
      const added=openingSteps().at(-2);auditAssert(added.kind==='deal','Add step did not insert a deal');
      auditChange(auditNode('[data-step="'+added.id+'"][data-field="hand"]'),2);
      auditNode('#opening-actions-'+added.id+' > summary').click();
      auditNode('[data-action="opening-move"][data-id="'+added.id+'"][data-direction="-1"]').click();
      auditAssert(openingSteps()[0].id===added.id&&openingSteps()[0].hand===2,'Reordering lost the edited step or its values');
      auditAssert(app.querySelectorAll('.sequence-begin').length===1&&openingSteps().at(-1).kind==='begin','Terminal Begin duplicated or moved');
      auditNode('#opening-actions-'+added.id+' > summary').click();auditNode('[data-action="opening-delete"][data-id="'+added.id+'"]').click();
      auditAssert(openingSteps().length===2&&openingSteps()[0].hand===6,'Deleting one step changed the original deal');
    });
    await auditCase('Opening sequence and replenishment survive saving and reopening through the menu',()=>{
      auditReset();selectRulesTab('deal');const first=openingSteps()[0];
      auditChange(auditNode('[data-step="'+first.id+'"][data-field="hand"]'),6);
      auditNode('#hand-replenishment > summary').click();auditChange(auditNode('#replenishment-count'),2);
      auditNode('[data-action="save-variant-as"]').click();const input=auditNode('#variant-name');
      input.value='Opening audit '+menuStateAudit.revision;input.dispatchEvent(new Event('input',{bubbles:true}));auditNode('[data-action="confirm-variant-save"]').click();
      const id=draftPreset,snapshot=JSON.stringify(draft);auditAssert(id.startsWith('saved-'),'Menu save did not create a variant');
      auditAssert(JSON.parse(localStorage.getItem(VARIANT_STORE)).some(entry=>entry.id===id),'Variant was not persisted to the isolated test store');
      selectVariation('scopa');auditNode('[data-action="toggle-preset-picker"]').click();
      auditNode('[data-action="choose-preset"][data-value="'+id+'"]').click();
      auditAssert(draftPreset===id&&JSON.stringify(draft)===snapshot,'Selecting the saved option lost its sequence or replenishment');
      auditAssert(draft.openingSequence[0].hand===6&&draft.replenishment.count===2,'Opening and later-hand quantities became coupled');
      removeNamedVariant(id);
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
    await auditCase('Deck and Dealing are separate categories and the rule tabs scroll out of view',()=>{
      auditReset();
      auditAssert(auditNode('#rules-tab-deck').textContent.trim()==='Deck','Deck category is missing or mislabeled');
      auditAssert(auditNode('#rules-tab-deal').textContent.trim()==='Dealing','Dealing category is missing or mislabeled');
      const deck=auditNode('#rules-area-deck'),deal=auditNode('#rules-area-deal');
      auditAssert(deck.querySelector('[data-setting="deckPreset"]')&&deck.querySelector('[data-action="customize-deck"]'),'Deck options are not in the Deck category');
      auditAssert(!deck.querySelector('[data-setting="handSize"]')&&!deal.querySelector('[data-setting="deckPreset"]'),'Deck composition and dealing controls are mixed together');
      auditAssert(deal.querySelector('[data-rule-key="openingSequence"]')&&deal.querySelector('[data-rule-key="replenishment"]'),'Opening and replenishment sections are missing');
      auditAssert(deal.querySelector('[data-field="hand"]')&&deal.querySelector('[data-field="table"]'),'Starting deal quantities are missing');
      auditAssert(!app.querySelector('#rules-tab-bidding')&&RULE_TABS.length===10,'Obsolete Bidding category remains');
      auditAssert(auditNode('#rules-area-players').querySelector('[data-action="setup-difficulty"]'),'Difficulty is not in Player Setup');
      selectRulesTab('score');
      const area=auditNode('.variations-content'),tabs=auditNode('.rules-tabs');area.scrollTop=0;
      const top=tabs.getBoundingClientRect().top,areaTop=area.getBoundingClientRect().top;
      const position=getComputedStyle(tabs).position;
      auditAssert(!['sticky','fixed'].includes(position),'Rule tabs are still '+position);
      area.scrollTop=Math.min(area.scrollHeight-area.clientHeight,Math.max(120,top-areaTop+80));
      auditAssert(area.scrollTop>20,'Scoring content did not provide a scrollable test');
      auditNear(top-tabs.getBoundingClientRect().top,area.scrollTop,'Tabs did not move with the menu content');
      auditAssert(tabs.getBoundingClientRect().top<areaTop-20,'Tabs remained pinned instead of scrolling out of view');
    });
    await auditCase('Customize deck lays out all 58 cards in four suit columns and six joker slots',()=>{
      auditReset();selectRulesTab('deck');auditNode('[data-action="customize-deck"]').click();
      const grid=auditNode('.deck-count-grid'),cells=[...grid.querySelectorAll('[data-action="deck-count"]')];
      auditAssert(cells.length===58,'Expected exactly 58 distinct card controls');
      auditAssert(new Set(cells.map(cell=>cell.dataset.id)).size===58,'Deck customization duplicates a card identity');
      auditAssert(cells.map(cell=>cell.dataset.id).join(',')===auditDeckIds.join(','),'Cards are not ordered A–K in Spades, Hearts, Clubs, Diamonds columns followed by the six jokers');
      const headings=[...grid.querySelectorAll(':scope > .card-grid-suit')].map(node=>node.textContent);
      auditAssert(headings.join('')==='♠♥♣♦','Suit headings are not S/H/C/D');
      auditAssert(getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length===4,'Deck grid does not have four actual columns');
      const aces=['S1','H1','C1','D1'].map(id=>auditDeckCell(id).getBoundingClientRect());
      const kings=['S13','H13','C13','D13'].map(id=>auditDeckCell(id).getBoundingClientRect());
      for(let col=0;col<4;col++){
        auditNear(aces[col].top,aces[0].top,'Aces should share one row');
        auditNear(kings[col].left,aces[col].left,'A–K suit column shifted');
        auditAssert(kings[col].top>aces[col].bottom,'King is not below its ace');
      }
      const gap=parseFloat(getComputedStyle(grid).columnGap),black=auditDeckCell('X1').getBoundingClientRect(),red=auditDeckCell('X2').getBoundingClientRect();
      auditNear(black.width,aces[0].width+aces[1].width+gap,'Black joker does not span two columns');
      auditNear(red.width,aces[2].width+aces[3].width+gap,'Red joker does not span two columns');
      auditNear(black.left,aces[0].left,'Black joker is not aligned to the first two columns');
      auditNear(red.left,aces[2].left,'Red joker is not aligned to the last two columns');
      auditNear(black.top,red.top,'Black and red jokers should share a row');
      for(let col=0;col<4;col++){
        const suited=auditDeckCell('X'+(col+3)).getBoundingClientRect();
        auditNear(suited.left,aces[col].left,'Suited joker is in the wrong column');
        auditNear(suited.width,aces[col].width,'Suited joker should occupy one column');
        auditAssert(suited.top>=black.bottom,'Suited jokers should follow the spanning jokers');
      }
      const content=auditNode('.deck-customizer-content');
      auditAssert(content.scrollWidth<=content.clientWidth+1,'Deck editor has horizontal overflow');
      auditDeckCounts(auditExpectedDeck('52'),'Initial standard deck');
    });
    await auditCase('Every deck preset seeds the customization window with its exact composition',()=>{
      auditReset();selectRulesTab('deck');
      const expectedPresets=['40-numbers','40-courts','52','54','55','104','108'];
      const picker=auditNode('[data-setting="deckPreset"]');
      auditAssert([...picker.options].map(option=>option.value).join(',')===[...expectedPresets,'custom'].join(','),'Deck presets combo is missing a requested choice');
      for(const preset of expectedPresets){
        auditChange(auditNode('[data-setting="deckPreset"]'),preset);
        const snapshot=JSON.stringify(draft),expected=auditExpectedDeck(preset);
        auditNode('[data-action="customize-deck"]').click();
        auditDeckCounts(expected,'Preset '+preset);
        auditAssert(JSON.stringify(draft)===snapshot,'Opening preset '+preset+' changed the actual rules');
        auditNode('.deck-customizer-footer [data-action="deck-editor-cancel"]').click();
        auditAssert(JSON.stringify(draft)===snapshot,'Cancelling preset '+preset+' changed the actual rules');
        auditAssert(auditNode('[data-setting="deckPreset"]').value===preset,'Preset selection changed after inspecting '+preset);
      }
      const snapshot=JSON.stringify(draft);auditChange(auditNode('[data-setting="deckPreset"]'),'custom');
      auditAssert(!!deckEditorCounts,'Custom composition choice did not open its editor');
      auditDeckCounts(auditExpectedDeck('108'),'Custom choice inherits current preset');
      auditAssert(JSON.stringify(draft)===snapshot,'Opening Custom composition changed the selected deck');
    });
    await auditCase('Individual cards cycle 0 → 1 → 2 → 0 without losing node, focus, scroll or draft isolation',()=>{
      auditReset();selectRulesTab('deck');const snapshot=JSON.stringify(draft);
      auditNode('[data-action="customize-deck"]').click();
      const area=auditNode('.deck-customizer-content'),grid=auditNode('.deck-count-grid'),cell=auditDeckCell('X5');
      area.scrollTop=area.scrollHeight-area.clientHeight;const top=area.scrollTop;
      cell.focus({preventScroll:true});const excludedColor=getComputedStyle(cell).color;
      const expected=auditExpectedDeck('52');
      for(const count of [1,2,0]){
        cell.click();expected.X5=count;
        auditAssert(auditNode('.deck-customizer-content')===area&&auditNode('.deck-count-grid')===grid,'Card edit replaced the editor or grid');
        auditAssert(auditDeckCell('X5')===cell&&document.activeElement===cell,'Card edit lost its control or focus');
        auditNear(area.scrollTop,top,'Card edit reset editor scroll');
        auditDeckCounts(expected,'Card cycle to '+count);
        auditAssert(JSON.stringify(draft)===snapshot,'Temporary card edit changed the actual rules');
        if(count===1)auditAssert(getComputedStyle(cell).color!==excludedColor,'Included card still has the grey zero-count appearance');
      }
      auditAssert(getComputedStyle(cell).color===excludedColor,'Returning to zero did not restore the grey appearance');
    });
    await auditCase('Bulk control cycles mixed → 0 → 1 → 2 → 0 while preserving editor controls',()=>{
      auditReset();selectRulesTab('deck');const snapshot=JSON.stringify(draft);
      auditNode('[data-action="customize-deck"]').click();
      const area=auditNode('.deck-customizer-content'),bulk=auditNode('[data-action="deck-count-all"]'),first=auditDeckCell('S1');
      bulk.focus({preventScroll:true});
      for(const count of [0,1,2,0]){
        bulk.click();
        auditAssert(auditNode('.deck-customizer-content')===area&&auditNode('[data-action="deck-count-all"]')===bulk&&auditDeckCell('S1')===first,'Bulk update recreated existing controls');
        auditAssert(document.activeElement===bulk,'Bulk update lost focus');
        auditDeckCounts(Object.fromEntries(auditDeckIds.map(id=>[id,count])),'Bulk count '+count);
        auditAssert(JSON.stringify(draft)===snapshot,'Temporary bulk edit changed the actual rules');
      }
    });
    await auditCase('Cancel discards edits; Apply and reopening retain counts, parent tab, scroll and other rules',()=>{
      auditReset();updateDraftSetting('winningScore',31);updateDraftSetting('handSize',6);selectRulesTab('deck');
      const original=JSON.stringify(draft),originalGame=JSON.stringify(game),originalPrefs=JSON.stringify(prefs);
      let area=auditScrollableArea();const top=area.scrollTop;
      auditNode('[data-action="customize-deck"]').click();auditDeckCell('S1').click();auditDeckCell('X1').click();
      auditNode('.deck-customizer-footer [data-action="deck-editor-cancel"]').click();
      auditAssert(JSON.stringify(draft)===original,'Cancel committed temporary counts');
      auditAssert(activeRulesTab()==='deck','Cancel reset the selected parent tab');
      auditNear(auditNode('.variations-content').scrollTop,top,'Cancel reset the parent menu scroll');
      auditAssert(document.activeElement===auditNode('[data-action="customize-deck"]'),'Cancel did not return focus to Customize deck');
      auditNode('[data-action="customize-deck"]').click();auditDeckCounts(auditExpectedDeck('52'),'Reopen after cancellation');
      auditDeckCell('S1').click();auditDeckCell('X1').click();
      const applied={...auditExpectedDeck('52'),S1:2,X1:1};
      auditNode('[data-action="deck-editor-apply"]').click();
      auditAssert(activeRulesTab()==='deck','Apply reset the selected parent tab');
      auditNear(auditNode('.variations-content').scrollTop,top,'Apply reset the parent menu scroll');
      for(const id of auditDeckIds)auditAssert(E.deckComposition(draft)[id]===applied[id],'Apply lost '+id+' count');
      auditAssert(auditNode('[data-setting="deckPreset"]').value==='custom','Non-preset composition was not labeled Custom');
      const before=JSON.parse(original),deckFields=new Set(['deckCounts','deckMode','deckCards','deckSize','jokerCount']);
      for(const key of Object.keys(before))if(!deckFields.has(key))auditAssert(JSON.stringify(draft[key])===JSON.stringify(before[key]),'Deck edit changed unrelated rule '+key);
      auditAssert(JSON.stringify(game)===originalGame&&JSON.stringify(prefs)===originalPrefs,'Deck editing changed the active match or preferences');
      auditNode('[data-action="customize-deck"]').click();auditDeckCounts(applied,'Reopen after Apply');
      auditNode('.deck-customizer-footer [data-action="deck-editor-cancel"]').click();
      for(const id of auditDeckIds)auditAssert(E.deckComposition(draft)[id]===applied[id],'Reopen/Cancel lost an applied count');
    });
    await auditCase('An empty deck can be applied for review, is blocked from play, and can be repaired',()=>{
      auditReset();selectRulesTab('deck');auditNode('[data-action="customize-deck"]').click();
      auditNode('[data-action="deck-count-all"]').click();auditNode('[data-action="deck-editor-apply"]').click();
      auditAssert(E.makeDeck(draft).length===0,'Empty deck was not preserved for editing');
      auditAssert(auditNode('[data-action="apply-settings"]').disabled,'An empty deck could start a game');
      auditAssert(auditNode('#rules-tab-deck').classList.contains('has-rule-conflict'),'Empty-deck warning did not identify the Deck tab');
      auditNode('[data-action="customize-deck"]').click();
      auditDeckCounts(Object.fromEntries(auditDeckIds.map(id=>[id,0])),'Reopen empty deck');
      auditNode('[data-action="deck-count-all"]').click();auditNode('[data-action="deck-editor-apply"]').click();
      auditAssert(E.makeDeck(draft).length===58,'Repair did not commit the new card counts');
      auditAssert(!auditNode('[data-action="apply-settings"]').disabled,'Repaired deck is still blocked');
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
