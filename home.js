const API='https://aeas-sync-69482544667.us-central1.run.app',lessons=window.AEAS_LESSONS,app=document.getElementById('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let identity=null,records=[],page='home',selected=0,attempt=0,tab='overview',filter='all',error='',urls=[];
let db,wordRecords=[],closeDictation=null;
if(window.location?.hash==='#words')page='words';
function choosePage(next){
 page=next;
 if(next==='words')history.pushState(null,'','#words');
 else if(window.location?.hash==='#words')history.replaceState(null,'',location.pathname+location.search);
 render();scrollTo(0,0);
}
window.addEventListener?.('hashchange',()=>{page=window.location.hash==='#words'?'words':'home';render()});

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
async function refresh(){try{const all=(await api('/records')).records;
 wordRecords=all.filter(window.Dictation.isWord);
 records=all.filter(r=>!window.Dictation.isWord(r));error=''}catch(e){error=e.message;if(e.status===401){identity=null;records=[];wordRecords=[];await setting('delete')}}render()}
function nav(){return `<aside class="nav"><div class="profile row"><div class="avatar">${isParent()?'家':'付'}</div><div><strong>${esc(identity.member.name)}</strong><span>${isParent()?'家长':'学生'} · ${esc(identity.studentName)}</span></div></div><button class="${page==='words'?'':'selected'}" data-home>阅读训练 ↗</button><button class="${page==='words'?'selected':''}" id="wordsNav">单词训练 ↗</button><button disabled>小测试 <small>即将开放</small></button><button id="journal">学习记录</button><button id="family">家庭与同步</button></aside>`}
function wrap(body){return `<div class="shell">${error?`<p class="notice" role="alert">${esc(error)} <button id="retry">重试连接</button></p>`:''}<div class="layout">${nav()}<section>${body}</section></div></div>`}
function stats({days}=streak.summary(records)){const rows=records.filter(r=>r.status==='finished'&&!r.sample),articles=new Set(rows.map(r=>r.article));return `<div class="stats"><div class="stat"><b>${articles.size}<small style="font-size:13px"> / ${lessons.length}</small></b><span>已读不同文章</span></div><div class="stat"><b>${days.size}</b><span>累计打卡天数</span></div><div class="stat"><b>${rows.length-articles.size}</b><span>重练次数</span></div></div>`}
function login(){return `<section class="login"><div class="intro"><div class="eyebrow">ONE SMALL STEP, EVERY DAY</div><h1>读一点新故事，<br>多一点新发现。</h1><p class="muted">从一篇文章开始。<br>学生在这里阅读与朗读，家长在这里看见每一次尝试。</p><div class="book" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="login-box"><h2>欢迎回来</h2><p class="muted">使用学习或家长账号，自动进入对应首页。</p>${error?`<p role="alert" class="notice">${esc(error)}</p>`:''}<form id="loginForm"><label>账号<input id="username" autocomplete="username" autocapitalize="none" required></label><label>密码<input id="password" type="password" autocomplete="current-password" required></label><button class="primary" id="loginButton">登录 →</button></form><p class="login-hint">账号由家庭管理员提供。<br><a href="parent.html">使用已有 Google 家长账号</a></p></div></section>`}
function home(){
 const activity=streak.summary(records);
 const sorted=readingOrder(lessons,i=>{
  const rows=own(i);
  return {finished:rows.filter(r=>r.status==='finished'),drafts:rows.filter(r=>r.status==='draft')};
 });
 const actions=`<div class="rs-actions">${isParent()?'':`<button class="primary" id="dailyReading" data-daily-index="${sorted[0].index}">${activity.done?'再读一篇':'去读一篇'} →</button>`}<button id="refresh">刷新进度</button></div>`;
 return wrap(`<div class="eyebrow">${isParent()?'FAMILY LEARNING JOURNAL':'YOUR DAILY READING'}</div><h1>${isParent()?`看看${esc(identity.studentName)}最近读了什么。`:'今天，读一点新故事。'}</h1><div class="reading-streak" id="readingStreak" role="region" aria-label="阅读打卡日历">${streak.panel(activity,isParent(),actions)}</div>${stats(activity)}<div class="row between"><h2>阅读训练</h2><span class="muted">${lessons.length} 篇文章</span></div><div class="filters">${[['all','全部'],['new','未开始'],['draft','进行中'],['done','已完成']].map(([v,n])=>`<button data-filter="${v}" class="${filter===v?'active':''}">${n}</button>`).join('')}</div><div class="cards">${sorted.map(({lesson:l,index:i,count})=>filter==='all'||state(i)===filter?`<article class="card"><div class="row between"><span class="card-number">READING ${String(i+1).padStart(2,'0')}</span><span class="tag ${state(i)}">${stateLabel(i)}</span></div><h3>${esc(l.title)}</h3><p class="muted">${esc(l.description)}</p><div class="row"><span class="tag">${esc(l.topic)}</span><span class="muted">约 15 分钟</span></div><div class="action"><span class="muted">${count?'已完成 '+count+' 次':state(i)==='draft'?'尚未完成':'还没读过'}</span><button class="${isParent()?'':'primary'}" data-article="${i}">${isParent()?'查看详情':state(i)==='draft'?'继续阅读':state(i)==='done'?'回看 / 重练':'开始阅读'} →</button></div></article>`:'').join('')}</div><p class="muted">录音云上传尚未接通，请保留原设备的本机音频。学习记录与录音分别同步。</p>`)}
function detail(){const l=lessons[selected],list=own(selected),r=list[attempt]||list[0];if(!r)return wrap(`<button class="quiet back" data-home>← 返回阅读训练</button><h1>${esc(l.title)}</h1><div class="panel"><h2>还没有这篇的云端记录</h2><p class="muted">开始练习或从原 iPad 补传后，可以在这里查看时间、录音状态和练习数据。</p></div>`);let body='';if(tab==='overview')body=`<div class="panel"><h3>本次练习</h3><dl class="facts"><div><dt>开始时间 · 北京时间</dt><dd>${esc(time(r.created))}</dd></div><div><dt>完成时间 · 北京时间</dt><dd>${esc(time(r.completedAt))}</dd></div><div><dt>状态</dt><dd>${r.status==='finished'?'已完成':'进行中'}</dd></div><div><dt>难度反馈</dt><dd>${esc(r.rating||'未反馈')}</dd></div><div><dt>学习用时</dt><dd>${Math.round((r.activeSeconds||0)/60)} 分钟</dd></div><div><dt>服务器接收时间</dt><dd>${esc(time(r.receivedAt))}</dd></div></dl>${r.status==='finished'&&!r.completedAt?'<p class="muted">旧记录缺少完成时间，归档日期按开始时间推定。</p>':''}</div>`;else if(tab==='audio')body=`<div class="panel"><h3>这次的朗读</h3>${(r.recordings||[]).map((a,i)=>`<div class="audio-row"><button class="play" data-play="${i}" ${r.audio?.[a.id]?.status==='synced'&&!r.audio?.[a.id]?.deleted?'':'disabled'} aria-label="播放第 ${i+1} 段">▶</button><div><h3>朗读片段 ${i+1}</h3><small>${Math.round(a.seconds||0)} 秒 · ${r.audio?.[a.id]?.deleted?'已删除':r.audio?.[a.id]?.status==='synced'?'已上传':'待上传，请保留本机音频'}</small></div></div><div id="player${i}"></div>`).join('')||'<p class="muted">暂无录音片段，学习记录已独立保存。</p>'}</div>`;else body=`<div class="panel"><h3>困难词标记</h3>${Object.entries(r.marks||{}).map(([w,v])=>`<p><span class="tag">${esc(w)} · ${esc(v.kind)}</span></p>`).join('')||'<p class="muted">暂无</p>'}<h3 style="margin-top:25px">查词与翻译</h3>${(r.translations||[]).map(t=>`<p class="muted">${esc(t.type)} · ${esc(t.text)} · ${esc(time(t.at))}</p>`).join('')||'<p class="muted">暂无</p>'}<h3 style="margin-top:25px">理解题与原文依据</h3>${l.questions.map((q,i)=>`<p>${esc(q.prompt)}</p><p class="muted">回答：${esc(q.options[r.answers?.[i]??(i===0?r.answer:undefined)]||'未作答')}</p><blockquote>${esc(l.paragraphs.flat()[r.evidenceAnswers?.[i]]||'未选择原文依据')}</blockquote>`).join('')}<h3 style="margin-top:25px">段落概括</h3>${Object.entries(r.paragraphNotes||{}).map(([i,n])=>`<p>第 ${Number(i)+1} 段：${esc(n)}</p>`).join('')||'<p class="muted">暂无</p>'}</div>`;return wrap(`<button class="quiet back" data-home>← 返回阅读训练</button><div class="detail-head"><div class="eyebrow">PARENT VIEW</div><h1>${esc(l.title)}</h1><p class="muted">${esc(l.description)}</p></div><label class="muted">查看哪一次练习 <select id="attempt">${list.map((a,i)=>`<option value="${i}" ${i===attempt?'selected':''}>${esc(time(a.created))} · ${a.status==='finished'?'已完成':'进行中'}</option>`).join('')}</select></label><div class="tabs" role="tablist">${[['overview','练习概览'],['audio','录音回听'],['practice','练习数据']].map(([v,n])=>`<button role="tab" aria-selected="${tab===v}" data-tab="${v}">${n}</button>`).join('')}</div>${body}`)}
function render(){
 if(closeDictation){closeDictation();closeDictation=null}
 for(const u of urls)URL.revokeObjectURL(u);urls=[];document.getElementById('headerUser').innerHTML=identity?`<span class="tag">${isParent()?'家长':'学生'}</span><span class="muted">${esc(identity.member.name)}</span><button class="quiet" id="logout">退出登录</button>`:'<span class="muted">每天一点新发现</span>';app.innerHTML=identity?(page==='words'?wrap('<div id="word-trainer"></div>'):page==='home'?home():detail()):login();bind();
 if(identity&&page==='words'){
  const account=identity;
  closeDictation=window.Dictation.mount({
   root:document.getElementById('word-trainer'),member:account.member,cloud:wordRecords,reload:refresh,
   send:row=>{
    if(identity!==account||isParent())throw Error('请用原学生账号重试同步');
    return api('/records/'+row.id,{method:'PUT',data:{data:row,baseRevision:0,mutationId:row.id}});
   }
  });
 }
}
function openLesson(index){selected=index;if(!isParent()){location.href='student.html?v=20&'+(state(selected)==='draft'?'article=':'start=')+encodeURIComponent(lessons[selected].id);return}page='detail';attempt=0;tab='overview';render();scrollTo(0,0)}
function bind(){const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.onclick=fn};const form=document.getElementById('loginForm');if(form)form.onsubmit=async e=>{e.preventDefault();const username=document.getElementById('username').value.trim(),password=document.getElementById('password').value,b=document.getElementById('loginButton');b.disabled=true;b.textContent='正在登录…';try{let value;try{value=await api('/auth/student/login',{data:{username,password},auth:false})}catch(x){if(x.status!==401)throw x;value=await api('/auth/parent/login',{data:{username,password},auth:false})}identity=value;await setting('put',identity);await refresh()}catch(x){error=x.message;render()}};
 on('wordsNav',()=>{if(page!=='words')choosePage('words')});
 on('logout',async()=>{try{await api('/logout',{data:{}})}catch{}identity=null;records=[];wordRecords=[];await setting('delete');error='';choosePage('home')});on('refresh',refresh);
 const panel=document.getElementById('readingStreak');
 if(panel && identity && page==='home'){
   streak.bind(panel,streak.summary(records));
   on('dailyReading',e=>openLesson(Number(e.currentTarget.dataset.dailyIndex)));
 }
 on('retry',refresh);on('family',()=>location.href=isParent()?'parent.html?v=20':'student.html?v=20');on('journal',()=>{filter='done';choosePage('home')});document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>{filter='all';choosePage('home')});document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});document.querySelectorAll('[data-article]').forEach(b=>b.onclick=()=>{openLesson(Number(b.dataset.article))});document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});const a=document.getElementById('attempt');if(a)a.onchange=()=>{attempt=Number(a.value);render()};document.querySelectorAll('[data-play]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=own(selected)[attempt],i=Number(b.dataset.play),blob=await api(`/records/${r.id}/audio/${r.recordings[i].id}`,{media:true}),u=URL.createObjectURL(blob);urls.push(u);const audio=document.createElement('audio');audio.controls=true;audio.src=u;document.getElementById('player'+i).replaceChildren(audio);await audio.play()}catch(e){toast(e.message)}finally{b.disabled=false}})}
streak.watchDay(()=>{if(identity&&page==='home')render()});
window.addEventListener?.('pageshow',e=>{if(e.persisted&&identity&&page==='home')refresh()});
(async()=>{try{identity=await setting('get')||null;if(identity){try{const me=await api('/me');identity={...identity,...me};await refresh()}catch(e){if([401,403].includes(e.status)){identity=null;await setting('delete')}error=e.message}}}catch(e){error='此浏览器无法读取本机登录状态，请使用正常浏览模式。'}render()})();
