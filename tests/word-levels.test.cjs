const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const saved=new Map(),spoken=[],calls=[];
const ctx=vm.createContext({crypto:require('node:crypto').webcrypto,console,
  addEventListener(){},removeEventListener(){},localStorage:{getItem:key=>saved.get(key)||null,setItem:(k,v)=>saved.set(k,v)},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
  speechSynthesis:{resume(){},cancel(){},getVoices:()=>[{lang:'en-AU',localService:true},{lang:'en-GB',localService:true}],speak:u=>spoken.push(u)},
  document:{createElement:()=>({})}});
ctx.window=ctx;
for(const file of ['cefrj.js','word-context.js','dictation.js'])vm.runInContext(read(file),ctx);
const {mount,progress,names,norm,banks,meta,contexts,accepted,prompt,keyboard,answerInfo,classroomBlanks}=ctx.Dictation;
const root={set innerHTML(v){this.html=v;this.nodes={}},querySelector(sel){
 const id=sel.slice(1);if(!this.html.includes('id="'+id+'"')&&sel!=='[data-sync]')return null;
 return this.nodes[sel]??={textContent:'',value:'',focus(){},append(){}};
}};
const student={role:'student',studentId:'s',familyId:'f',uid:'u'};
const hit=id=>root.querySelector('#wd-'+id).onclick();
const type=value=>{root.querySelector('#wd-answer').value=value;root.querySelector('#wd-form').onsubmit({preventDefault(){}})};
const counts={A1:1066,A2:1244,B1:2140,B2:2417};
assert.equal(ctx.CEFRJ.reduce((n,r)=>n+r.length-1,0),7799);
assert.equal(meta.size,6867);
const blank=(w,b)=>classroomBlanks[w]||answerInfo(w,b)[2].replace(new RegExp('\\b'+w+'\\b','i'),'_____');
for(const [b,n] of Object.entries(counts)){
  assert.equal(banks[b].length,n);
  for(const w of banks[b]){
    assert.ok(prompt(w).length);
    assert.equal(meta.get(w).level,b);
    for(const f of meta.get(w).forms){
      assert.ok(keyboard.test(norm(f)),f);
      assert.ok(accepted(w,f,b),w);
    }
  }
  for(const w of contexts[b]){
    assert.ok(answerInfo(w,b)[1]);
    assert.ok(blank(w,b).includes('_____'),w);
    assert.ok(!new RegExp('\\b'+w+'\\b','i').test(blank(w,b)),w);
  }
}
assert.ok(accepted('colour','COLOR','A1'));
assert.ok(accepted("o'clock","o’clock",'A1'));
assert.ok(!accepted('practise','practice','class'));
assert.ok(accepted('practise','practice','A1'));
assert.ok(!accepted('cover','kover','class'));
assert.equal(progress([{practices:[{word:'cover',at:new Date().toISOString(),first:'cover'}]}],undefined,'A1').filter(x=>x.streak).length,0);
const cloud=[],start=()=>mount({root,member:student,cloud,send:async r=>calls.push(r)});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const opt=()=>[...root.html.matchAll(/id="wd-option-(\d)">(.*?)<\/button>/g)].map(m=>m[2]);
function meaning(miss){
  const w=root.html.match(/<h2 lang="en">(.*?)<\/h2>/)[1];
  const gloss=answerInfo(w,'class')[1];
  assert.equal(opt().length,4);
  assert.ok(opt().includes(gloss),w);
  if(miss){hit('option-'+opt().findIndex(x=>x!==gloss));hit('next')}
  hit('option-'+opt().indexOf(gloss));hit('next');
  return w;
}
function fill(batch,b,miss){
  const item=batch.find(w=>root.html.includes(blank(w,b).replaceAll("'","&#39;")));
  assert.ok(item,'cloze must match a studied word');
  if(miss){type('xxxx');hit('next')}
  type(item);hit('next');
  return item;
}
function listen(n,b){
  const batch=[];
  for(let i=0;i<n;i++){
    const w=spoken.at(-1).text;
    assert.ok(contexts[b].includes(w),w);
    batch.push(w);type(w);hit('next');
  }
  return batch;
}
(async()=>{
  let close=start();
  hit('two');
  const batch=listen(8,'class');
  assert.deepEqual(batch.slice().sort(),[...names.slice(7)].sort());
  assert.equal(calls.length,0);
  const translated=[meaning(true)];
  hit('pause');close();close=start();
  assert.ok(root.html.includes('继续翻译'));
  const before=JSON.stringify([...saved]);
  hit('preview');
  const preview=listen(3,'class');
  for(let i=0;i<3;i++)meaning(false);
  for(let i=0;i<3;i++)fill(preview,'class',false);
  assert.equal(JSON.stringify([...saved]),before);assert.equal(calls.length,0);
  hit('done');hit('daily');
  for(let i=1;i<8;i++)translated.push(meaning(false));
  assert.deepEqual(translated.sort(),batch.slice().sort());
  const filled=[fill(batch,'class',true)];
  hit('pause');hit('bank-A2');hit('bank-class');hit('daily');
  for(let i=1;i<8;i++)filled.push(fill(batch,'class',false));
  assert.deepEqual(filled.sort(),batch.slice().sort());
  await tick();assert.equal(calls.length,1);
  assert.ok(root.html.includes('听写 首答正确 8 / 8　翻译 7 / 8　填空 7 / 8'));
  hit('done');
  for(const b of Object.keys(counts)){
    hit('bank-'+b);hit('daily');
    const words=listen(7,b);
    for(let i=0;i<7;i++)meaning(false);
    for(let i=0;i<7;i++)fill(words,b,false);
    await tick();assert.ok(calls.at(-1).practices.every(a=>a.bank===b&&a.cloze.ok&&a.meaning.ok));
    hit('done');
    assert.ok(root.html.includes('已练 7 / '+counts[b]));
    hit('start');hit('pause');
  }
  assert.equal(calls.length,5);
  close();mount({root,cloud,member:{...student,role:'parent'}});
  assert.ok(!root.html.includes('id="wd-daily"'));
  assert.ok(root.html.includes('翻译 7 / 8'));
  hit('bank-B2');assert.ok(root.html.includes('填空 7 / 7'));
  if(process.env.AEAS_TEST_CONTRACT){
    const {LearningService,MemoryStore}=await import(process.env.AEAS_TEST_CONTRACT);
    const service=new LearningService({store:new MemoryStore(),audio:{},now:Date.now,bootstrapEmails:['parent@example.com'],verifyGoogle:async()=>({sub:'demo',email:'parent@example.com',name:'parent',email_verified:true})});
    const mom=await service.login('demo'),pair=await service.code(mom.member,'student'),child=await service.redeem(pair.code);
    for(const item of calls){
      const data=structuredClone(item);
      await service.save(child.member,data.id,{data,baseRevision:0,mutationId:data.id});
    }
    const list=await service.list(mom.member);
    assert.equal(list.records.length,5);assert.equal(list.statistics.checkinDays,0);
    assert.ok(list.records.find(r=>r.practices[0].bank==='class').practices.some(a=>a.cloze.first==='xxxx'&&!a.cloze.ok));
  }
  console.log('Passed all CEFR-J entries, variants, 3-stage classroom and four levels, paused sessions, preview isolation, family history.');
})().catch(e=>{console.error(e);process.exitCode=1});
