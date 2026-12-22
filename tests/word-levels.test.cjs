const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const saved=new Map(),spoken=[],calls=[];
let held,press;
const ctx=vm.createContext({setTimeout:fn=>{held=fn;return 1},clearTimeout:()=>{held=null},crypto:require('node:crypto').webcrypto,console,
  addEventListener(){},removeEventListener(){},localStorage:{getItem:key=>saved.get(key)||null,setItem:(k,v)=>saved.set(k,v)},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
  speechSynthesis:{resume(){},cancel(){},getVoices:()=>[{lang:'en-AU',localService:true},{lang:'en-GB',localService:true}],speak:u=>spoken.push(u)},
  document:{createElement:()=>({}),addEventListener(k,f){if(k==='keydown')press=f},removeEventListener(k,f){if(press===f)press=null}}});
ctx.window=ctx;
for(const file of ['cefrj.js','word-context.js','cloze.js','dictation.js'])vm.runInContext(read(file),ctx);
const {mount,progress,names,norm,banks,meta,contexts,accepted,prompt,keyboard,answerInfo}=ctx.Dictation;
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
const blank=w=>ctx.WordCloze[w][0];
assert.equal(Object.keys(ctx.WordCloze).length,319);
for(const w of new Set(Object.values(contexts).flat())){
  const [en,zh,...others]=ctx.WordCloze[w];
  assert.equal(en.split('_____').length,2,w);
  assert.match(zh,/^[^\[\]]*\[[^\[\]]+\][^\[\]]*$/,w);
  assert.equal(others.length,3);
  assert.equal(new Set([w,...others].map(norm)).size,4);
  for(const opt of others){
    assert.ok(!accepted(w,opt,meta.get(w).level));
    assert.ok(!new RegExp('\\b'+opt+'\\b','i').test(en),w+' '+opt);
  }
}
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
  const options=()=>opt().map((x,i)=>{
    assert.ok(x.startsWith('<b>'+'ABCD'[i]+'</b> '));
    return x.split(' ')[1];
  });
  assert.equal(options().length,4);
  assert.ok(options().includes(item));
  assert.ok(!root.querySelector('#wd-answer'));
  const hint=root.querySelector('#wd-zh'),line=root.querySelector('#wd-cloze');
  assert.match(root.html,/id="wd-zh"[^>]*hidden><\/div>/);
  line.onpointerdown({button:0,clientX:1,clientY:1});
  line.onpointermove({clientX:1,clientY:45});assert.equal(held,null);
  line.onpointerdown({button:0,clientX:1,clientY:1});held();line.onpointerup();
  assert.equal(hint.textContent,ctx.WordCloze[item][1].replace(/\[.*?\]/,'_____'));
  hit('hint');assert.ok(hint.hidden);
  hit('hint');assert.ok(!hint.hidden);
  if(miss){hit('option-'+options().findIndex(x=>x!==item));assert.equal(press,null);hit('next')}
  press({key:'abcd'[options().indexOf(item)],preventDefault(){}});
  assert.equal(press,null);
  assert.ok(root.html.includes(ctx.WordCloze[item][1].replace('[','<strong>').replace(']','</strong>')));
  hit('next');
  return item;
}
function listen(n,b){
  const batch=[];
  for(let i=0;i<n;i++){
    const w=spoken.at(-1).text;
    assert.ok(contexts[b||meta.get(w).level].includes(w),w);
    batch.push(w);type(w);hit('next');
  }
  return batch;
}
(async()=>{
  // An interrupted classroom set from v22 must still be resumable.
  const key='aeas-words-v1:'+JSON.stringify(['f','s','u']);
  const draft=order=>({order,answers:[],created:new Date().toISOString(),stage:'listen',triple:true});
  saved.set(key,JSON.stringify({pending:[],drafts:{class:draft(names.slice(7))}}));
  let close=start();
  assert.doesNotMatch(root.html,/wd-bank-|wd-banks|选择词库|第一组|第二组|\b[AB][12]\b/);
  assert.ok(root.html.includes('单词航海图'));
  hit('land-3');
  assert.ok(root.querySelector('#wd-port-log').innerHTML.includes('极光港的航海日志'));
  hit('port-1');
  assert.ok(root.querySelector('#wd-port-log').innerHTML.includes('椰林岛的航海日志'));
  hit('resume-0');
  const batch=listen(8,'class');
  assert.deepEqual(batch.slice().sort(),[...names.slice(7)].sort());
  assert.equal(calls.length,0);
  const translated=[meaning(true)];
  hit('pause');close();close=start();
  assert.ok(root.html.includes('继续翻译'));
  const before=JSON.stringify([...saved]);
  hit('preview');
  const preview=listen(3);
  for(let i=0;i<3;i++)meaning(false);
  for(let i=0;i<3;i++)fill(preview,'class',false);
  assert.equal(JSON.stringify([...saved]),before);assert.equal(calls.length,0);
  hit('done');hit('resume-0');
  for(let i=1;i<8;i++)translated.push(meaning(false));
  assert.deepEqual(translated.sort(),batch.slice().sort());
  const filled=[fill(batch,'class',true)];
  hit('pause');hit('resume-0');
  for(let i=1;i<8;i++)filled.push(fill(batch,'class',false));
  assert.deepEqual(filled.sort(),batch.slice().sort());
  await tick();assert.equal(calls.length,1);
  assert.ok(root.html.includes('听写 首答正确 8 / 8　翻译 7 / 8　填空 7 / 8'));
  assert.ok(root.html.includes('本轮新收集 <b>8</b> 个词'));
  assert.equal(ctx.Dictation.memory(cloud).learned.length,0);
  hit('done');
  for(const b of Object.keys(counts)){
    close();
    saved.set(key,JSON.stringify({pending:[],drafts:{[b]:draft(contexts[b].slice(0,7))}}));
    close=start();hit('resume-0');
    const words=listen(7,b);
    for(let i=0;i<7;i++)meaning(false);
    for(let i=0;i<7;i++)fill(words,b,false);
    await tick();assert.ok(calls.at(-1).practices.every(a=>a.bank===b&&a.cloze.ok&&a.meaning.ok));
    hit('done');
    assert.ok(root.html.includes('巩固中'));
    hit('start');hit('pause');
  }
  assert.equal(calls.length,5);
  close();close=mount({root,member:student,cloud,send:async r=>calls.push(r),task:true});
  const todayDraft=()=>JSON.parse(saved.get(key)).drafts.daily;
  const order=todayDraft().order;
  assert.equal(order.length,7);
  assert.equal(new Set(order).size,7);
  const first=spoken.at(-1).text;
  hit('pause');close();close=start();hit('daily');
  assert.deepEqual(todayDraft().order,order);
  assert.equal(first,spoken.at(-1).text);
  type(first);hit('next');hit('pause');close();close=start();hit('daily');
  const todayList=[first,...listen(6)];
  assert.deepEqual(todayList,order);
  for(let i=0;i<7;i++)meaning(false);
  for(let i=0;i<7;i++)fill(todayList,undefined,false);
  await tick();assert.equal(calls.length,6);
  assert.ok(ctx.Dictation.isDaily(calls[5]));
  hit('done');
  assert.ok(root.html.includes('今天的 7 个词练完了'));
  assert.ok(!root.html.includes('id="wd-daily"'));
  assert.match(root.html,/今天练了 <b>\d+<\/b> 词 · 累计练过/);
  assert.match(root.querySelector('#wd-port-log').innerHTML,/这一站练过/);
  assert.match(root.querySelector('#wd-port-log').innerHTML,/订正也算/);
  assert.match(root.html,/已收集 \/ 远航目标/);
  assert.match(root.querySelector('[data-sync]').textContent,/已同步/);
  const original=JSON.stringify([cloud,[...saved]]);
  hit('replay');
  for(let i=0;i<7;i++)fill(todayList,undefined,i===0);
  assert.ok(root.html.includes('首答正确 6 / 7 · 原有成绩不变'));
  assert.equal(JSON.stringify([cloud,[...saved]]),original);
  hit('done');hit('recap');hit('done');
  close();let returned=false;
  close=mount({root,member:student,cloud,task:true,goHome:()=>{returned=true}});
  hit('home');assert.ok(returned);
  assert.equal(calls.length,6);
  close();mount({root,cloud,member:{...student,role:'parent'}});
  assert.ok(!root.html.includes('id="wd-daily"'));
  assert.ok(root.html.includes('翻译 7 / 8'));
  assert.ok(root.html.includes('1,133'));
  assert.ok(root.html.includes('6,867'));
  assert.ok(root.html.includes('填空 7 / 7'));
  if(process.env.AEAS_TEST_CONTRACT){
    const {LearningService,MemoryStore}=await import(process.env.AEAS_TEST_CONTRACT);
    const service=new LearningService({store:new MemoryStore(),audio:{},now:Date.now,bootstrapEmails:['parent@example.com'],verifyGoogle:async()=>({sub:'demo',email:'parent@example.com',name:'parent',email_verified:true})});
    const mom=await service.login('demo'),pair=await service.code(mom.member,'student'),child=await service.redeem(pair.code);
    for(const item of calls){
      const data=structuredClone(item);
      await service.save(child.member,data.id,{data,baseRevision:0,mutationId:data.id});
    }
    const list=await service.list(mom.member);
    assert.equal(list.records.length,6);assert.ok(list.records.some(ctx.Dictation.isDaily));assert.equal(list.statistics.checkinDays,0);
    assert.ok(list.records.find(r=>r.practices[0].bank==='class').practices.some(a=>ctx.WordCloze[a.word].slice(2).includes(a.cloze.first)&&!a.cloze.ok));
  }
  console.log('Passed all CEFR-J entries, variants, 3-stage classroom and four levels, paused sessions, preview isolation, family history.');
})().catch(e=>{console.error(e);process.exitCode=1});
