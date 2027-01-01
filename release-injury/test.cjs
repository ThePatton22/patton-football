const fs=require('fs'),vm=require('vm'),assert=require('assert');
const re=/<script id="data" type="application\/json">([\s\S]*?)<\/script>/;
function init(file){
 const h=fs.readFileSync(file,'utf8'),els=new Map(),downloads=[];
 function el(id){if(!els.has(id))els.set(id,{id,dataset:{},textContent:'',innerHTML:'',value:'',hidden:false,opts:[],handlers:{},attrs:{},selectedOptions:[{textContent:''}],classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v},add(o){this.opts.push(o)},addEventListener(k,f){this.handlers[k]=f},showModal(){this.open=true},close(){this.open=false},querySelector(){return this},insertAdjacentHTML(_p,h){this.innerHTML=h+this.innerHTML},click(){downloads.push(this.download)},focus(){},select(){}});return els.get(id)}
 el('data').textContent=h.match(re)[1];const ol=h.match(/<script id="ol-position-data" type="application\/json">([\s\S]*?)<\/script>/);el('ol-position-data').textContent=ol?ol[1]:'{}';const c=h.match(/<script id="career-transactions-data" type="application\/json">([\s\S]*?)<\/script>/);if(c)el('career-transactions-data').textContent=c[1];
 const ctx={document:{body:{classList:{toggle(){}}},getElementById:el,addEventListener(){},createElement:()=>el('download')},location:{hash:'',href:'https://patton.football/tools/draft-class-explorer.html'},navigator:{clipboard:{writeText:async()=>{}}},Option:function(name,value){this.text=name;this.value=value},Blob,URL:{createObjectURL:()=>'',revokeObjectURL(){}},setTimeout:()=>{},console};
 vm.createContext(ctx);vm.runInContext('"use strict";'+h.match(/<script>"use strict";([\s\S]*?)<\/script>/)[1],ctx);return {h,run:s=>vm.runInContext(s,ctx),el,ctx};
}
const t=init('injury-release/candidate.html'),{run,el}=t;
run('setCompareMode(true);render()');
for(const name of ['Bryce Boettcher','Derrick Moore','Fernando Carmona','Sam Roush']){
 const result=run('(()=>{const i=DATA.players.findIndex(p=>p[4]==='+JSON.stringify(name)+');const idx=indexSeason(2026);const a=computePlayer(i,2026,1,8,idx),b=computePlayer(i,2026,9,16,idx);const r={a,b,...compareValues(a,b,"anyFull")};return {a:r.av,b:r.bv,context:injuryContextFor(r,2026,{a1:1,a2:8,b1:9,b2:16},"anyFull")}})()');
 assert(!result.context.unavailable);
 console.log(name,JSON.stringify({a:result.a,b:result.b,returns:result.context.returns,events:result.context.events.map(e=>[e.name,e.week,e.prior_avg,e.relation,e.timing]),later:result.context.later.map(e=>[e.name,e.week,e.timing])}));
 if(name==='Fernando Carmona')assert(result.context.returns.some(e=>e.week===13));
 if(name==='Derrick Moore')assert([...result.context.events,...result.context.later].some(e=>e.name==='Aidan Hutchinson'));
 run('state.search='+JSON.stringify(name)+';render();openCompareDetail(cmpRows[0].b.i)');
 assert(el('detail-body').innerHTML.includes('Team injury context'));assert(el('detail').open);
 assert(el('detail-body').innerHTML.includes('Weekly game data'));
}
const audit=run(`(()=>{let total=0,cases=0,excluded=0,own=0;
 for(const [yr,info] of Object.entries(INJURY_CONTEXT.seasons)){
  const y=Number(yr),idx=indexSeason(y),last=info.last;
  for(let i=0;i<DATA.players.length;i++){
   const player=DATA.players[i];if(player[0]>y||!info.players[player[7]])continue;
   const a=computePlayer(i,y,1,8,idx),b=computePlayer(i,y,9,last,idx),r={a,b,...compareValues(a,b,'anyFull')};
   const x=injuryContextFor(r,y,{a1:1,a2:8,b1:9,b2:last},'anyFull');total++;
   for(const e of x.events||[]){
    if(e.firstHigher!==null && e.week>e.firstHigher)throw Error('Later event in candidates');
    if(!e.overlap)throw Error('Missing overlap in candidates');
    if(e.player_id===info.players[player[7]][0][6])throw Error('Self as teammate');
   }
   cases+=(x.events||[]).length;excluded+=(x.later||[]).length;own+=(x.returns||[]).length;
  }
 }return {total,cases,excluded,own}})()`);
