const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{}});
for(const f of ['cefrj.js','word-context.js','dictation.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
}
const {dailyPlan,difficulty,memory,meta,isDaily,day}=ctx.window.Dictation;
const date=n=>new Date(Date.UTC(2026,11,21+n)).toISOString();
const firstDay=day(date(0));
const batch=(rows,n,who='student')=>[...dailyPlan(rows,firstDay+n,who)];
const record=(n,words)=>({id:'id'+n,article:'dictation-v1',completedAt:date(n),practices:words.map(word=>({
  word,bank:meta.get(word).level,at:date(n),first:word.toLowerCase(),daily:true,meaning:{ok:true},cloze:{ok:true}
}))});
const check=(rows,n=20)=>memory(rows,firstDay+n);
const one=n=>record(n,['cover']);
const old=one(-1);
delete old.practices[0].bank;delete old.practices[0].meaning;delete old.practices[0].cloze;
assert.equal(check([old]).seen.length,1);
assert.equal(check([old]).learning.length,1);
assert.equal(check([old]).learning[0].streak,0);
const rows=[old,one(0),one(0),one(2)];
assert.equal(check(rows).learned.length,0);
assert.equal(check(rows).learning[0].streak,2);
assert.equal(check(rows).seen.length,1);
rows.push(one(5));
assert.equal(check(rows.slice().reverse()).learned.length,1);
assert.equal(check(rows,4).learned.length,0);
assert.equal(check([{...one(0),sample:true}]).seen.length,0);
for(const miss of ['meaning','cloze','spelling']){
  const wrong=one(6);
  if(miss==='spelling')wrong.practices[0].first='kover';
  else wrong.practices[0][miss].ok=false;
  const repeated=one(6);
  repeated.completedAt=new Date(Date.parse(date(6))+500).toISOString();
  const history=[...rows,repeated,wrong];
  assert.equal(check(history).learned.length,0);
  assert.equal(check(history).learning[0].streak,0);
  assert.ok(batch(history,7).includes('cover'));
}
const start=batch([],0);
assert.ok(start.every(w=>difficulty(w)===0));
assert.notDeepEqual(batch([],1),start);
assert.notDeepEqual(batch([],0,'another'),start);
assert.deepEqual(batch([record(0,start)],0),start);
const journey=[],encountered=new Set();
let tier=0;
for(let n=0;n<300;n++){
  const list=batch(journey,n);
  assert.equal(list.length,7);
  assert.equal(new Set(list).size,7);
  assert.deepEqual(list,batch(journey,n));
  assert.deepEqual(list.map(difficulty),list.map(difficulty).sort((a,b)=>a-b));
  if(n===1)assert.equal(list.filter(w=>start.includes(w)).length,5);
  for(const w of list)if(!encountered.has(w)){
    assert.ok(difficulty(w)>=tier);
    tier=difficulty(w);encountered.add(w);
  }
  const today=record(n,list);
  assert.ok(isDaily(today));journey.push(today);
}
assert.equal(encountered.size,319);
assert.equal(check(journey,300).learned.length,319);
console.log('Daily memory passed: ordered random sets, Beijing days, cross-bank history, first attempts, lapse and 300-day progression.');
const {stageOf,voyage,seaChart}=ctx.window.Dictation;
const initial=voyage(check([]));
assert.deepEqual(Array.from(initial.stages,s=>s.size),[2000,2000,2000,867]);
assert.deepEqual(Array.from(initial.stages,s=>s.ready),[208,54,21,36]);
assert.equal(initial.stages[0].next,10);
const firstVoyage=voyage(check([record(0,start),record(0,start)],0));
assert.equal(firstVoyage.seen,7);
assert.equal(firstVoyage.total,7);
assert.equal(firstVoyage.stages[0].seen,7);
assert.equal(firstVoyage.stages[0].learning.length,7);
assert.equal(firstVoyage.stages[0].count,7);
assert.equal(firstVoyage.stages[0].learned.length,0);
assert.equal(voyage(check([old])).total,0);
const corrected=record(0,start);
corrected.status='dictation';
for(const a of corrected.practices){
  a.first='';a.meaning.ok=false;a.cloze.ok=false;
}
const before=JSON.stringify(corrected);
const redo=record(1,start);
assert.equal(voyage(check([corrected])).total,7);
assert.equal(check([corrected]).learned.length,0);
assert.equal(check([corrected]).seen[0].due,firstDay+1);
assert.equal(voyage(check([corrected,redo,corrected])).total,7);
assert.ok(check([redo,corrected]).collected.every(x=>x.collectedOn===firstDay&&x.firstRound===corrected.id));
assert.equal(JSON.stringify(corrected),before);
for(const invalid of [{sample:true},{trial:true},{status:'draft'},{completedAt:null},{practices:corrected.practices.map(a=>({...a,cloze:null}))}]){
  assert.equal(voyage(check([{...corrected,...invalid}])).total,0);
}
assert.equal(voyage(check([corrected],-1)).total,0);
assert.equal(stageOf.size,6867);
const mastered=voyage(check(journey,300));
assert.equal(mastered.total,319);
assert.equal(mastered.stages.reduce((n,s)=>n+s.count,0),319);
const ten=Array.from(stageOf.keys()).slice(0,10);
const flag=voyage(check([0,1,3].map(d=>record(d,ten))));
const lastThree=[...stageOf.keys()].filter(w=>!start.includes(w)).slice(0,3);
const recheck=record(2,[...start,...lastThree]);
recheck.practices.forEach(a=>a.cloze.ok=false);
const earned=voyage(check([corrected,record(1,lastThree),recheck]));
assert.equal(earned.stages[0].count,10);
assert.equal(earned.stages[0].learned.length,0);
assert.equal(earned.stages[0].flags,1);
assert.equal(flag.stages[0].next,25);
assert.equal(flag.stages[0].flags,1);
assert.equal(flag.stages[0].count,10);
for(const total of [0,1,10,1999,2000,4000,6000,8000]){
  const svg=seaChart({...flag,total});
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
  assert.match(svg,/8,000/);
}
console.log('Voyage passed: stage capacities, unique totals, flags, four islands and arrival.');
