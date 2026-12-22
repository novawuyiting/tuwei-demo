const API='https://aeas-sync-69482544667.us-central1.run.app',lessons=window.AEAS_LESSONS,app=document.getElementById('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let identity=null,records=[],page='home',selected=0,attempt=0,tab='overview',filter='all',error='',urls=[];
let db,wordRecords=[],closeDictation=null;
function route(){
 return ({'#words':'words','#reading':'reading','#journal':'journal'})[window.location?.hash]||'home';
}
page=route();
if(page==='journal')filter='done';
function choosePage(next,task=false){
 page=next;
 filter=page==='journal'?'done':'all';
 if(route()!==next)history.pushState(null,'',next==='home'?location.pathname+location.search:'#'+next);
 render(task);scrollTo(0,0);
}
window.addEventListener?.('hashchange',()=>{page=route();filter=page==='journal'?'done':'all';render();scrollTo(0,0)});

const ready=new Promise((resolve,reject)=>{const r=indexedDB.open('aeas-family-sync',1);r.onupgradeneeded=()=>{r.result.createObjectStore('settings');r.result.createObjectStore('jobs',{keyPath:'key'})};r.onsuccess=()=>{db=r.result;resolve()};r.onerror=()=>reject(r.error)});
async function setting(action,value){await ready;return new Promise((resolve,reject)=>{const tx=db.transaction('settings',action==='get'?'readonly':'readwrite'),s=tx.objectStore('settings'),r=action==='get'?s.get('identity'):action==='delete'?s.delete('identity'):s.put(value,'identity');let result;r.onsuccess=()=>result=r.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error)})}
async function api(path,{data,auth=true,media=false,method}={}){const r=await fetch(API+path,{method:method||(data?'POST':'GET'),headers:{...(auth?{Authorization:'Bearer '+identity?.token}:{}),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(30000)});if(!r.ok){let message;try{message=(await r.json()).error}catch{}const e=Error(message||'连接失败，请重试');e.status=r.status;throw e}return media?r.blob():r.json()}
const time=s=>s?new Date(s).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'未完成';
const streak=window.ReadingStreak;
// Keep source indices stable for links, parent details and previous records.
function readingOrder(catalog, history){
 const focus=['window-wave-v1','irish-flag-v1','midnight-piano-v1'];
 return catalog.map((lesson,index)=>{
  const {finished,drafts}=history(index,lesson);
  const group=finished.length?2:drafts.length?1:0;
  const latest=rows=>rows.reduce((t,r)=>Math.max(t,Date.parse(r.completedAt||r.created)||0),0);
  const priority=focus.indexOf(lesson.id);
  return {index,lesson,group,count:finished.length,
   tie:group===2?latest(finished):group===1?-latest(drafts):priority<0?focus.length:priority};
 }).sort((a,b)=>a.group-b.group||a.count-b.count||a.tie-b.tie||a.index-b.index);
}
function practiceStarted(r){
 return !!(r.recordings?.length||Object.keys(r.marks||{}).length||r.listens?.length||
  r.translations?.length||r.practices?.length||r.activeSeconds>0||Number.isInteger(r.answer)||
  r.answers?.some(Number.isInteger)||Object.values(r.paragraphNotes||{}).some(note=>String(note).trim()));
}
const own=i=>records.filter(r=>!r.sample&&r.article===lessons[i].id&&(r.status==='finished'||practiceStarted(r))).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
const state=i=>own(i).some(r=>r.status==='finished')?'done':own(i).length?'draft':'new';
const stateLabel=i=>({done:'已完成',draft:'进行中',new:'未开始'}[state(i)]);
const isParent=()=>identity?.member.role==='parent';
function toast(s){document.getElementById('toast').textContent=s;setTimeout(()=>document.getElementById('toast').textContent='',4500)}
let lastRefresh=0;
async function refresh(){const account=identity,request=++lastRefresh,from=page;
 try{const all=(await api('/records')).records;
 if(identity!==account||request!==lastRefresh)return;
 wordRecords=all.filter(window.Dictation.isWord);
 records=all.filter(r=>!window.Dictation.isWord(r));error=''}catch(e){if(identity!==account||request!==lastRefresh)return;error=e.message;if(e.status===401){identity=null;records=[];wordRecords=[];await setting('delete')}}if(!identity||from===page)render()}
function readingList(){
 return readingOrder(lessons,i=>{
  const rows=own(i);
  return {finished:rows.filter(r=>r.status==='finished'),drafts:rows.filter(r=>r.status==='draft')};
 });
}
function nav(){
 const selected=page==='detail'?'reading':page;
 const link=(key,id,label,short=label)=>`<button id="${id}" aria-label="${label}" ${selected===key?'class="selected" aria-current="page"' :''}><span class="nav-full">${label}</span><span class="nav-short">${short}</span></button>`;
 return `<aside class="nav" aria-label="学习导航"><div class="profile row"><div class="avatar">${isParent()?'家':esc(identity.member.name?.slice(0,1)||'学')}</div><div><strong>${esc(identity.member.name)}</strong><span>${isParent()?'家长':'学生'} · ${esc(identity.studentName)}</span></div></div>
  ${link('home','todayNav','首页') }${link('reading','readingNav','阅读训练 ↗','阅读')}${link('words','wordsNav','单词训练 ↗','单词')}
  ${link('journal','journal','学习记录','记录')}${link('family','family','家庭与同步','家庭')}</aside>`;
}
// The reader and front page share a tab. A tiny receipt bridges the time until cloud sync.
function localReading(member,rows,now){
 if(member.role!=='student')return rows;
 try{
  const key='aeas-last-read:'+JSON.stringify([member.familyId,member.studentId,member.uid]);
  const item=JSON.parse(sessionStorage.getItem(key));
  if(!item||!lessons.some(l=>l.id===item.article)||!item.id)return rows;
  if(item.status==='finished'&&streak.summary([item],now).done&&!rows.some(r=>!r.sample&&r.id===item.id&&r.status==='finished')){
   return [{...item,localOnly:true},...rows.filter(r=>r.id!==item.id)];
  }
 }catch{}
 return rows;
}
function taskState(now=new Date()){
 const member=identity.member, local=localReading(member,records,now);
 const activity=streak.summary(local,now);
 const completed=local.find(r=>!r.sample&&r.status==='finished'&&window.Dictation.day(r.completedAt||r.created)===activity.today);
 const sorted=readingList();
 const chosen=lessons.findIndex(l=>l.id===completed?.article);
 const reading=chosen>=0?chosen:(sorted.find(x=>x.group===1)||sorted[0]).index;
 const words=window.Dictation.dailyStatus(member,wordRecords,activity.today);
 return {activity,learning:streak.learning(activity,words.days),reading,completed,words,count:Number(activity.done)+Number(words.done)};
}
function stamp(kind,done){
 const book=kind==='read';
 const picture=book?
  '<path d="M13 23Q22 21 32 27Q42 21 51 23V46Q42 44 32 49Q22 44 13 46ZM32 27V49M19 30L26 32M19 36L26 38M38 32L45 30M38 38L45 36"/>':
  '<path d="M32 14V41M29 17L15 38H29ZM36 22L48 38H36ZM12 42H52L45 50H20ZM33 15L44 18L33 21"/>';
 return `<div aria-hidden="true" class="td-stamp ${kind} ${done?'earned':''}"><svg viewBox="0 0 64 64">
   <circle cx="32" cy="32" r="29" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>
   <circle cx="32" cy="32" r="25" fill="currentColor" opacity=".1"/>
   <g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">${picture}</g>
   ${done?'<circle cx="50" cy="49" r="13" fill="#1b7159" stroke="white" stroke-width="2"/><path d="M44 49l4 4 8-9" stroke="white" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>':''}
 </svg></div>`;
}
function beacon(count){
 const stars=[[38,50],[81,18],[221,44],[266,22],[205,98],[37,101]];
 return `<svg class="td-beacon" viewBox="0 0 300 156" aria-hidden="true">
 <circle cx="156" cy="79" r="64" fill="#a2e5cf" opacity=".14"/>
 ${stars.map(([x,y],i)=>`<path transform="translate(${x} ${y}) scale(${i%2?1:.65})" d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z" fill="${count===2?'#ffdd86':'#cde9de'}"/>`).join('')}
 <path d="M151 47L12 16L12 76Z" fill="#ffdf81" opacity="${count?'.65':'.1'}"/>
 <path d="M165 47L292 15L292 77Z" fill="#ffdf81" opacity="${count===2?'.65':'.1'}"/>
 <path d="M0 142Q21 126 44 139T92 138T140 138T188 138T236 138T284 138L300 134V156H0Z" fill="#4c9b91"/>
 <path d="M66 143L79 130L99 128L119 116L186 112L225 128L241 143Z" fill="#91c7a1"/>
 <path d="M66 143L79 130L113 134L146 121L175 128L200 121L241 143Z" fill="#f8cd86"/>
 <path d="M128 127L142 57H172L184 127Z" fill="#fffae4"/><path d="M137 78H176L180 99H133Z" fill="#f37850"/>
 <path d="M150 127V115A7 7 0 0 1 164 115V127" fill="#22535a"/>
 <path d="M142 58V35H172V58Z" fill="#183f46"/><path d="M147 40H167V53H147Z" fill="${count?'#ffd469':'#b0d4c2'}"/>
 <path fill="#ff8256" d="M133 36L157 17L181 36ZM134 55H180V63H134Z"/>
 <path d="M157 19V3M101 132V94M210 130V87" stroke="#113e3d" stroke-width="3"/>
 <path d="M158 3L178 9L158 15Z" fill="#ffe19b"/>
 <path d="M102 93L123 100L102 108Z" fill="${count?'#ff865a':'#98bbaf'}"/>
 <path d="M211 87L235 94L211 103Z" fill="${count===2?'#ffdb70':'#98bbaf'}"/>
 <path d="M8 149Q25 140 40 147T72 147T104 147T136 147T168 147T200 147T232 147T264 147T296 147" stroke="#c1ebde" stroke-width="3" fill="none"/>
 </svg>`;
}
function home(now=new Date()){
 const {activity,learning,reading,completed,words,count}=taskState(now);
 const parent=isParent(), lesson=lessons[reading];
 const name=esc(identity.studentName||identity.member.name);
 const date=new Date(activity.today*86400000).toLocaleDateString('zh-CN',{timeZone:'UTC',month:'long',day:'numeric',weekday:'long'});
 const heading=['今天，扬帆出发！','再集一枚章，就到港啦！','两枚章集齐，顺利到港！'][count];
 const sub=['读一篇故事，练 7 个词。先选你喜欢的。',activity.done?'书本章到手，去收集帆船章吧。':'帆船章到手，去收集书本章吧。','灯塔亮了，明天再来探索吧。'][count];
 const readingStarted=state(reading)==='draft';
 const action=parent?'查看阅读记录':activity.done?'回看原文':readingStarted?'继续阅读':'开始阅读';
 const wordsAction=parent?'查看单词记录':words.done?'回顾今日单词':words.draft?'继续练习':'开始练习';
 const readingBadge=activity.done?'✓ 书本章':readingStarted?'进行中':'约 15 分钟';
 const wordBadge=words.done?'✓ 帆船章':words.draft?'进行中':'约 10 分钟';
 const wordSteps=['听写','翻译','填空'].map((s,i)=>`<span class="${i<words.steps?'td-checked':i===words.steps&&words.draft?'td-now':''}">${i<words.steps?'✓ ':''}${s}${i===words.steps&&words.draft?' '+words.cursor+'/7':''}</span>`).join('');
 return wrap(`<div class="td-page">
   <div class="row between td-top"><div><div class="eyebrow">${date}　·　北京时间</div><h1>${name}的今日航程</h1></div><button class="quiet" id="refresh">刷新进度</button></div>
   <section class="td-hero td-count-${count}" aria-label="今日集章">
     <div><div class="td-collect">${count===2?'★ 今日满载':'今日集章'}　${count} / 2</div>
       <h2>${heading}</h2><p>${parent?'阅读与单词各一枚章，完成后自动点亮。':sub}</p></div>
       ${beacon(count)}
   </section>
   <div class="td-tasks">
     <article class="td-task ${activity.done?'td-earned':''}">
       <div class="td-name">${stamp('read',activity.done)}<div><small>阅读训练</small><h2>读一篇故事</h2></div><span>${readingBadge}</span></div>
       <div class="td-info"><strong lang="en">${esc(lesson.title)}</strong><p>${activity.done?'今日阅读已打卡，连胜日历已点亮。':esc(lesson.description)}</p></div>
       <div class="td-act"><button class="${activity.done||parent?'':'primary'}" id="dailyReading" data-daily-index="${reading}">${action} →</button>
       <button class="quiet" id="allReading">全部文章</button></div>
     </article>
     <article class="td-task ${words.done?'td-earned':''}">
       <div class="td-name">${stamp('words',words.done)}<div><small>单词训练</small><h2>每日 7 词</h2></div><span>${wordBadge}</span></div>
       <div class="td-info"><div class="td-steps">${wordSteps}</div><p>${words.done?'三轮都完成了，航海日志已更新。':words.draft?'已保存在本机，接着上次继续。':'同一组词，换个顺序练三轮。'}</p></div>
       <div class="td-act"><button class="${words.done||parent?'':'primary'}" id="dailyWords">${wordsAction} →</button>
       <button class="quiet" id="wordMap">航海图</button></div>
     </article>
   </div>
   ${words.pending||completed?.localOnly?'<p class="td-sync" role="status">本机已完成，等待同步到家长端。</p>':''}
   <div class="td-cal-title"><h2>学习连胜日历</h2><span>完成任一项，点亮今天</span></div>
   <div class="reading-streak" id="readingStreak" role="region" aria-label="学习打卡日历">${streak.panel(learning,parent)}</div>
 </div>`);
}

function wrap(body){return `<div class="shell">${error?`<p class="notice" role="alert">${esc(error)} <button id="retry">重试连接</button></p>`:''}<div class="layout">${nav()}<section>${body}</section></div></div>`}
function stats({days}=streak.summary(records)){const rows=records.filter(r=>r.status==='finished'&&!r.sample),articles=new Set(rows.map(r=>r.article));return `<div class="stats"><div class="stat"><b>${articles.size}<small style="font-size:13px"> / ${lessons.length}</small></b><span>已读不同文章</span></div><div class="stat"><b>${days.size}</b><span>累计打卡天数</span></div><div class="stat"><b>${rows.length-articles.size}</b><span>重练次数</span></div></div>`}
function login(){return `<section class="login"><div class="intro"><div class="eyebrow">ONE SMALL STEP, EVERY DAY</div><h1>读一点新故事，<br>多一点新发现。</h1><p class="muted">从一篇文章开始。<br>学生在这里阅读与朗读，家长在这里看见每一次尝试。</p><div class="book" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="login-box"><h2>欢迎回来</h2><p class="muted">使用学习或家长账号，自动进入对应首页。</p>${error?`<p role="alert" class="notice">${esc(error)}</p>`:''}<form id="loginForm"><label>账号<input id="username" autocomplete="username" autocapitalize="none" required></label><label>密码<input id="password" type="password" autocomplete="current-password" required></label><button class="primary" id="loginButton">登录 →</button></form><p class="login-hint">账号由家庭管理员提供。<br><a href="parent.html">使用已有 Google 家长账号</a></p></div></section>`}
function library(){
 const sorted=readingList();
 return wrap(`<div class="row between"><h1>${page==='journal'?'阅读记录':'阅读训练'}</h1><button id="refresh">刷新进度</button></div>${stats()}<div class="row between"><h2>文章列表</h2><span class="muted">${lessons.length} 篇文章</span></div><div class="filters">${[['all','全部'],['new','未开始'],['draft','进行中'],['done','已完成']].map(([v,n])=>`<button data-filter="${v}" class="${filter===v?'active':''}">${n}</button>`).join('')}</div><div class="cards">${sorted.map(({lesson:l,index:i,count})=>filter==='all'||state(i)===filter?`<article class="card"><div class="row between"><span class="card-number">READING ${String(i+1).padStart(2,'0')}</span><span class="tag ${state(i)}">${stateLabel(i)}</span></div><h3>${esc(l.title)}</h3><p class="muted">${esc(l.description)}</p><div class="row"><span class="tag">${esc(l.topic)}</span><span class="muted">约 15 分钟</span></div><div class="action"><span class="muted">${count?'已完成 '+count+' 次':state(i)==='draft'?'尚未完成':'还没读过'}</span><button class="${isParent()?'':'primary'}" data-article="${i}">${isParent()?'查看详情':state(i)==='draft'?'继续阅读':state(i)==='done'?'回看 / 重练':'开始阅读'} →</button></div></article>`:'').join('')}</div><p class="muted">录音云上传尚未接通，请保留原设备的本机音频。学习记录与录音分别同步。</p>`)}
function detail(){const l=lessons[selected],list=own(selected),r=list[attempt]||list[0];if(!r)return wrap(`<button class="quiet back" data-home>← 返回阅读训练</button><h1>${esc(l.title)}</h1><div class="panel"><h2>还没有这篇的云端记录</h2><p class="muted">开始练习或从原 iPad 补传后，可以在这里查看时间、录音状态和练习数据。</p></div>`);let body='';if(tab==='overview')body=`<div class="panel"><h3>本次练习</h3><dl class="facts"><div><dt>开始时间 · 北京时间</dt><dd>${esc(time(r.created))}</dd></div><div><dt>完成时间 · 北京时间</dt><dd>${esc(time(r.completedAt))}</dd></div><div><dt>状态</dt><dd>${r.status==='finished'?'已完成':'进行中'}</dd></div><div><dt>难度反馈</dt><dd>${esc(r.rating||'未反馈')}</dd></div><div><dt>学习用时</dt><dd>${Math.round((r.activeSeconds||0)/60)} 分钟</dd></div><div><dt>服务器接收时间</dt><dd>${esc(time(r.receivedAt))}</dd></div></dl>${r.status==='finished'&&!r.completedAt?'<p class="muted">旧记录缺少完成时间，归档日期按开始时间推定。</p>':''}</div>`;else if(tab==='audio')body=`<div class="panel"><h3>这次的朗读</h3>${(r.recordings||[]).map((a,i)=>`<div class="audio-row"><button class="play" data-play="${i}" ${r.audio?.[a.id]?.status==='synced'&&!r.audio?.[a.id]?.deleted?'':'disabled'} aria-label="播放第 ${i+1} 段">▶</button><div><h3>朗读片段 ${i+1}</h3><small>${Math.round(a.seconds||0)} 秒 · ${r.audio?.[a.id]?.deleted?'已删除':r.audio?.[a.id]?.status==='synced'?'已上传':'待上传，请保留本机音频'}</small></div></div><div id="player${i}"></div>`).join('')||'<p class="muted">暂无录音片段，学习记录已独立保存。</p>'}</div>`;else body=`<div class="panel"><h3>困难词标记</h3>${Object.entries(r.marks||{}).map(([w,v])=>`<p><span class="tag">${esc(w)} · ${esc(v.kind)}</span></p>`).join('')||'<p class="muted">暂无</p>'}<h3 style="margin-top:25px">查词与翻译</h3>${(r.translations||[]).map(t=>`<p class="muted">${esc(t.type)} · ${esc(t.text)} · ${esc(time(t.at))}</p>`).join('')||'<p class="muted">暂无</p>'}<h3 style="margin-top:25px">理解题与原文依据</h3>${l.questions.map((q,i)=>`<p>${esc(q.prompt)}</p><p class="muted">回答：${esc(q.options[r.answers?.[i]??(i===0?r.answer:undefined)]||'未作答')}</p><blockquote>${esc(l.paragraphs.flat()[r.evidenceAnswers?.[i]]||'未选择原文依据')}</blockquote>`).join('')}<h3 style="margin-top:25px">段落概括</h3>${Object.entries(r.paragraphNotes||{}).map(([i,n])=>`<p>第 ${Number(i)+1} 段：${esc(n)}</p>`).join('')||'<p class="muted">暂无</p>'}</div>`;return wrap(`<button class="quiet back" data-home>← 返回阅读训练</button><div class="detail-head"><div class="eyebrow">PARENT VIEW</div><h1>${esc(l.title)}</h1><p class="muted">${esc(l.description)}</p></div><label class="muted">查看哪一次练习 <select id="attempt">${list.map((a,i)=>`<option value="${i}" ${i===attempt?'selected':''}>${esc(time(a.created))} · ${a.status==='finished'?'已完成':'进行中'}</option>`).join('')}</select></label><div class="tabs" role="tablist">${[['overview','练习概览'],['audio','录音回听'],['practice','练习数据']].map(([v,n])=>`<button role="tab" aria-selected="${tab===v}" data-tab="${v}">${n}</button>`).join('')}</div>${body}`)}
function render(task=false){
 if(closeDictation){closeDictation();closeDictation=null}
 for(const u of urls)URL.revokeObjectURL(u);urls=[];document.getElementById('headerUser').innerHTML=identity?`<span class="tag">${isParent()?'家长':'学生'}</span><span class="muted">${esc(identity.member.name)}</span><button class="quiet" id="logout">退出登录</button>`:'<span class="muted">每天一点新发现</span>';app.innerHTML=identity?(page==='words'?wrap('<div id="word-trainer"></div>'):page==='home'?home():page==='detail'?detail():library()):login();bind();
 if(identity&&page==='words'){
  const account=identity;
  closeDictation=window.Dictation.mount({
   root:document.getElementById('word-trainer'),member:account.member,cloud:wordRecords,reload:refresh,
   task,goHome:()=>choosePage('home'),
   send:row=>{
    if(identity!==account||isParent())throw Error('请用原学生账号重试同步');
    return api('/records/'+row.id,{method:'PUT',data:{data:row,baseRevision:0,mutationId:row.id}});
   }
  });
 }
}
function openLesson(index){selected=index;if(!isParent()){location.href='student.html?v=24&'+(state(selected)==='draft'?'article=':'start=')+encodeURIComponent(lessons[selected].id);return}page='detail';attempt=0;tab='overview';render();scrollTo(0,0)}
function bind(){const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.onclick=fn};const form=document.getElementById('loginForm');if(form)form.onsubmit=async e=>{e.preventDefault();const username=document.getElementById('username').value.trim(),password=document.getElementById('password').value,b=document.getElementById('loginButton');b.disabled=true;b.textContent='正在登录…';try{let value;try{value=await api('/auth/student/login',{data:{username,password},auth:false})}catch(x){if(x.status!==401)throw x;value=await api('/auth/parent/login',{data:{username,password},auth:false})}identity=value;await setting('put',identity);await refresh()}catch(x){error=x.message;render()}};
 on('todayNav',()=>choosePage('home'));
 on('readingNav',()=>choosePage('reading'));
 on('wordsNav',()=>{if(page!=='words')choosePage('words')});
 on('allReading',()=>choosePage('reading'));
 on('wordMap',()=>choosePage('words'));
 on('dailyWords',()=>choosePage('words',!isParent()));
 on('logout',async()=>{try{await api('/logout',{data:{}})}catch{}identity=null;records=[];wordRecords=[];await setting('delete');error='';choosePage('home')});on('refresh',refresh);
 const panel=document.getElementById('readingStreak');
 if(panel && identity && page==='home'){
   streak.bind(panel,taskState().learning);
   on('dailyReading',e=>{
    const index=Number(e.currentTarget.dataset.dailyIndex),info=taskState();
    if(info.reading!==index){render();return}
    if(isParent()&&!info.activity.done&&!own(index).length){choosePage('reading');return}
    if(!isParent()&&info.activity.done){
      location.href='student.html?v=24&article='+encodeURIComponent(lessons[index].id);return;
    }
    openLesson(index);
    if(isParent()&&info.completed){
      attempt=Math.max(0,own(index).findIndex(r=>r.id===info.completed.id));render();
    }
   });
 }
 on('retry',refresh);on('family',()=>location.href=isParent()?'parent.html?v=24':'student.html?v=24');on('journal',()=>choosePage('journal'));document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>choosePage('reading'));document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});document.querySelectorAll('[data-article]').forEach(b=>b.onclick=()=>{openLesson(Number(b.dataset.article))});document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});const a=document.getElementById('attempt');if(a)a.onchange=()=>{attempt=Number(a.value);render()};document.querySelectorAll('[data-play]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=own(selected)[attempt],i=Number(b.dataset.play),blob=await api(`/records/${r.id}/audio/${r.recordings[i].id}`,{media:true}),u=URL.createObjectURL(blob);urls.push(u);const audio=document.createElement('audio');audio.controls=true;audio.src=u;document.getElementById('player'+i).replaceChildren(audio);await audio.play()}catch(e){toast(e.message)}finally{b.disabled=false}})}
streak.watchDay(()=>{if(identity&&page==='home')render()});
window.addEventListener?.('pageshow',e=>{if(e.persisted&&identity&&page!=='words')refresh()});
document.addEventListener?.('visibilitychange',()=>{
 if(!document.hidden&&page==='home'&&identity)refresh();
});
window.addEventListener?.('storage',e=>{if(identity&&page==='home'&&e.key?.startsWith('aeas-words-v1:'))refresh()});
(async()=>{try{identity=await setting('get')||null;if(identity){try{const me=await api('/me');identity={...identity,...me};await refresh()}catch(e){if([401,403].includes(e.status)){identity=null;await setting('delete')}error=e.message}}}catch(e){error='此浏览器无法读取本机登录状态，请使用正常浏览模式。'}render()})();
