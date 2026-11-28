const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../src/engine.js');
const ids=['casitaRobada','bellaDonnaHalliel','pisti','xeri','shllaat','gharat','chineseTen','redFrog','mainMerah','ronda','cuarenta','porrazo','cauRobat','mitaines','hockey','money','laugh'];
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function position(id,{rules={},hands,table=[],piles=[],hidden=[],exhausted=false,turn=0,previousPlay=null,family={}}={}){
 const s=E.newMatch(E.rulesFor(id,rules),seeded(11)),deck=E.makeDeck(s.rules),map=new Map(deck.map(c=>[c.id,c])),card=id=>{assert.ok(map.has(id),'Missing fixture card '+id);return map.get(id)};
 s.players.forEach((p,i)=>{p.hand=(hands?.[i]||[]).map(card);p.captured=(piles[i]||[]).map(card);p.score=0;p.sweeps=0;p.captureBonuses={sameSuit:0,largeCapture:0,previousCard:0};delete p.exposedCardIds;});
 s.table=table.map(id=>({id:'t-'+id,type:'loose',card:card(id)}));s.hiddenTable=hidden.map(id=>({id:'hidden-'+id,type:'loose',card:card(id)}));
 s.turn=turn;s.lastCapture=null;s.previousPlay=previousPlay;s.stockCard=null;s.knownStockBottom=null;s.phase='playing';s.result=null;s.moveNumber=1;s.log=[];
 s.family={stage:'play',bonus:s.players.map(()=>0),hiddenCapturedIds:s.players.map(()=>[]),captureSets:s.players.map(()=>[]),laidDown:s.players.map(()=>false),batch:1,...family};
 const used=[...s.players.flatMap(p=>[...p.hand,...p.captured]),...s.table.map(e=>e.card),...s.hiddenTable.map(e=>e.card)];assert.equal(new Set(used.map(c=>c.id)).size,used.length,'Duplicated fixture card');
 const rest=deck.filter(c=>!used.some(x=>x.id===c.id));s.stock=exhausted?[]:rest;s.unclaimed=exhausted?rest:[];return s;
}
function action(s,kind,cardId,targetCards=[],extra={}){return {kind,...(cardId?{cardId}:{}),targetIds:targetCards.map(id=>s.table.find(e=>e.card.id===id)?.id||'t-'+id),...extra};}
function play(s,a){assert.equal(E.checkInvariants(s),null,'Before '+JSON.stringify(a));assert.equal(E.validateAction(s,a).ok,true,E.validateAction(s,a).reason);const result=E.applyAction(s,a);assert.equal(result.ok,true,result.reason);assert.equal(E.checkInvariants(s),null,'After '+JSON.stringify(a));return result;}
function reject(s,a){const before=JSON.stringify(s);assert.equal(E.validateAction(s,a).ok,false);assert.equal(E.applyAction(s,a).ok,false);assert.equal(JSON.stringify(s),before);}
function exactDeckRandom(rules,topCards){const cards=E.makeDeck(E.normalizeRules(rules)),target=cards.filter(c=>!topCards.includes(c.id)).concat(topCards.slice().reverse().map(id=>cards.find(c=>c.id===id))),current=cards.slice(),values=[];for(let i=cards.length-1;i>0;i--){const j=current.findIndex(c=>c.id===target[i].id);assert.ok(j<=i);values.push((j+.1)/(i+1));[current[i],current[j]]=[current[j],current[i]];}return ()=>values.length?values.shift():.37291;}
function declarations(s){s.family.stage='declarations';s.family.declarationSeats=s.players.map((_,i)=>i);s.family.resumeTurn=0;s.turn=0;s.family.declarationAwards=[];s.family.declarations=s.players.map((p,seat)=>{const groups={};for(const c of p.hand)(groups[c.rank]??=[]).push(c);const group=Object.values(groups).sort((a,b)=>b.length-a.length||b[0].rank-a[0].rank)[0];return {seat,rank:group[0].rank,actualSize:group.length,size:0,played:[],handIds:p.hand.map(c=>c.id),dealtCount:p.hand.length,revealed:false};});}

