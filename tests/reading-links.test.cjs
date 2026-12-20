const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('student.html');
const script=html.split('<script>')[1].split('</script>')[0];
const sync=html.split('<script type="module">')[1].split('</script>')[0];
const boot=script.lastIndexOf('\n(async()=>');
const lessons=JSON.parse(read('home-data.js').split('=').slice(1).join('=').trim().slice(0,-1));
const elements=new Map();
const node=()=>({hidden:false,textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}},
  querySelectorAll:()=>[],querySelector:sel=>sel==='.rs-calendar'?{}:null,scrollIntoView(){},contains(){return false}});
const get=id=>{if(!elements.has(id))elements.set(id,node());return elements.get(id)};
const document={body:node(),getElementById:get,querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}};
const ctx=vm.createContext({document,URL,URLSearchParams,AbortSignal,structuredClone,console,crypto:require('node:crypto').webcrypto,
  setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},scrollTo(){},getSelection(){},navigator:{},
  history:{replaceState(_s,_t,url){ctx.location=url}},AEAS_CLOUD_CONFIG:{studentEntry:true,apiUrl:'https://example.invalid'}});
ctx.window=ctx;
const run=src=>vm.runInContext(src,ctx);
run(read('reading-streak.js'));
run(script.slice(0,boot));
run('openDb=async()=>({});transact=async mode=>{if(mode!=="readonly")throw Error("unexpected write");return initialRows.slice()}');
const view=async search=>{
 ctx.location=new URL('https://example.invalid/student.html'+search);
 get('familyPanel').hidden=false;
 await run(script.slice(boot));
};
(async()=>{
 for(const l of lessons){
  const prior={id:'original',article:l.id,status:'finished',recordings:[{id:'audio'}],created:'2026-12-02T01:00:00Z'};
  ctx.initialRows=[prior];
  await view('?v=19&start='+l.id);
  assert.equal(get('familyPanel').hidden,true);
  assert.equal(run('stage'),'read');
  assert.ok(get('main').innerHTML.includes('<h1>'+l.title+'</h1>'));
  assert.ok(get('main').innerHTML.includes('id="passage"'));
  assert.equal(ctx.location.searchParams.get('article'),l.id);
  assert.ok(!ctx.location.searchParams.has('start'));
  assert.equal(ctx.location.searchParams.get('v'),'19');
  await run('session.activeSeconds=15;persist()');
  assert.equal(run('records.length'),1,'passive views must not create a draft');
  assert.equal(prior.recordings[0].id,'audio');
  await view(ctx.location.search);
  assert.equal(run('ARTICLE.id'),l.id);
  assert.equal(run('session.status'),'draft');
  assert.notEqual(run('session.id'),prior.id);
  assert.equal(run('records.length'),1);
 }
 const draft=run('makeSession()');
 draft.translations.push({text:'saved'});
 ctx.initialRows.push(draft);
 await view('?article='+draft.article);
 assert.equal(run('session.id'),draft.id);
 await view('?start='+draft.article);
 assert.notEqual(run('session.id'),draft.id);
 assert.equal(draft.translations.length,1);
 const member={uid:'one',role:'student',familyId:'one',studentId:'one'};
 ctx.identityStub={member};
 ctx.fetch=async url=>({ok:true,json:async()=>url.endsWith('/records')?{records:ctx.initialRows}:ctx.identityStub});
 // Use the real family renderer with an in-memory signed-in account.
 const mocked=sync.slice(0,sync.indexOf('const db=await'))+
  'async function store(name){return name==="settings"?identityStub:[]}\n'+sync.slice(sync.indexOf('const keyFor='));
 await run('(async()=>{'+mocked+'})()');
 assert.equal(get('familyPanel').hidden,true,'cloud refresh must not open history over the article');
 assert.equal(run('session._cloudBinding.uid'),member.uid);
 get('readingFamily').onclick();
 assert.equal(get('familyPanel').hidden,false);
 assert.ok(get('familyPanel').innerHTML.includes('查看原文'));
 get('closeFamily').onclick();
 assert.equal(get('familyPanel').hidden,true);
 run('navigate("home")');
 assert.equal(ctx.location.searchParams.has('article'),false);
 await run('(async()=>{'+mocked+'})()');
 assert.equal(get('familyPanel').hidden,false,'explicit family entry remains accessible');
 console.log('Reader links passed for all 16 lessons, reload, passive views, draft resume, family panel and sync.');
})().catch(e=>{console.error(e);process.exitCode=1});
