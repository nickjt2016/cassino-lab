const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../src/engine.js');
const card=id=>E.allCards().find(c=>c.id===id);

function claimPosition(){
  const state=E.newMatch(E.rulesFor('hungarian'),()=>0.5);
  state.players[0].hand=['S1','S5'].map(card);
  state.players[1].hand=['D4','D5'].map(card);
  state.players[0].captured=['S3','S4'].map(card);
  state.players[1].captured=['H2'].map(card);
  state.players[0].score=10;state.players[1].score=12;
  state.table=[{id:'claim-ace',type:'loose',card:card('H1')}];
  const occupied=new Set([...state.players.flatMap(p=>[...p.hand,...p.captured]),...state.table.map(e=>e.card)].map(c=>c.id));
  state.stock=E.makeDeck(state.rules).filter(c=>!occupied.has(c.id));
  state.turn=0;state.phase='playing';state.opening=null;
  return state;
}

test('Legacy Hungarian claim saves resume with the same secured-point claim behavior',()=>{
  const current=claimPosition();
  const legacy=JSON.parse(JSON.stringify(current));
  legacy.rules.claimRule='hungarian';
  legacy.rules=E.normalizeRules(legacy.rules);
  assert.equal(legacy.rules.claimRule,'cassino');
  assert.equal(legacy.rules.winningScore,11);
  assert.equal(legacy.rules.multiHandCapture,true);
  assert.equal(E.checkInvariants(legacy),null);

  // A provisional lead in cards and spades cannot justify an early claim.
  assert.equal(E.claimStatus(legacy,0).ok,false);
  assert.deepEqual(E.claimStatus(legacy,0),E.claimStatus(current,0));
  assert.equal(E.validateAction(legacy,{kind:'claim',playerIndex:0}).ok,false);

  // An actual legal capture secures points. Either spelling must permit
  // the same claim, including when the next player's turn has started.
  for(const state of [legacy,current]){
    assert.equal(E.applyAction(state,{kind:'capture',cardId:'S1',targetIds:['claim-ace']}).ok,true);
    assert.equal(state.turn,1);
    assert.equal(E.claimStatus(state,0).ok,true);
    assert.equal(E.applyAction(state,{kind:'claim',playerIndex:0}).ok,true);
    assert.equal(state.phase,'gameOver');
    assert.equal(state.result.winner,0);
  }
  assert.deepEqual(legacy.result,current.result);
});

test('Canonicalizing old claim variants preserves the configured incorrect-claim penalty',()=>{
  const input={...E.rulesFor('hungarian'),claimRule:'hungarian',claimFailure:'lose'};
  const state=claimPosition();state.rules=E.normalizeRules(input);
  assert.equal(input.claimRule,'hungarian','normalization must not mutate the stored input');
  assert.equal(state.rules.claimFailure,'lose');
  const before=state.players.map(p=>p.hand.map(c=>c.id));
  assert.equal(E.claimStatus(state,0).ok,false);
  assert.equal(E.applyAction(state,{kind:'claim',playerIndex:0}).ok,true);
  assert.equal(state.result.wrongClaim,true);
  assert.equal(state.result.winner,1);
  assert.deepEqual(state.players.map(p=>p.hand.map(c=>c.id)),before);
});
