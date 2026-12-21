const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const saved=new Map(),spoken=[],calls=[];
const ctx=vm.createContext({crypto:require('node:crypto').webcrypto,console,
  addEventListener(){},removeEventListener(){},localStorage:{getItem:key=>saved.get(key)||null,setItem:(k,v)=>saved.set(k,v)},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
  speechSynthesis:{resume(){},cancel(){},getVoices:()=>[{lang:'en-AU',localService:true},{lang:'en-GB',localService:true}],speak:u=>spoken.push(u)},
  document:{createElement:()=>({})}});
ctx.window=ctx;
vm.runInContext(read('dictation.js'),ctx);
const {mount,progress,plan,day,diff,names,norm,isWord}=ctx.Dictation;
assert.equal(names.length,15);
assert.equal(new Set(names).size,15);
assert.equal(norm('  CoVEr  '),'cover');
assert.deepEqual([...plan(progress([]))].sort(),['attend','complete','cover','involve','personality','revolution','suitable']);
assert.equal(day('2026-12-20T16:00:00Z')-day('2026-12-20T15:59:59Z'),1);
for(const [a,b,n] of [['kover','cover',1],['invove','involve',1],['atttend','attend',1],['complit','complete',2],['','cover',5]]){
 const pairs=diff(a,b);assert.equal(pairs.filter(([x,y])=>x!==y).length,n);
 assert.equal(pairs.map(x=>x[0]).join(''),a);assert.equal(pairs.map(x=>x[1]).join(''),b);
}
const days=[0,0,1,3,7,14];
const at=n=>new Date(Date.UTC(2026,11,20+n)).toISOString();
let practice=days.map((d,i)=>({word:'cover',first:i?'cover':'kover',at:at(d)}));
const track=i=>progress([{practices:practice.slice(0,i+1)}],day(at(days[i])))[0];
assert.ok(track(1).weak);assert.equal(track(1).streak,0);assert.equal(track(2).streak,1);
assert.equal(track(3).streak,2);assert.equal(track(4).streak,3);assert.equal(track(4).weak,false);
assert.equal(track(5).due,null);
for(const [i,d] of [[1,1],[2,3],[3,7],[4,14]])assert.equal(track(i).due,day(at(d)));
const root={set innerHTML(v){this.html=v;this.nodes={}},querySelector(sel){
 const id=sel.slice(1);if(!this.html.includes('id="'+id+'"')&&sel!=='[data-sync]')return null;
 return this.nodes[sel]??={textContent:'',value:'',focus(){},append(){}};
}};
const student={role:'student',studentId:'s',familyId:'f',uid:'u'};
const mountStudent=()=>mount({root,member:student,cloud:[],send:async r=>{calls.push(r);if(calls.length===1)throw Error('offline')}});
const hit=id=>root.querySelector('#wd-'+id).onclick();
const type=value=>{root.querySelector('#wd-answer').value=value;root.querySelector('#wd-form').onsubmit({preventDefault(){}})};
(async()=>{
 let unmount=mountStudent();hit('start');assert.equal(saved.size,0);
 const first=spoken.at(-1).text;assert.ok(names.includes(first));assert.ok(!root.html.includes('>'+first+'<'));
 assert.equal(spoken.at(-1).lang,'en-AU');
 hit('voice');assert.equal(spoken.at(-1).lang,'en-GB');assert.equal(spoken.at(-1).text,first);
 spoken.at(-1).onstart();spoken.at(-1).onend();assert.match(root.querySelector('#wd-status').textContent,/已播放 · 英式英语/);
 hit('slow');assert.ok(spoken.at(-1).rate<0.9);hit('sentence');assert.match(spoken.at(-1).text,new RegExp(first,'i'));
 type('测试');assert.equal(calls.length,0);type('xx');assert.match(root.html,/<mark>/);
 hit('next');assert.ok(!root.html.includes('>'+first+'<'));type(first);assert.match(root.html,/订正成功/);hit('next');
 unmount();unmount=mountStudent();assert.match(root.html,/继续听写/);hit('resume-0');
 for(let i=1;i<7;i++){const w=spoken.at(-1).text;type(w.toUpperCase());hit('next')}
 assert.match(root.html,/首答正确 6 \/ 7/);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls.length,1);assert.ok(isWord(calls[0]));assert.equal(calls[0].practices[0].first,'xx');
 assert.equal(calls[0].status,'dictation');assert.ok(!calls[0].recordings.length);
 unmount();unmount=mountStudent();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls[0].id,calls[1].id);assert.match(root.html,/只练错词 · 1 词/);assert.match(root.html,/今天的 7 个词/);
 hit('weak');assert.equal(spoken.at(-1).text,first);hit('show');hit('next');type(first);hit('next');
 assert.match(root.html,/首答正确 0 \/ 1/);unmount();
 const parent={...student,role:'parent',uid:'parent'};
 mount({root,member:parent,cloud:[calls[0]]});assert.ok(!root.html.includes('id="wd-start"'));assert.match(root.html,/首答正确 6 \/ 7/);assert.match(root.html,/xx → 已订正/);
 assert.ok(!root.html.includes('id="wd-all"'));
 for(const page of ['student.html','parent.html','family-test.html']){
  assert.ok(read(page).includes("r.article!=='dictation-v1'"));
  assert.ok(read(page).includes('data-words'));
 }
 if(process.env.AEAS_TEST_CONTRACT){
  const {LearningService,MemoryStore}=await import(process.env.AEAS_TEST_CONTRACT);
  const service=new LearningService({store:new MemoryStore(),audio:{},now:Date.now,bootstrapEmails:['parent@example.com'],verifyGoogle:async()=>({sub:'demo',email:'parent@example.com',name:'parent',email_verified:true})});
  const mom=await service.login('demo'),pair=await service.code(mom.member,'student'),child=await service.redeem(pair.code);
  const data=structuredClone(calls[0]),body={data,baseRevision:0,mutationId:data.id};
  await service.save(child.member,data.id,body);await service.save(child.member,data.id,body);
  const list=await service.list(mom.member);assert.equal(list.records.length,1);assert.equal(list.records[0].practices[0].first,'xx');
  assert.equal(list.statistics.checkinDays,0);assert.equal(list.statistics.readingCount,0);
  console.log('Test family sync passed using in-memory service: one idempotent dictation, no reading check-in.');
 }
 console.log('Word tests passed: speech, correction, delayed reviews, session restore, retry, parent report, isolated reading stats.');
})().catch(e=>{console.error(e);process.exitCode=1});
