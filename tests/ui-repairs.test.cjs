const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const css = fs.readFileSync(path.join(__dirname,'../src/compact.css'),'utf8');

function drawSnapshot(game,beforeHuman,beforeCpu,beforeTable) {
  const start=app.indexOf('  function collectDeal(');
  const end=app.indexOf('  function rememberStockOrigin(',start);
  assert.ok(start>=0&&end>start);
  const ctx={game,beforeHuman,beforeCpu,beforeTable};
  vm.runInNewContext('let pendingDeal=null;\n'+app.slice(start,end)+
    '\ncollectDeal(beforeHuman,beforeCpu,beforeTable);globalThis.result=pendingDeal;',ctx);
  return JSON.parse(JSON.stringify(ctx.result));
}

test('Draw mode does not hide/redeal existing table cards',()=>{
  const game={players:[{hand:[{id:'H1'},{id:'H5'}]},{hand:[{id:'S8'}]}],
    table:[{type:'loose',card:{id:'D3'}},{type:'loose',card:{id:'C4'}},{type:'loose',card:{id:'H6'}}]};
  const current=game.table.map(e=>e.card.id);
  const deal=drawSnapshot(game,['H1'],['S8'],current);
  assert.deepEqual(deal.tableIds,[]);
  assert.deepEqual(deal.humanIds,['H5']);
  assert.deepEqual(deal.cpuIndices,[]);
});

test('Human and computer replacement draws preserve current table IDs',()=>{
  const pattern=/collectDeal\(preHuman,preCpu,(?:move|action)\.kind==='bid'\?\[\]:game\.table\.filter\(e=>e\.type==='loose'\)\.map\(e=>e\.card\.id\),preSeats\)/g;
  assert.equal((app.match(pattern)||[]).length,2);
});

test('Rules toggles keep mounted dialog and scroll position',()=>{
  const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)+from.length));
  const area={scrollTop:133,scrollHeight:1000,clientHeight:300,querySelector:()=>null};
  const deck={scrollTop:41};let updates=0;
  const panel={querySelector:selector=>selector==='.deck-checklist-scroll'?deck:null,
    set innerHTML(_){assert.fail('Editing settings must not replace the mounted dialog contents');}};
  const host={querySelector:selector=>selector==='.variations-content'?area:selector==='.overlay .dialog[aria-label="settings"]'?panel:null,
    set innerHTML(_){assert.fail('Editing settings must not replace the application');}};
  const reconcile=(node,markup)=>{
    assert.equal(node,panel);assert.equal(markup,'updated rules');updates++;
    // Restoration also has to survive a layout-induced scroll clamp while
    // dependent controls are reconciled.
    area.scrollTop=0;deck.scrollTop=0;
  };
  const code=section('  function rememberVariationsScroll()','  function syncSelection(')+section("  function render(mode = 'full')",'  const SETTING_INFO');
  const render=new Function('app','syncDialogContent','renderSettings',
    "let modal='settings',screen='home',variationsScrollTop=0,deckChecklistScroll=0;"+code+'return render;')(host,reconcile,()=>'updated rules');
  render('overlay');assert.equal(updates,1);assert.equal(area.scrollTop,133);assert.equal(deck.scrollTop,41);
  area.scrollTop=211;deck.scrollTop=73;render('overlay');
  assert.equal(updates,2);assert.equal(area.scrollTop,211);assert.equal(deck.scrollTop,73);
});

test('Four card slots fit a row and the build label covers the front card',()=>{
  assert.match(css,/flex:0 0 calc\(\(100% - 3\*var\(--loose-gap\) - 8px\)\/4\)/);
  assert.match(css,/\.build-layer:last-child \.build-value/);
  assert.match(css,/height:36%;\s*min-height:36%/);
});
