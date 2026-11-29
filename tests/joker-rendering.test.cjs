const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../src/engine.js');
const source=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const start=source.indexOf('  function isRed('),end=source.indexOf('  function renderBack(',start);
assert.ok(start>=0&&end>start,'Shared card renderer is available');
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function renderer(rules=E.rulesFor('classic',{jokerValue:15})){
  return new Function('E','game','escapeHtml',source.slice(start,end)+'return {isRed,prettySuit,prettyRank,renderCard,jokerEmblem};')(E,{rules},escapeHtml);
}
const joker=(id,extra={})=>({id,suit:'X',rank:14,...extra});
const corner=html=>html.match(/<span class="card-corner">([\s\S]*?)<\/span>/)?.[1];

test('The six joker identities use a star corner with the correct optional suit and ink',()=>{
  const h=renderer();
  for(const [id,jokerSuit,jokerColor,symbol] of [
    ['X1',null,'black',''],['X2',null,'red',''],['X3','S','black','♠'],
    ['X4','H','red','♥'],['X5','C','black','♣'],['X6','D','red','♦']
  ]){
    const card=joker(id,{jokerSuit,jokerColor}),html=h.renderCard(card);
    assert.equal(h.prettyRank(card),'★',id+' uses the requested five-point star');
    assert.equal(h.prettySuit(card),symbol,id+' suit identity');
    assert.equal(h.isRed(card),jokerColor==='red',id+' ink identity');
    assert.match(html,new RegExp('class="playing-card '+jokerColor+'\\b'));
    assert.match(html,/\brank-joker\b/,'The stable joker CSS class is retained');
    assert.equal(corner(html),'<b>★</b>'+(symbol?'<small>'+symbol+'</small>':''));
    assert.doesNotMatch(html,/✦/,'The old four-point placeholder is absent');
  }
});

test('Saved joker IDs and copied cards retain their identity without new metadata',()=>{
  const h=renderer();
  for(const [id,symbol,red] of [['X1','',false],['X2','',true],['X3','♠',false],['X4','♥',true],['X5','♣',false],['X6','♦',true]]){
    for(const card of [joker(id),joker(id+'@2'),joker(id+'@3',{baseId:id})]){
      assert.equal(h.prettySuit(card),symbol,card.id+' legacy suit');
      assert.equal(h.isRed(card),red,card.id+' legacy ink');
    }
  }
  assert.equal(h.prettySuit(joker('X6',{jokerSuit:null,jokerColor:'black'})),'','Explicit color-only metadata takes precedence over an ID fallback');
  assert.equal(h.isRed(joker('X6',{jokerSuit:null,jokerColor:'black'})),false);
  assert.equal(h.prettySuit(joker('X1',{jokerSuit:'H',jokerColor:'red'})),'♥');
});

test('Joker art remains decorative while assigned values and preview rules stay available',()=>{
  const h=renderer(E.rulesFor('classic',{jokerValue:9})),card=joker('X2',{jokerColor:'red',jokerSuit:null});
  const preview=E.rulesFor('classic',{jokerValue:23});
  const html=h.renderCard(card,true,true,'hand',preview);
  assert.match(html,/\bmini\b/);assert.match(html,/\bcard-selected\b/);
  assert.match(html,/<svg\b[^>]*class="joker-emblem"[^>]*aria-hidden="true"[^>]*focusable="false"/);
  assert.match(html,/<span class="card-assigned-values">23<\/span>/);
  assert.ok(html.includes('aria-label="'+escapeHtml(E.cardName(card)+'; capture value 23')+'"'));
  assert.match(h.renderCard(card),/<span class="card-assigned-values">9<\/span>/,'Preview rules do not mutate the live game');
  assert.match(h.jokerEmblem(),/fill="currentColor"/,'The deck editor can reuse the emblem in either ink color');
});

test('Ordinary card corners and contextual capture values keep their existing behavior',()=>{
  const h=renderer(),rules=E.rulesFor('classic',{contextualValues:'aces'}),ace={id:'H1',suit:'H',rank:1};
  const hand=h.renderCard(ace,false,false,'hand',rules),table=h.renderCard(ace,false,false,'table',rules);
  assert.equal(corner(hand),'<b>A</b><small>♥</small>');
  assert.match(hand,/class="playing-card red\b/);assert.match(hand,/\brank-a\b/);
  assert.doesNotMatch(hand,/joker-emblem|rank-joker/);
  assert.match(hand,/<span class="card-assigned-values">14<\/span>/);
  assert.match(table,/<span class="card-assigned-values">1<\/span>/);
  assert.equal(h.prettyRank({id:'C13',suit:'C',rank:13}),'K');
  assert.equal(h.isRed({id:'C13',suit:'C',rank:13}),false);
});
