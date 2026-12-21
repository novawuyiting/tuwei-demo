const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const src=read('home.js');
const lessons=JSON.parse(read('home-data.js').split('=').slice(1).join('=').trim().slice(0,-1));
const order=s=>s.match(/function readingOrder\(catalog, history\)\{[\s\S]*?\n\}/)[0];
for(const f of ['parent.html','student.html','family-test.html','home-demo.html']){
 assert.equal(order(read(f)),order(src));
}
const ctx=vm.createContext({window:{AEAS_LESSONS:lessons},document:{getElementById:()=>({})},indexedDB:{open:()=>({})}});
const run=s=>vm.runInContext(s,ctx);
run(read('reading-streak.js'));run(read('dictation.js'));
run(src.slice(0,src.lastIndexOf('(async()=>')));
const ids=()=>Array.from(run('library()').matchAll(/data-article="(\d+)"/g),m=>+m[1]);
const row=(i,status='finished',month=1,extra={})=>({article:lessons[i].id,status,created:'2026-'+String(month).padStart(2,'0')+'-01T00:00:00Z',...extra});
const rows=[...Array.from({length:19},()=>row(0)),row(1,'finished',3),row(2),row(3,'draft',4,{activeSeconds:30}),row(4,'draft',6,{answers:[0]}),row(5,'draft'),row(6,'finished',7,{sample:true}),row(0,'draft',9,{marks:{a:{}}})];
ctx.rows=rows;ctx.location={};
for(const role of ['student','parent']){
 run('identity={member:{role:"'+role+'"}};records=[];filter="all"');
 assert.deepEqual(ids().slice(0,3),[13,14,15]);
 assert.match(run('home()'),/阅读打卡日历/);
 assert.ok(run('home()').includes('data-daily-index="13"'));
 run('records=rows');
 assert.equal(ids().length,16);
 if(role==='student'){
  for(const [i,key] of [[0,'start'],[3,'article'],[13,'start']]){
   run('openLesson('+i+')');
   const url=new URL(ctx.location.href,'https://example.invalid/');
   assert.equal(url.pathname,'/student.html');
   assert.ok(url.searchParams.has('v'));
   assert.equal(url.searchParams.get(key),lessons[i].id);
  }
 }
 assert.deepEqual(ids().slice(-5),[4,3,2,1,0]);
 assert.match(run('library()'),/已完成 19 次/);
 assert.match(run('stats()'),/3<small[^>]*> \/ 16/);
 run("filter='draft'");assert.deepEqual(ids(),[4,3]);
 run("filter='new'");assert.ok(ids().includes(5)&&ids().includes(6));
 run("filter='done'");assert.deepEqual(ids(),[2,1,0]);
 run("filter='all';records=[...rows.slice(0,1),...rows.slice(-1)]");
 assert.match(run('library()'),/已完成 1 次/);
 assert.doesNotMatch(run('library()'),/已完成 2 次/);
 run('selected=0;attempt=0;tab="overview"');assert.match(run('detail()'),/A Different Kind of School Club/);
}
ctx.all=lessons.map((_,i)=>row(i,'finished',i===5?1:2));
run('records=all');assert.equal(ids()[0],5);
assert.deepEqual(lessons.map(l=>l.id),JSON.parse(read('home-data.js').split('=').slice(1).join('=').trim().slice(0,-1)).map(l=>l.id));
console.log('Reading order passed: both roles, stable links, unfinished and blank records, counts, filters and review priority.');
const reader=read('student.html').split('<script>')[1].split('</script>')[0];
const local=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){},getElementById:()=>({})},setInterval(){},crypto:require('node:crypto').webcrypto});
vm.runInContext(read('reading-streak.js'),local);
vm.runInContext(reader.slice(0,reader.lastIndexOf('\n(async()=>')),local);
local.rows=rows.map(r=>({...r,recordings:r.status==='finished'?[{id:'clip'}]:[]}));
const localIds=vm.runInContext('records=rows;localOrder().map(a=>a.lesson.id)',local);
run('records=rows');assert.deepEqual(Array.from(localIds),ids().map(i=>lessons[i].id));
console.log('Local and signed-in order agree for matching activity.');
