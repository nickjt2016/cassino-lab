// This runner loads the editable sources into an opaque-origin frame, keeping
// the production match, preferences, custom variants and service worker apart.
(async()=>{
  const frame=document.getElementById('game'),output=document.getElementById('output');
  const status=document.getElementById('status'),run=document.getElementById('run');
  let ready=false;
  const bootstrapTimeout=setTimeout(()=>{
    if(ready)return;
    status.textContent='Game source did not finish loading';status.dataset.result='fail';
    output.textContent='No regression report was received. Check the source load and browser error log; zero checks is not a passing result.';
  },15000);
  const runChecks=()=>{
    if(!ready)return;
    run.disabled=true;status.textContent='Running menu checks…';status.removeAttribute('data-result');
    frame.contentWindow.postMessage({kind:'menu-state-command',command:'run'},'*');
  };
  addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.data?.kind!=='menu-state-result')return;
    clearTimeout(bootstrapTimeout);ready=true;run.disabled=event.data.result.running;
    const result=event.data.result;
    status.textContent=result.running?'Running menu checks…':result.failed?'Failed: '+result.failed+' of '+result.tests.length+' checks':result.passed+' checks passed at '+result.viewport.join(' × ');
    if(!result.running)status.dataset.result=result.failed?'fail':'pass';
    output.textContent=JSON.stringify(result,null,2);
  });
  run.addEventListener('click',runChecks);
  document.getElementById('size').addEventListener('change',event=>{
    const [width,height]=event.target.value.split('x');
    frame.style.width=width+'px';frame.style.height=height+'px';
    requestAnimationFrame(()=>requestAnimationFrame(runChecks));
  });
  try{
    const paths=['../src/styles.css','../src/compact.css','../src/engine.js','../src/preset-options.js','../src/app.js','menu-state-fixtures.js'];
    const [styles,compact,engine,presets,app,fixtures]=await Promise.all(paths.map(async path=>{
      const response=await fetch(path,{cache:'no-store'});
      if(!response.ok)throw Error('Could not load '+path);return response.text();
    }));
    const marker='  render(); // The main menu',index=app.indexOf(marker);
    if(index<0)throw Error('Game bootstrap marker changed; update this runner.');
    const closeScript='</scr'+'ipt>';
    const fixtureStyles='.overlay,.dialog{animation:none!important}';
    // The opaque frame cannot use browser storage. This private in-memory store
    // exercises the saved-variant path without touching real device data.
    const appSource=app.slice(0,index).replace("'use strict';","'use strict';const auditStorage=new Map();const localStorage={getItem:key=>auditStorage.get(key)||null,setItem:(key,value)=>auditStorage.set(key,String(value)),removeItem:key=>auditStorage.delete(key)};");
    frame.srcdoc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'\n'+compact+'\n'+fixtureStyles+'</style></head><body><div id="app"></div><script>'+engine+closeScript+'<script>'+presets+closeScript+'<script>'+appSource+fixtures+'\n})();'+closeScript+'</body></html>';
  }catch(error){
    clearTimeout(bootstrapTimeout);
    status.textContent='Could not load menu checks';status.dataset.result='fail';output.textContent=String(error.stack||error);
  }
})();
