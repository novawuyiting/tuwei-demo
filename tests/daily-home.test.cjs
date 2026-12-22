const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const store=new Map();
const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const ctx=vm.createContext({
  document:{getElementById:()=>({}),querySelectorAll:()=>[]},indexedDB:{open:()=>({})},
  location:{hash:'',pathname:'/',search:''},sessionStorage:storage,localStorage:storage,
  history:{pushState(){}},scrollTo(){},console
});
ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
for(const f of ['reading-streak.js','home-data.js','cefrj.js','word-context.js','dictation.js'])run(read(f));
const script=read('home.js');
run(script.slice(0,script.lastIndexOf('(async()=>')));
const m={role:'student',uid:'u',studentId:'s',familyId:'f',name:'学生'};
const suffix=JSON.stringify(['f','s','u']);
ctx.testUser={member:m,studentName:'学生'};
run('identity=testUser');
const now='2026-12-21T15:59:59Z',tomorrow='2026-12-21T16:00:00Z';
const home=(t=now)=>run('home("'+t+'")');
const view=(t=now)=>run('taskState("'+t+'")');
const readDone={id:'r',article:ctx.AEAS_LESSONS[3].id,status:'finished',completedAt:now,recordings:[{id:'test'}]};
const words={id:'w',status:'dictation',article:'dictation-v1',completedAt:now,
 practices:ctx.Dictation.names.slice(0,7).map(word=>({daily:true,word,first:word,at:now,meaning:{ok:true},cloze:{ok:true}}))};
ctx.readDone=readDone;ctx.wordsDone=words;
assert.ok(home().includes('学习连胜日历'));
assert.ok(home().includes('今天，扬帆出发'));
assert.equal(view().reading,13);
assert.equal(view().count,0);
assert.ok(!home().includes('data-article='));
assert.equal(run('library()').match(/data-article=/g).length,16);
run("records=[{...readDone,sample:true},{...readDone,status:'draft'}];wordRecords=[{...wordsDone,sample:true},{...wordsDone,practices:wordsDone.practices.map(a=>({...a,daily:false}))}]");
assert.equal(view().count,0);
assert.equal(view().reading,3);
assert.ok(home().includes('继续阅读'));
store.set('aeas-words-v1:'+suffix,JSON.stringify({pending:[],drafts:{daily:{created:now,stage:'meaning',cursor:2,answers:words.practices}}}));
assert.ok(home().includes('✓ 听写'));assert.ok(home().includes('翻译 2/7'));
assert.equal(view().count,0);
assert.equal(view().learning.days.size,0);
store.set('aeas-words-v1:'+suffix,JSON.stringify({pending:[words]}));
assert.equal(view().learning.current,1);
assert.equal(view().learning.done,true);
assert.match(home(),/12月21日 今天 已打卡 · 单词/);
assert.match(home(),/rs-date rs-done rs-words/);
assert.match(home(),/继续阅读/);
assert.doesNotMatch(home(),/✓ 书本章/);
assert.equal(view().count,1);
assert.equal(view().activity.done,false);
assert.ok(home().includes('✓ 帆船章'));
store.set('aeas-last-read:'+suffix,JSON.stringify(readDone));
assert.equal(view().count,2);assert.equal(view().reading,3);
assert.equal(view().learning.days.size,1);
assert.match(home(),/rs-date rs-done rs-both/);
assert.match(home(),/今天 已打卡 · 阅读和单词都完成/);
assert.ok(home().includes('今日满载'));assert.ok(home().includes('本机已完成'));
assert.equal(view(tomorrow).count,0);
assert.equal(view(tomorrow).words.done,false);
assert.equal(view(tomorrow).learning.done,false);
assert.equal(view(tomorrow).learning.current,1);
m.role='parent';assert.equal(view().learning.days.size,0);assert.equal(view().count,0);assert.ok(!home().includes('开始练习'));
run('records=[readDone,readDone];wordRecords=[wordsDone,wordsDone]');
assert.equal(view().count,2);assert.equal(view().activity.current,1);
assert.ok(home().includes('查看单词记录'));assert.ok(!home().includes('等待同步'));
assert.equal(view(tomorrow).count,0);
assert.equal(view(tomorrow).activity.current,1);
run('wordRecords=[]');
assert.equal(view().count,1);
assert.equal(view().activity.done,true);
assert.ok(home().includes('✓ 书本章'));
assert.match(home(),/今天 已打卡 · 阅读"/);
run(`wordRecords=[{...wordsDone,completedAt:'2026-12-21T16:00:00Z'},
    {...wordsDone,completedAt:'2026-12-21T16:00:00Z'},
    {...wordsDone,completedAt:'2026-12-19T16:00:00Z'},
    {...wordsDone,completedAt:'2026-11-30T02:00:00Z'},
    {...wordsDone,completedAt:'2026-12-18T16:00:00Z',practices:wordsDone.practices.slice(1)}]`);
assert.equal(view(now).learning.days.size,3);
assert.equal(view(tomorrow).learning.current,3);
assert.equal(view(tomorrow).learning.best,3);
assert.equal(view(tomorrow).activity.done,false);
assert.equal(view(tomorrow).count,1);
assert.match(home(tomorrow),/12月22日 今天 已打卡 · 单词/);
assert.doesNotMatch(home(tomorrow),/今天已完成阅读/);
assert.match(home(tomorrow),/打卡 3 天/);
assert.match(ctx.ReadingStreak.calendar(view(tomorrow).learning,-1),/11月30日 已打卡 · 单词/);
m.role='student';
assert.match(home(tomorrow),/开始阅读/);
for(const route of ['reading','journal','words','home']){
 ctx.location.hash='#'+route;
 assert.equal(run('route()'),route);
}
for(const file of ['student.html','parent.html','family-test.html']){
 const html=read(file);
 assert.ok(html.includes('id="portalHome"'));
 assert.ok(html.includes('readingReceipt(target)'));
 assert.ok(html.includes("window.location.href='./?v=24'"));
}
console.log('Homepage passed: task states, resume, stamps, local pending vs synced, family permissions, Beijing midnight, calendar, and navigation.');