test('Every capture-family preset has a playable engine, exact-source link and no blocker',()=>{
 for(const id of ids){const row=E.PRESET_CATALOG.find(p=>p.id===id),rules=E.rulesFor(id);assert.equal(row.status,'playable',id);assert.match(row.source,/^https:\/\//);assert.equal(rules.presetBlocker,'');assert.equal(E.validateRules(rules).playable,true,id);}
 assert.equal(E.rulesFor('pisti').teamMode,'pairs');assert.equal(E.rulesFor('laugh').matchDeals,5);assert.match(E.PRESET_CATALOG.find(p=>p.id==='money').note,/Egyptian/);
});
test('Incompatible switches produce field-specific errors while ordinary saved rules stay ordinary',()=>{
 for(const overrides of [{tableMode:'stack'},{builds:false,stockTurn:true},{builds:false,stackBonus:'pisti'},{builds:false,capturePileRule:'topGroup'},{builds:false,capturePattern:'pairTen',customizeCardValues:true}]){const v=E.validateRules(E.rulesFor('classic',overrides));assert.equal(v.playable,false);assert.ok(v.issues.some(i=>i.severity==='error'&&i.keys.length>=2));}
 assert.equal(E.captureFamilyEnabled({builds:false}),false);
 const custom=E.rulesFor('classic',{builds:false,tableMode:'stack',stackJackCapture:true});assert.equal(E.validateRules(custom).playable,true);
});
test('Chinese Ten uses one complementary pair; the revealed stock card is a real second action',()=>{
 const s=position('chineseTen',{hands:[['S6','S3'],['C7']],table:['H4','D4','H2']});
 reject(s,action(s,'capture','S6',['H4','D4']));reject(s,action(s,'trail','S6'));
 const stockCard=s.stock.find(c=>c.id==='S8');s.stock=s.stock.filter(c=>c.id!==stockCard.id);s.stock.push(stockCard);
 play(s,action(s,'capture','S6',['H4']));assert.equal(s.turn,0);assert.equal(s.stockCard.id,'S8');assert.deepEqual(s.players[0].hand.map(c=>c.id),['S3']);
 reject(s,action(s,'trail','S3'));reject(s,action(s,'stockTrail'));
 play(s,action(s,'stockCapture',null,['H2']));assert.equal(s.stockCard,null);assert.equal(s.turn,1);assert.equal(s.players[0].captured.length,4);
});
test('Chinese Ten courts match rank, and three initial fives must all be taken by the fourth',()=>{
 const s=position('chineseTen',{hands:[['S11','S5'],['C7']],table:['H11','H12','H5','D5','C5'],family:{tripleRanks:[5]}});
 reject(s,action(s,'capture','S11',['H12']));reject(s,action(s,'capture','S5',['H5']));
 assert.equal(E.validateAction(s,action(s,'capture','S11',['H11'])).ok,true);play(s,action(s,'capture','S5',['H5','D5','C5']));
 const rules=E.rulesFor('chineseTen'),opening=E.newMatch(rules,exactDeckRandom(rules,['S5','H5','D5','C5']));assert.equal(opening.table.length,0);assert.equal(opening.players[opening.dealer].captured.length,4);assert.equal(E.checkInvariants(opening),null);
});
test('Chinese Ten, Red Frog and Main Merah have distinct reference card totals and break-even scoring',()=>{
 const totals={chineseTen:210,redFrog:218,mainMerah:210};for(const [id,total] of Object.entries(totals)){const r=E.normalizeRules(E.rulesFor(id));assert.equal(E.makeDeck(r).reduce((sum,c)=>sum+E.cardPoints(c,r),0),total);}
 for(const n of [3,4]){const r=E.normalizeRules(E.rulesFor('chineseTen',{playerCount:n,handSize:24/n}));assert.equal(E.makeDeck(r).reduce((sum,c)=>sum+E.cardPoints(c,r),0),n===3?240:280);}
 const s=E.newMatch(E.rulesFor('mainMerah'),seeded(31));assert.equal(s.turn,s.dealer);assert.equal(s.table.length,12);assert.equal(s.players[0].hand.length,10);assert.equal(s.stock.length,20);
});
test('Pişti hides its opening cards and publishes only its exposed non-jack stock bottom',()=>{
 const s=E.newMatch(E.rulesFor('pisti'),seeded(3)),view=E.publicPosition(s);assert.ok(s.hiddenTable.length>0);assert.equal(view.hiddenTable,undefined);assert.equal(view.hiddenTableCount,s.hiddenTable.length);assert.notEqual(s.knownStockBottom.rank,11);
 for(const entry of s.hiddenTable){assert.ok(!view.table.some(e=>e.card.id===entry.card.id));assert.ok(!view.players.some(p=>(p.hand||[]).some(c=>c.id===entry.card.id)));}
 const sampled=E.samplePublicPosition(view,seeded(8));assert.ok(sampled);assert.equal(sampled.stock[0].id,s.knownStockBottom.id);assert.equal(E.checkInvariants(sampled),null);
});
test('Pişti first capture keeps concealed cards private; single and final bonuses differ from Xeri',()=>{
 const s=position('pisti',{rules:{playerCount:2,teamMode:'freeForAll'},hands:[['S7','S4'],['C6']],table:['H7'],hidden:['C2','D10','H1']});s.moveNumber=0;
 play(s,action(s,'capture','S7',['H7']));assert.equal(s.family.bonus[0],0);assert.equal(s.players[0].captured.length,5);const view=E.publicPosition(s);assert.equal(view.players[0].hiddenCapturedCount,3);assert.equal(view.players[0].captured.length,2);assert.equal(E.checkInvariants(E.samplePublicPosition(view,seeded(6))),null);
 for(const [id,expected] of [['pisti',0],['xeri',10]]){const final=position(id,{rules:{playerCount:2,teamMode:'freeForAll'},hands:[['S7'],[]],table:['H7'],exhausted:true});play(final,action(final,'capture','S7',['H7']));assert.equal(final.family.bonus[0],expected);}
 const j=position('pisti',{rules:{playerCount:2,teamMode:'freeForAll'},hands:[['S11'],['S2']],table:['H11']});play(j,action(j,'capture','S11',['H11']));assert.equal(j.family.bonus[0],20);
});
test('Pişti/Xeri totals match 16 and 25 including the majority; a jack on a lone other rank is not a bonus',()=>{
 for(const [id,total] of [['pisti',16],['xeri',25]]){const r=E.normalizeRules(E.rulesFor(id));assert.equal(E.makeDeck(r).reduce((sum,c)=>sum+E.cardPoints(c,r),0)+3,total);}
 const s=position('xeri',{hands:[['S11'],['C2']],table:['H7']});play(s,action(s,'capture','S11',['H7']));assert.equal(s.family.bonus[0],0);
 for(let seed=1;seed<=15;seed++){const state=E.newMatch(E.rulesFor('xeri'),seeded(seed)),top=state.table.at(-1).card,below=state.table.at(-2).card;assert.notEqual(top.rank,11);assert.notEqual(top.rank,below.rank);}
});
test('Casita captures all matching floor cards or steals one whole opposing bundle, played card on top',()=>{
 const s=position('casitaRobada',{hands:[['S4','S5'],['C7']],table:['H4','D4'],piles:[['C1'],['C2','H5']]});
 reject(s,action(s,'capture','S4',['H4']));assert.equal(E.validateAction(s,action(s,'capture','S4',['H4','D4'])).ok,true);
 reject(s,action(s,'steal','S4',[],{pilePlayers:[1]}));play(s,action(s,'steal','S5',[],{pilePlayers:[1]}));assert.deepEqual(s.players[0].captured.map(c=>c.id),['C1','C2','H5','S5']);assert.equal(s.players[1].captured.length,0);
});
test('Bella Donna fixxa/stoppa enhance physical cards and those enhancements follow a stolen bundle',()=>{
 const s=position('bellaDonnaHalliel',{hands:[['S4','S3'],['C4','C7']],table:['H4'],previousPlay:{playerIndex:1,cardId:'H4',rank:4,kind:'trail'}});
 play(s,action(s,'capture','S4',['H4']));assert.equal(E.scoreHand(s)[0].cardPoints,5);play(s,action(s,'steal','C4',[],{pilePlayers:[0]}));assert.equal(E.scoreHand(s)[0].cardPoints,0);assert.equal(E.scoreHand(s)[1].cardPoints,5);
});
test('Ghârat takes only a top rank run, reveals buried opening cards and permits protecting an own pile',()=>{
 const s=position('gharat',{hands:[['S6','S3'],['C7']],table:['H6'],hidden:['D2','C6'],piles:[['D3'],['H4','C4']]});
 reject(s,action(s,'steal','S6',[],{pilePlayers:[1]}));play(s,action(s,'capture','S6',['H6']));assert.deepEqual(s.players[0].captured.map(c=>c.id),['D3','C6','H6','S6']);assert.equal(s.table.at(-1).card.id,'D2');assert.equal(s.hiddenTable.length,0);
 const own=position('gharat',{hands:[['S4'],['C7']],table:['H6'],piles:[['H4'],[]]});play(own,action(own,'steal','S4',[],{pilePlayers:[0]}));assert.deepEqual(own.players[0].captured.map(c=>c.id),['H4','S4']);assert.equal(own.table.at(-1).card.id,'H6');
 const r=E.normalizeRules(E.rulesFor('gharat'));assert.equal(E.makeDeck(r).reduce((sum,c)=>sum+E.cardPoints(c,r),0),380);
});
test('Shlla’at honours joker protection, capturable loose specials, top-set boundaries and repeat-until-last-draw',()=>{
 const s=position('shllaat',{hands:[['S1','X2','S8'],['C4'],['D6']],table:['H8','H1'],piles:[[],['X1','D8'],[]],family:{captureSets:[[],[{rank:8,cardIds:['X1','D8']}],[]]}});
 reject(s,action(s,'steal','S1',[],{pilePlayers:[1]}));reject(s,action(s,'capture','S1',['H1']));
 assert.equal(E.validateAction(s,action(s,'capture','S8',['H1'])).ok,true);
 play(s,action(s,'capture','X2',['H8'],{pilePlayers:[1]}));assert.equal(s.turn,0);assert.equal(s.players[1].captured.length,0);assert.equal(s.family.captureSets[0].at(-1).rank,8);assert.equal(s.players[0].captured.at(-1).rank,8);
 const last=position('shllaat',{hands:[['S8','S2'],['C4'],['D6']],table:['H8']});last.unclaimed=last.stock.splice(0,last.stock.length-1);play(last,action(last,'capture','S8',['H8']));assert.equal(last.turn,0);assert.equal(last.stock.length,0);const next=E.familyActions(last).find(a=>a.cardId===last.players[0].hand.at(-1).id);play(last,next);assert.equal(last.turn,1);
 assert.equal(E.makeDeck(E.normalizeRules(E.rulesFor('shllaat'))).reduce((sum,c)=>sum+E.cardPoints(c,E.rulesFor('shllaat')),0),252);
});
test('Mitaines ordinary top matching cannot invent a called mitten from a lone held card',()=>{
 const s=position('mitaines',{hands:[['S4','S7'],['C6']],table:['H2','H4']});assert.ok(!E.familyActions(s,'S4').some(a=>a.callSize));play(s,{kind:'mitainesPlay',cardId:'S4',targetIds:[]});assert.equal(s.family.bonus[0],0);
});
test('Mitaines call obligations, higher added gloves and double steals reproduce the source examples',()=>{
 const s=position('mitaines',{hands:[['S13','H13','S9','H9'],['D9','C3','C4']],table:[]});
 play(s,{kind:'mitainesPlay',cardId:'S13',callSize:2,addTop:false,targetIds:[]});play(s,{kind:'mitainesPlay',cardId:'D9',targetIds:[]});
 reject(s,{kind:'mitainesPlay',cardId:'S9',targetIds:[]});play(s,{kind:'mitainesPlay',cardId:'S9',callSize:3,addTop:true,targetIds:[]});play(s,{kind:'mitainesPlay',cardId:'C3',targetIds:[]});play(s,{kind:'mitainesPlay',cardId:'H9',targetIds:[]});assert.equal(s.family.bonus[0],110);assert.equal(s.family.call,null);
 const d=position('mitaines',{hands:[['S8','H8'],['D8','C5']],table:[]});play(d,{kind:'mitainesPlay',cardId:'S8',callSize:2,addTop:false,targetIds:[]});play(d,{kind:'mitainesPlay',cardId:'D8',targetIds:[]});assert.equal(d.family.bonus[1],20);
});
test('Hockey source breakaway and goal sequence; jacks never score a goal',()=>{
 const s=position('hockey',{hands:[['S7','S4','S11','S2'],['H7','H4','H11','H2']]});
 for(const id of ['S7','H7','S4','H4'])play(s,action(s,'trail',id));assert.equal(s.family.bonus[1],1);assert.equal(s.family.breakaway,null);
 play(s,action(s,'trail','S11'));assert.equal(s.family.breakaway,0);play(s,action(s,'trail','H11'));assert.equal(s.family.bonus[1],1);assert.equal(s.family.breakaway,1);
});
test('Cau sequence may wrap, steal an intervening pile and preserve exact bottom-to-top order',()=>{
 const s=position('cauRobat',{hands:[['H13','S6'],['C5'],['D5']],table:['S1','S2','S4','S7','S12','S13'],piles:[['D7'],['D6','H3'],[]]});
 play(s,action(s,'capture','H13',['S13','S1','S2','S4'],{pilePlayers:[1]}));assert.deepEqual(s.players[0].captured.map(c=>c.id),['D7','S4','D6','H3','S2','S1','S13','H13']);assert.equal(s.players[1].captured.length,0);
 const protectedPile=position('cauRobat',{hands:[['H2','H3'],['C5'],['D5']],table:['S2','S3','S4'],piles:[[],['D6','D3'],[]]});reject(protectedPile,action(protectedPile,'capture','H2',['S2','S4'],{pilePlayers:[1]}));reject(protectedPile,action(protectedPile,'steal','H3',[],{pilePlayers:[1]}));
});
test('Cau, recau and contracau settle each ordered payment and preserve conserved cards',()=>{
 const s=position('cauRobat',{rules:{playerCount:4,handSize:9},hands:[['S4','S1'],['C4','C1'],['D4','D1'],['H4','H1']],table:['S7'],piles:[['S2','H2','D2','C2','S3','H3'],[],['S6','H6'],['S5','H5','D5']]});
 play(s,action(s,'trail','S4'));play(s,action(s,'capture','H4',['S4']));assert.equal(s.family.stage,'response');play(s,{kind:'familyCounter',cardId:'D4',targetIds:[]});play(s,{kind:'familyCounter',cardId:'C4',targetIds:[]});assert.deepEqual(s.players.map(p=>p.captured.length),[0,10,4,1]);assert.deepEqual(s.family.debts,[]);
});
test('Ronda requires the complete ascending sequence and delays competing declarations until proved',()=>{
 const sequence=position('ronda',{hands:[['H6','H2'],['C3']],table:['S6','S7','S11','S13']});reject(sequence,action(sequence,'capture','H6',['S6']));reject(sequence,action(sequence,'trail','H6'));play(sequence,action(sequence,'capture','H6',['S6','S7','S11']));assert.deepEqual(sequence.table.map(e=>e.card.id),['S13']);
 const s=position('ronda',{hands:[['S7','H7','S3'],['S5','H5','S2']],table:[]});declarations(s);play(s,{kind:'familyDeclare',declare:2,targetIds:[]});play(s,{kind:'familyDeclare',declare:2,targetIds:[]});assert.deepEqual(s.family.bonus,[0,0]);
 play(s,action(s,'trail','S7'));play(s,action(s,'trail','S5'));play(s,action(s,'capture','H7',['S7']));assert.deepEqual(s.family.bonus,[0,0]);play(s,action(s,'trail','S2'));assert.equal(s.family.bonus[0],2,'A pair of sevens is proved higher than any pair obtainable from 5,2 and one unknown card');
});
test('Ronda allows bluff declarations, exposes challenged hands, and a false challenge loses immediately',()=>{
 const bluff=position('ronda',{hands:[['S7','H7','S3'],['S5','H4','S2']]});declarations(bluff);play(bluff,{kind:'familyDeclare',declare:2,targetIds:[]});play(bluff,{kind:'familyDeclare',declare:2,targetIds:[]});play(bluff,{kind:'familyChallenge',playerIndex:1,targetIds:[]});assert.equal(bluff.family.bonus[0],2);assert.deepEqual(bluff.players[1].exposedCardIds,['S5','H4','S2']);const sample=E.samplePublicPosition(E.publicPosition(bluff),seeded(4));assert.ok(sample);assert.deepEqual(sample.players[1].hand.map(c=>c.id).sort(),['S5','H4','S2'].sort());
 const truthful=position('ronda',{hands:[['S7','H7','S3'],['S5','H5','S2']]});declarations(truthful);play(truthful,{kind:'familyDeclare',declare:2,targetIds:[]});play(truthful,{kind:'familyDeclare',declare:2,targetIds:[]});play(truthful,{kind:'familyChallenge',playerIndex:1,targetIds:[]});assert.equal(truthful.phase,'gameOver');assert.equal(truthful.result.winner,1);
});
test('Cuarenta caida plus limpia wins from 36; limpias alone cannot score from 38',()=>{
 const s=position('cuarenta',{hands:[['S4','S1'],['C6']],table:['H4'],previousPlay:{playerIndex:1,cardId:'H4',rank:4,kind:'trail'}});s.players[0].score=36;play(s,action(s,'capture','S4',['H4']));assert.equal(s.phase,'gameOver');assert.equal(s.result.scores[0],40);
 const blocked=position('cuarenta',{hands:[['S4','S1'],['C6']],table:['H4']});blocked.players[0].score=38;play(blocked,action(blocked,'capture','S4',['H4']));assert.equal(blocked.family.bonus[0],0);
});
test('Cuarenta counting awards 6 at twenty, rounds excess upward in pairs and breaks ties for nondealer',()=>{
 const s=position('cuarenta',{hands:[['S1'],['H1']]});const deck=E.makeDeck(s.rules);s.players[0].captured=deck.slice(0,20);s.players[1].captured=deck.slice(20);s.players.forEach(p=>p.hand=[]);s.stock=[];s.phase='roundOver';s.dealer=1;assert.deepEqual(E.scoreHand(s).map(p=>p.majority),[6,0]);
 s.players[0].captured=deck.slice(0,21);s.players[1].captured=deck.slice(21);assert.deepEqual(E.scoreHand(s).map(p=>p.majority),[8,0]);
});
test('Porrazo cards in place can forgo a capture, and San Benito wins without a target-score approximation',()=>{
 const place=position('porrazo',{hands:[['S2','S5'],['H5']],table:['H2']});play(place,action(place,'trail','S2'));assert.equal(place.family.bonus[0],2);assert.equal(place.table.length,2);
 const s=position('porrazo',{hands:[['S4','D4','S1'],['H4','C4','H1']],table:['S7']});play(s,action(s,'trail','S4'));play(s,action(s,'capture','H4',['S4']));play(s,{kind:'familyCounter',cardId:'D4',targetIds:[]});play(s,{kind:'familyCounter',cardId:'C4',targetIds:[]});assert.equal(s.phase,'gameOver');assert.equal(s.result.winner,1);
});
test('Egyptian Money hides both queues, preserves bank value in purchases and puts bought cards at the bottom',()=>{
 const s=E.newMatch(E.rulesFor('money'),seeded(4)),view=E.publicPosition(s);assert.deepEqual(view.players[0].hand,[]);assert.equal(E.familyStatus(s).handHidden,true);assert.equal(E.familyStatus(s).details.length,4);assert.equal(E.checkInvariants(E.samplePublicPosition(view,seeded(9))),null);
 const before=s.players[0].hand.map(c=>c.id),other=s.players[1].hand.map(c=>c.id),buy=E.familyActions(s).find(a=>a.kind==='moneyBuy'&&a.source==='opponent'&&a.purchaseCount===5&&!a.changeIds.length);assert.ok(buy);play(s,buy);assert.deepEqual(s.players[0].hand.map(c=>c.id),[...before,...other.slice(-5)]);assert.deepEqual(s.players[1].hand.map(c=>c.id),other.slice(0,-5));assert.equal(s.turn,0);reject(s,{kind:'moneyPlay',cardId:before[4],targetIds:[]});
});
test('Laugh and Lie Down offers opening banking, eliminates a player unable to match and pays residue to dealer',()=>{
 const initial=E.newMatch(E.rulesFor('laugh'),seeded(6));assert.equal(initial.family.stage,'laughForeplay');assert.ok(E.familyActions(initial).some(a=>a.kind==='laughReady'));
 const s=position('laugh',{hands:[['S3'],['H7'],[],[],[]],table:['D7','C2'],exhausted:true});s.dealer=4;play(s,{kind:'laughDown',targetIds:[]});assert.equal(s.phase,'roundOver');assert.equal(s.family.lastIn,1);assert.deepEqual(s.players[4].captured.map(c=>c.id).sort(),['S3','H7','D7','C2'].sort());assert.equal(s.result.points[1].adjustment,-1);
});

test('A potentially winning Ronda bluff can be challenged before points, or accepted as a valid win',()=>{
 function setup(){const s=position('ronda',{rules:{winningScore:1},hands:[['S7','S5','S3'],['H7','H5','H3']]});declarations(s);play(s,{kind:'familyDeclare',declare:0,targetIds:[]});play(s,{kind:'familyDeclare',declare:2,targetIds:[]});assert.equal(s.family.stage,'rondaReview');assert.equal(s.turn,0);assert.equal(s.phase,'playing');return s;}
 const accepted=setup();play(accepted,{kind:'familyAllowDeclaration',targetIds:[]});assert.equal(accepted.result.winner,1);
 const caught=setup();play(caught,{kind:'familyChallenge',playerIndex:1,targetIds:[]});assert.equal(caught.result.winner,0);
});
test('Public Ronda proof does not disclose whether an unplayed third card completes a concealed triple',()=>{
 const s=position('ronda',{hands:[['S7','H7','D7'],['S5','H5','S2']]});declarations(s);play(s,{kind:'familyDeclare',declare:2,targetIds:[]});play(s,{kind:'familyDeclare',declare:2,targetIds:[]});play(s,action(s,'trail','S7'));play(s,action(s,'trail','S5'));play(s,action(s,'capture','H7',['S7']));
 const view=E.publicPosition(s),decl=view.family.declarations[0];assert.equal(view.turn,1);assert.equal(decl.rank,7);assert.equal(decl.actualSize,undefined);assert.equal(decl.handIds,undefined);assert.equal(E.checkInvariants(E.samplePublicPosition(view,seeded(73))),null);
});
test('Shlla’at pile stealing and Mitaines jack clearing really turn off independently',()=>{
 const s=position('shllaat',{rules:{capturePileRule:'none'},hands:[['S8'],['C4'],['D6']],table:['H8'],piles:[[],['D8'],[]],family:{captureSets:[[],[{rank:8,cardIds:['D8']}],[]]}});assert.ok(!E.familyActions(s).some(a=>a.pilePlayers?.length));reject(s,action(s,'steal','S8',[],{pilePlayers:[1]}));play(s,action(s,'capture','S8',['H8']));
 const m=position('mitaines',{rules:{stackJackCapture:false},hands:[['S11','S4'],['C6']],table:['H7']});play(m,{kind:'mitainesPlay',cardId:'S11',targetIds:[]});assert.equal(m.table.length,2);assert.equal(m.players[0].captured.length,0);
});
test('Enabled family bonuses survive a custom general scoring profile',()=>{
 const s=position('xeri',{rules:{scoreProfile:'cassino'},hands:[['S7','S3'],['C6']],table:['H7']});play(s,action(s,'capture','S7',['H7']));assert.equal(E.scoreHand(s)[0].events,10);assert.ok(E.scoreHand(s)[0].total>=10);assert.ok(E.scoreCategories(s.rules).some(([key])=>key==='events'));
});
test('Pişti known bottom stops being a stock reference when a custom stock-action protocol reveals it',()=>{
 const random=seeded(82),s=E.newMatch(E.rulesFor('pisti',{playerCount:2,teamMode:'freeForAll',handSize:12,stockTurn:true,matchDeals:1}),random);let steps=0;
 while(s.phase==='playing'&&steps++<100){const sample=E.samplePublicPosition(E.publicPosition(s),random);assert.ok(sample);assert.equal(E.checkInvariants(sample),null);play(s,E.quickLegalMove(s));if(!s.stock.length)assert.equal(s.knownStockBottom,null);}
 assert.equal(s.phase,'gameOver');
});
test('Egyptian Money matching transfers both the numeric block and floor money without exposing a queue choice',()=>{
 const s=E.newMatch(E.rulesFor('money'),seeded(15)),top=s.players[0].hand[0],match=s.players[1].hand.find(c=>c.rank===top.rank);assert.ok(match);s.players[1].hand=s.players[1].hand.filter(c=>c.id!==match.id);s.table=[{id:'money-floor',type:'loose',card:match}];const payment=s.family.banks[1].pop();s.family.floorBank=[payment];const hand=s.players[0].hand.map(c=>c.id),bank=s.family.banks[0].length;
 play(s,{kind:'moneyPlay',targetIds:[]});assert.deepEqual(s.players[0].hand.map(c=>c.id),[...hand.slice(1),match.id,top.id]);assert.equal(s.family.banks[0].length,bank+1);assert.equal(s.family.floorBank.length,0);assert.equal(s.table.length,0);
});
test('Hockey sudden-death goal ends overtime, while one complete scoreless overtime is a declared tie',()=>{
 const goal=position('hockey',{hands:[['S4','S2'],['C6']],table:['H4'],family:{breakaway:0}});goal.round=4;goal.players.forEach(p=>p.score=2);play(goal,action(goal,'trail','S4'));assert.equal(goal.phase,'gameOver');assert.equal(goal.result.winner,0);assert.deepEqual(goal.result.scores,[3,2]);
 const tie=position('hockey',{hands:[[],[]],table:E.makeDeck(E.normalizeRules(E.rulesFor('hockey'))).map(c=>c.id),exhausted:true});tie.round=4;tie.players.forEach(p=>p.score=2);E.finishHand(tie);assert.equal(tie.phase,'gameOver');assert.equal(tie.result.winner,null);assert.deepEqual(tie.result.scores,[2,2]);assert.equal(E.checkInvariants(tie),null);
});
test('None and last-actor residue options are respected by family finish logic',()=>{
 for(const [residueOwner,count] of [['none',0],['lastActor',1]]){const s=position('gharat',{rules:{residueOwner},hands:[['S4'],[]],table:[],exhausted:true});play(s,action(s,'trail','S4'));assert.equal(s.players[0].captured.length,count);assert.equal(E.checkInvariants(s),null);}
});

for(const id of ids)test(id+' completes seeded deals and matches through legal AI actions, serialization and public samples',()=>{
 const report=E.simulateRules(E.rulesFor(id),id==='money'?3:12,401);assert.equal(report.completed,report.tested,JSON.stringify(report.failures.map(f=>({seed:f.seed,reason:f.reason}))));
 for(const difficulty of ['thoughtful','hard']){
  const random=seeded(742),rules=E.rulesFor(id,{difficulty});let s=E.newMatch(rules,random),steps=0;
  while(s.phase!=='gameOver'&&steps++<30000){
   if(s.phase==='roundOver'){s=E.nextHand(s,random);assert.ok(s);continue;}
   assert.equal(E.checkInvariants(s),null);if(steps%7===0){const view=E.publicPosition(s),sample=E.samplePublicPosition(view,random);assert.ok(sample,id+' public sample');assert.equal(E.checkInvariants(sample),null);}
   const move=E.chooseComputerMove(s,random),copy=JSON.parse(JSON.stringify(s));assert.equal(E.validateAction(copy,move).ok,true,id+' saved action');play(s,move);assert.equal(E.applyAction(copy,move).ok,true);assert.deepEqual(copy,s,id+' deterministic serialization');
  }
  assert.equal(s.phase,'gameOver',id+' match termination');assert.equal(E.checkInvariants(s),null);assert.ok(s.result.scores.every(Number.isFinite));if(id==='laugh')assert.equal(s.result.scores.reduce((a,b)=>a+b,0),0);if(id==='money')assert.ok(s.players[s.result.winner].hand.length===40&&s.family.banks[s.result.winner].length===12);
 }
});

test('Merged protocols reject enabled mechanics that their phase dispatcher cannot execute',()=>{
 for(const overrides of [{claimRule:'cassino'},{profileOpening:'noJacks'},{orangeClaims:true},{dealSchedule:'zwicker'},{extraAfterSweep:true},{pluck:true},{captureFromAnyHand:true},{sameSuitBonus:2},{sequenceScoring:'low'}]){
  const validation=E.validateRules(E.rulesFor('xeri',overrides));assert.equal(validation.playable,false,JSON.stringify(overrides));assert.ok(validation.issues.some(issue=>issue.severity==='error'&&Object.keys(overrides).some(key=>issue.keys.includes(key))));
 }
 assert.equal(E.validateRules(E.rulesFor('gharat',{capturePileRule:'none'})).playable,false);assert.equal(E.validateRules(E.rulesFor('ronda',{drawBeforePlay:true})).playable,false);
 for(const overrides of [{scoreProfile:'pisti',claimRule:'cassino'},{claimRule:'cassino',reverseObjective:true,matchDeals:1},{claimRule:'cassino',endgameRule:'dominican',winningScore:21}])assert.equal(E.validateRules(E.rulesFor('classic',overrides)).playable,false);
});
test('Capture-family card points use printed identities across both physical packs',()=>{
 for(const [id,key,points] of [['pisti','C2',2],['pisti','D10',3],['xeri','C2',1],['xeri','D10',2],['mitaines','D10',50]]){const rules=E.rulesFor(id,{packCount:2}),copies=E.makeDeck(rules).filter(card=>E.cardKey(card)===key);assert.equal(copies.length,2);assert.deepEqual(copies.map(card=>E.cardPoints(card,rules)),[points,points]);}
});
test('Whole-pile families retain contextual numerical floor captures',()=>{
 const s=position('bellaDonnaHalliel',{rules:{contextualValues:'aces'},hands:[['S1','S3'],['C6']],table:['H9','H5','C1']});reject(s,action(s,'capture','S1',['C1']));play(s,action(s,'capture','S1',['H9','H5']));assert.deepEqual(s.table.map(e=>e.card.id),['C1']);
});
test('Generic family sweeps honour final-play exclusion and immediate cancellation',()=>{
 const s=position('xeri',{rules:{scoreProfile:'cassino',sweepPoints:2,ignoreFinalSweep:true},hands:[['S7'],[]],table:['H7'],exhausted:true});play(s,action(s,'capture','S7',['H7']));assert.equal(s.players[0].sweeps,0);
 const q=position('xeri',{rules:{scoreProfile:'cassino',sweepPoints:2,sweepCancel:true,sweepCancelMode:'immediate'},hands:[['S7','S3'],['C6']],table:['H7']});q.players[1].sweeps=1;play(q,action(q,'capture','S7',['H7']));assert.deepEqual(q.players.map(p=>p.sweeps),[0,0]);
});
test('A new Ronda batch clears previous challenge exposure before publishing new declarations',()=>{
 const s=position('ronda',{hands:[[],['H2']],table:['D7'],turn:1,family:{exposedHands:{1:[]}}});s.players[1].exposedCardIds=[];play(s,action(s,'trail','H2'));assert.equal(s.family.stage,'declarations');assert.deepEqual(s.family.exposedHands,{});assert.deepEqual(s.players[1].exposedCardIds,[]);const view=E.publicPosition(s),other=1-view.turn;assert.equal(view.family.declarations[other].actualSize,undefined);assert.equal(E.checkInvariants(E.samplePublicPosition(view,seeded(13))),null);
});
test('Family table remainders keep the final batch equal and conserve the leftover floor card',()=>{
 const random=seeded(42),s=E.newMatch(E.rulesFor('casitaRobada',{playerCount:3,initialTableSize:0,remainderMode:'table'}),random);let batch=s.family.batch,steps=0;
 while(s.phase==='playing'&&steps++<200){play(s,E.chooseComputerMove(s,random));if(s.family.batch!==batch){batch=s.family.batch;assert.equal(new Set(s.players.map(p=>p.hand.length)).size,1);}}
 assert.equal(s.phase,'gameOver');assert.equal(E.checkInvariants(s),null);
});
test('Twenty-one uses the documented odd court capture and loose-card raising rules',()=>{
 const rules=E.rulesFor('twentyOne');assert.equal(rules.rankCaptureCount,'odd');assert.equal(rules.raiseWithTableCards,true);assert.equal(rules.allMatchingFaces,false);
 const s=position('twentyOne',{hands:[['S11','S3'],['C6']],table:['H11','D11','C11','H4']});reject(s,action(s,'capture','S11',['H11','D11']));assert.equal(E.validateAction(s,action(s,'capture','S11',['H11','D11','C11'])).ok,true);
});
test('Secured claims preserve earned suit thresholds and reject provisional Primiera',()=>{
 const s=position('southAfrican',{rules:{claimRule:'cassino',winningScore:3,matchDeals:0,pileAccess:'none'},hands:[['D7'],['H7']],piles:[['S1','S2','S3','S4','S5'],[]]});assert.equal(E.lockedClaimPoints(s)[0].spades,1);assert.equal(E.claimStatus(s,0).ok,true);
 const q=position('scopa',{rules:{claimRule:'cassino',winningScore:1},hands:[['S3'],['H3']],piles:[['S2','H2','D2','C2'],[]]});assert.equal(E.scoreHand(q)[0].prime,1);assert.equal(E.lockedClaimPoints(q)[0].prime,0);assert.equal(E.claimStatus(q,0).ok,false);
 const p=position('scopa',{rules:{claimRule:'cassino',winningScore:2},hands:[['S3'],['H3']],piles:[['S7','H7','D7','C7'],[]]});assert.equal(E.lockedClaimPoints(p)[0].prime,1);assert.equal(E.claimStatus(p,0).ok,true);
});
test('Zwicker help and category labels distinguish all three scoring jokers',()=>{
 const rules=E.rulesFor('zwicker'),help=JSON.stringify(E.scoreHelp(rules)),categories=JSON.stringify(E.scoreCategories(rules));for(const title of ['Small Joker (15)','Middle Joker (20)','Large Joker (25)']){assert.ok(help.includes(title));assert.ok(categories.includes(title));}
});
test('Setup activation preserves every playable preset including Seep Thirty dynamic final-sweep exclusions',()=>{
 const rows=E.PRESET_CATALOG.filter(row=>row.status==='playable');for(const row of rows){const active=E.activeRules(E.rulesFor(row.id)),validation=E.validateRules(active);assert.equal(validation.playable,true,row.id+': '+validation.errors.join(' '));}
 const thirty=E.activeRules(E.rulesFor('seepThirty'));assert.equal(thirty.sweepPoints,0);assert.equal(thirty.ignoreFinalSweep,true);assert.equal(E.ruleActivity(E.rulesFor('papillon')).disabled.winningScore,true);assert.equal(E.validateRules(E.rulesFor('tablanette',{sweepCancel:true})).playable,false);
});