console.log('Full pilot evaluation',audit);assert(audit.cases>0&&audit.excluded>0&&audit.own>0);
run('state.draftFrom=2025;state.draft=2025;state.year=2025;state.search="";cmp=compareDefaults(2025);render();openCompareDetail(cmpRows[0].b.i)');assert(el('detail-body').innerHTML.includes('IR/PUP only'));
run('state.draftFrom=2024;state.draft=2024;state.year=2024;state.search="";cmp=compareDefaults(2024);render();openCompareDetail(cmpRows[0].b.i)');assert(el('detail-body').innerHTML.includes('2025 and 2026 only'));
run('setCompareMode(false);render();openDetail(rows[0].i)');assert(!el('detail-body').innerHTML.includes('Team injury context'));
console.log('PASS comparison popup injection, existing weekly data, full cohort evidence guardrails, historic unavailable message, unchanged Standard view');
assert(/<div class="result-heading"><h2 id="results-title">[^<]*<\/h2><div class="row result-grouping">/.test(t.h));
assert(!t.h.includes('Transaction data through '));
run('state.draftFrom=2026;state.draft=2026;state.year=2026;state.search="Sam Roush";state.metric="own";cmp=compareDefaults(2026);setCompareMode(true);updateCompare("a2",7);updateCompare("b1",8);render();openCompareDetail(cmpRows[0].b.i)');
const panel=el('detail-body').innerHTML;
for(const q of ['Cole Kmet','IR · Week 8','61% of snaps on average','4 games before injury','Injury listed the same week Sam Roush’s usage increased in Week 8','Other offensive injuries','Other injuries to note'])assert(panel.includes(q),q);
for(const q of ['with evidence','Period B','How to read this','Transaction data through'])assert(!panel.includes(q),q);
run('setCompareMode(false);state.search="";change("group","round")');assert.equal(run('state.group'),'round');
run('change("group","class")');assert.equal(run('state.group'),'class');
console.log('PASS shorter copy, header grouping, both group modes and transaction footer removal');
run('state.draftFrom=2026;state.draft=2026;state.year=2026;state.search="Sam Roush";state.metric="own";cmp=compareDefaults(2026);setCompareMode(true);updateCompare("a2",7);updateCompare("b1",8);render();openCompareDetail(cmpRows[0].b.i)');
const clarified=el('detail-body').innerHTML;
for(const q of ['Injury listed before Sam Roush’s usage increased in Week 8','Injury listed the same week Sam Roush’s usage increased in Week 8','Injury listed after Sam Roush’s usage increased in Week 8'])assert(clarified.includes(q),q);
console.log('PASS explicit injury subject and benchmark week for all three Roush timing relationships');
const roush=run('cmpRows[0]?.injuryFlags'); console.log('Roush',roush);assert(roush.matches.some(e=>e.name==='Cole Kmet'&&e.kind==='teammateInjury'));
assert(el('compare-rows').innerHTML.includes('Kmet to IR · W8'));
assert(el('detail-body').innerHTML.includes('Injury context matches'));
run('cmp.injuryContext=["teammateInjury"];render()');assert.equal(run('cmpRows.length'),1);
run('cmp.injuryContext=["teammateReturn"];render()');assert.equal(run('cmpRows.length'),0);
run('cmp.injuryContext=["teammateInjury","ownReturn"];render()');assert.equal(run('cmpRows.length'),1);
const hash=run('cmpViewString()');assert(run('restoreCompare('+JSON.stringify(hash)+')'));assert.equal(run('cmp.injuryContext.join(",")'),'teammateInjury,ownReturn');
const flagsAudit=run(`(()=>{const totals={},examples={};for(const [yr,info] of Object.entries(INJURY_CONTEXT.seasons)){const year=+yr,idx=indexSeason(year),period={a1:1,a2:8,b1:9,b2:info.last};for(let i=0;i<DATA.players.length;i++){const p=DATA.players[i];if(p[0]>year||!info.players[p[7]])continue;const a=computePlayer(i,year,1,8,idx),b=computePlayer(i,year,9,info.last,idx),r={a,b,...compareValues(a,b,'anyFull')},f=comparisonInjuryFlags(r,year,period,'anyFull');for(const e of f.matches){if(e.kind.startsWith('teammate')&&e.name===p[4])throw Error('self teammate');if(e.kind.startsWith('teammate')&&e.prior_avg<40)throw Error('prior threshold');if(e.kind==='ownReturn'||e.kind==='teammateInjury'){if(cmpClass(r.delta)!=='up')throw Error('not up')}else if(cmpClass(r.delta)!=='down')throw Error('not down');totals[e.kind]=(totals[e.kind]||0)+1;examples[e.kind]??=[p[4],year,e.name,e.week];}}}return {totals,examples}})()`);
console.log('Flags audit',flagsAudit);for(const k of ['teammateInjury','teammateReturn','ownInjury','ownReturn'])assert(flagsAudit.totals[k]>0,k);
run('state.draftFrom=2024;state.draft=2024;state.year=2024;state.search="";cmp=compareDefaults(2024);render();cmp.injuryContext=["none"];render()');assert.equal(run('cmpRows.length'),0);
run('cmp.injuryContext=["unavailable"];render()');assert(run('cmpRows.length')>0);
console.log('PASS flags and OR filter, legacy hash, uncovered distinction');
run('state.draftFrom=2026;state.draft=2026;state.year=2026;state.search="Sam Roush";state.metric="own";cmpYear=2026;cmp=compareDefaults(2026);updateCompare("a2",7);updateCompare("b1",8);render()');
const graphic=run('makeGraphicModel(false)'); assert(graphic.hasInjuryTags);
const graphicCalls=run(`(()=>{const m=makeGraphicModel(false),r=m.pages[0].cols[0].items[0],calls=[];const c={fillRect(){},fillText(s){calls.push(s)},measureText(s){return {width:String(s).length*6}}};graphicPair(c,m,{},r,0,0,m.colW,m.rowH);return calls})()`);
assert(graphicCalls.includes('Kmet to IR · W8'));console.log('PASS injury flag in exported graphic model and canvas drawing');
// Actual user scenarios: same comparison window, correct panel for each listing.
for(const [name,expectedPanel,label] of [['Max Klare','a','Ferguson to IR · W4'],['Sam Roush','b','Kmet to IR · W8'],['Terrance Ferguson','a','Placed on IR · W4']]){
 run('state.draftFrom=2025;state.search='+JSON.stringify(name)+';render()');
 const html=el('compare-rows').innerHTML, row=run('cmpRows[0]');
 assert(row.injuryFlags.matches.length,name);
 const a=run('cmpCard(cmpRows[0],false)'),b=run('cmpCard(cmpRows[0],true)');
 assert((expectedPanel==='a'?a:b).includes(label),name+' expected '+label);
 assert(!(expectedPanel==='a'?b:a).includes(label),name+' duplicate');
 assert(!html.includes('Player · IR'));
 console.log('PASS panel placement',name,expectedPanel,label);
}
assert.equal(run('injuryFlagPeriodLabel({kind:"ownReturn",name:"Example",status:"IR",week:8},{a2:7,b1:9})'),'Returned from IR · W8 · Between periods');
assert.equal(run('injuryFlagsInPeriod({injuryFlags:{matches:[{week:8}]}},true,{a1:1,a2:7,b1:9,b2:16}).length'),1);
assert.equal(run('comparisonInjuryFlags(cmpRows[0],2026,{a1:1,a2:7,b1:8,b2:17},state.metric).available'),false);
console.log('PASS gap and future coverage guards');
