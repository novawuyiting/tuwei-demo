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
for(let n=0;n<250;n++){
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
assert.equal(encountered.size,287);
assert.equal(check(journey,250).learned.length,287);
console.log('Daily memory passed: ordered random sets, Beijing days, cross-bank history, first attempts, lapse and 250-day progression.');
