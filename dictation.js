// Spelling sessions have their own status so they never count as reading completions.
window.Dictation = (() => {
  const topic = 'dictation-v1';
  const words = [
    ['cover','封面；覆盖','The book has a bright blue cover.','开头的 /k/ 写成 c，结尾是 er。'],
    ['attend','参加；出席','We attend a music class on Fridays.','两个 t，结尾是 end。'],
    ['complete','完成；完整的','Can you complete the puzzle?','com + plete，最后有一个不发音的 e。'],
    ['suitable','合适的','Is this book suitable for children?','suit + able，注意 ui 和结尾的 able。'],
    ['involve','涉及；使参与','Our plans involve a lot of walking.','in + volve，第二个 v 前有一个 l。'],
    ['personality','性格；个性','Her cheerful personality makes us smile.','personal + ity，最后三个字母是 ity。'],
    ['revolution','革命；变革','We studied the Industrial Revolution.','re · vo · lu · tion，注意中间的 o 和 u。'],
    ['reliable','可靠的','We need a reliable alarm clock.','rely 去 y，改成 i，再加 able。'],
    ['leader','领导者；队长','Our team leader gave everyone a job.','lead + er，中间的长音写作 ea。'],
    ['popular','受欢迎的','This game is popular at school.','pop · u · lar，结尾是 ar。'],
    ['variety','种类；多样性','We grow a variety of vegetables.','va · ri · e · ty，注意中间的 ie。'],
    ['furthermore','此外；而且','The library is quiet. Furthermore, it is free.','further + more，合成一个词。'],
    ['majority','大多数','The majority of students walk to school.','major + ity，注意保留 or。'],
    ['object','物体；东西','Can you name the object in the box?','ob + ject，注意中间的 j。'],
    ['practise','练习（动词）','I practise the piano every day.','英式和澳式英语中，动词用 s，名词 practice 用 c。']
  ];
  const lookup = new Map(words.map(w=>[w[0],w]));
  const names = [...lookup.keys()];
  const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const day = t=>Math.floor((new Date(t).getTime()+8*3600000)/86400000);
  const date = d=>new Date(d*86400000).toISOString().slice(5,10).replace('-','/');
  const today = ()=>day(Date.now());
  const isWord = r=>r.article===topic;
  const norm = text=>text.trim().toLowerCase();
  const valid = a=>a && lookup.has(a.word)&&typeof a.first==='string'&&/^[a-z]{0,30}$/.test(a.first)&&Number.isFinite(day(a.at));
  const firstScore = rows=>rows.filter(r=>r.word===r.first).length;
  function shuffle(list){
    const out=list.slice();
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
    return out;
  }
  // Use the first attempt of each Beijing day. Reviewing a correction the same day earns no extra day.
  function progress(rounds, now=today()){
    const all=rounds.flatMap(r=>r.practices||[]).filter(valid).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
    return names.map(word=>{
      const seen=all.filter(a=>a.word===word);
      let last=null, streak=0, missed=0, anchor=null, due=null;
      for(const a of seen){
        const d=day(a.at);
        if(d>now||d===last)continue;
        last=d;
        if(a.first!==word){streak=0;missed++;anchor=d}
        else {streak++;if(anchor===null)anchor=d}
        const interval=[1,3,7,14].find(n=>anchor+n>d);
        due=interval?anchor+interval:streak<3?d+1:null;
      }
      return {word,streak,missed,last,due,ready:due!==null&&due<=now,weak:missed>0&&streak<3,latest:seen.at(-1)};
    });
  }
  function plan(stats){
    const due=stats.filter(s=>s.ready).sort((a,b)=>a.due-b.due||b.missed-a.missed);
    const fresh=stats.filter(s=>s.last===null);
    const queue=[...due,...fresh].map(s=>s.word);
    return queue.slice(0,queue.length===8?8:7);
  }
  // Align insertions and omissions instead of colouring every letter after a mistake.
  function diff(a,b){
    const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i||j));
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    const pairs=[];
    let i=a.length,j=b.length;
    while(i||j){
      if(i&&j&&d[i][j]===d[i-1][j-1]+(a[i-1]===b[j-1]?0:1))pairs.push([a[--i],b[--j]]);
      else if(i&&d[i][j]===d[i-1][j]+1)pairs.push([a[--i],'']);
      else pairs.push(['',b[--j]]);
    }
    return pairs.reverse();
  }
  function compared(first,word){
    if(!first)return '<div class="wd-solution">'+word+'</div>';
    const pairs=diff(first,word);
    return ['你的拼写','正确拼写'].map((label,k)=>`<div class="wd-letters"><small>${label}</small><span aria-label="${k?word:first}">${pairs.map(p=>p[0]===p[1]?esc(p[k]):'<mark>'+esc(p[k]||'·')+'</mark>').join('')}</span></div>`).join('');
  }
  const speaker=`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8.5q3 3.5 0 7M19 5.5q6 6.5 0 13"/></svg>`;
  const wave=`<svg viewBox="0 0 220 90" class="wd-wave" aria-hidden="true">${[7,15,10,28,18,46,25,14,36,60,39,76,48,26,16,35,22,54,32,18,28,13,7].map((n,i)=>`<rect x="${i*9+7}" y="${45-n/2}" rx="3" width="5" height="${n}" fill="${i%5===0?'#f3b666':i%3===0?'#bde8d0':'#73bca7'}"/>`).join('')}</svg>`;
  let speaking=null, fallbackTimer, accentIndex=0;
  const accents=['en-AU','en-GB','en-US'];
  const accentNames=['澳式英语','英式英语','美式英语'];
  function stopVoice(){
    speaking=null;
    window.clearTimeout?.(fallbackTimer);
    window.speechSynthesis?.cancel();
  }
  function speak(text,slow,notice,alternate=false){
    const engine=window.speechSynthesis;
    if(!engine||!window.SpeechSynthesisUtterance){notice('这台设备暂不支持朗读。请换用带英语语音的 Chrome 或 Safari。');return}
    stopVoice();
    const voices=engine.getVoices().filter(v=>/^en[-_]/i.test(v.lang));
    const available=accents.map((lang,i)=>{
      const matching=voices.filter(v=>v.lang.replace('_','-').toLowerCase()===lang.toLowerCase());
      const voice=matching.find(v=>v.localService&&/Karen|Daniel|Samantha/i.test(v.name))||
        matching.find(v=>v.localService&&v.default)||matching.find(v=>v.localService&&!/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Zarvox/i.test(v.name))||matching[0];
      return {voice,lang,label:accentNames[i]};
    }).filter(item=>item.voice||!voices.length);
    if(!available.length)available.push({voice:voices[0],lang:voices[0].lang,label:'英语'});
    if(alternate)accentIndex++;
    accentIndex%=available.length;
    const {voice,lang,label}=available[accentIndex];
    const u=new SpeechSynthesisUtterance(text);
    speaking=u;
    if(voice)u.voice=voice;
    u.lang=lang;u.rate=slow?0.62:0.9;
    const note=msg=>{if(speaking===u)notice(msg)};
    note('正在准备朗读…');
    u.onstart=()=>{if(speaking===u)window.clearTimeout?.(fallbackTimer);note('正在朗读 · '+label)};
    u.onend=()=>{if(speaking!==u)return;note('已播放 · '+label);speaking=null;window.clearTimeout?.(fallbackTimer)};
    u.onerror=()=>{if(speaking!==u)return;note('朗读中断，请点「换语音」或检查设备的英语语音。');speaking=null;window.clearTimeout?.(fallbackTimer)};
    fallbackTimer=window.setTimeout?.(()=>note('如未听到声音，请点「换语音」重试。'),4200);
    try{if(engine.paused)engine.resume();engine.speak(u)}catch{u.onerror()}
  }
  function mount({root,member,cloud,send,reload}){
    const parent=member.role==='parent';
    const key='aeas-words-v1:'+JSON.stringify([member.familyId,member.studentId,member.uid]);
    let local={pending:[],draft:null}, storage=true, active=true, syncing=false, failed=false, justSynced=false;
    try{if(!parent)local=JSON.parse(localStorage.getItem(key))||local}catch{storage=false}
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(local));storage=true}catch{storage=false}};
    const find=sel=>root.querySelector(sel);
    const on=(sel,fn)=>{const el=find(sel);if(el)el.onclick=fn};
    const rounds=()=>[...new Map([...local.pending,...cloud].filter(isWord).map(r=>[r.id,r])).values()].sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt));
    const stats=()=>progress(rounds());
    function syncInfo(){
      if(!active||parent)return;
      const el=find('[data-sync]');
      if(!el)return;
      el.textContent=(!storage?'本机保存不可用，请保持页面打开。 ':'')+(failed?'暂未同步，联网后点击重试':local.pending.length?'正在同步听写成绩…':justSynced?'成绩已同步到家长端':'整轮完成后同步到家长端');
      if(failed){const b=document.createElement('button');b.textContent='重试同步';b.onclick=flush;el.append(b)}
    }
    async function flush(){
      if(parent||syncing||!active||!local.pending.length)return;
      syncing=true;failed=false;syncInfo();
      try{
        while(local.pending.length&&active){
          const row=local.pending[0];
          await send(row);
          cloud.push(row);local.pending.shift();justSynced=true;
          if(!active){
            const latest=JSON.parse(localStorage.getItem(key));
            if(latest){latest.pending=latest.pending.filter(r=>r.id!==row.id);localStorage.setItem(key,JSON.stringify(latest))}
          }else save();
        }
      }catch{failed=true}finally{syncing=false;syncInfo()}
    }
    function paint(content){
      if(root.getBoundingClientRect?.().top<0)root.scrollIntoView({block:'start'});
      root.innerHTML=content+'<div class="wd-note" data-sync aria-live="polite"></div>';
      syncInfo();
    }
    function historyRows(rows){
      return rows.map(r=>{
        const answers=(r.practices||[]).filter(valid);
        return `<details class="wd-log"><summary>${esc(new Date(r.completedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))}　首答正确 ${firstScore(answers)} / ${answers.length}</summary>${answers.map(a=>`<div class="wd-item"><b>${a.word}</b><span>${a.first===a.word?'✓ 首答正确':esc(a.first||'没写出')+' → 已订正'}</span></div>`).join('')}</details>`;
      }).join('');
    }
    function menu(){
      stopVoice();
      window.speechSynthesis?.getVoices();
      const s=stats(), due=s.filter(x=>x.ready), weak=s.filter(x=>x.weak), mastered=s.filter(x=>x.streak>=3);
      const next=plan(s), all=rounds(), draft=local.draft;
      const suggested=next.length?next:weak.length?weak.map(x=>x.word):names;
      const title=draft?'接着上次练习':due.length?'今天该复习了':next.length?'听一听，拼出来。':weak.length?'再试试这些词。':'今天的任务已完成';
      const count=draft?draft.order.length:suggested.length;
      const action=draft?'继续听写':next.length?'开始听写':weak.length?'练习错词':'再练一轮';
      const list=s.filter(x=>parent||x.weak).sort((a,b)=>Number(b.ready)-Number(a.ready)||b.missed-a.missed);
      paint(`<div class="eyebrow">LISTEN & SPELL　/　01</div>
        <div class="row between"><h1>${parent?'单词训练记录':'单词听写'}</h1><button id="wd-refresh" class="quiet">刷新进度</button></div>
        ${parent?'':`<div class="wd-hero"><div><h2>${title}</h2><p>${draft?'已答 '+draft.answers.length+' / '+count+' 词':'本轮 '+count+' 词 · 约 '+Math.ceil(count/2)+' 分钟'} · 英式拼写</p>
        <button id="wd-start">${speaker} ${action} →</button></div>${wave}</div>`}
        <div class="stats">${[[due.length,'到期复习'],[weak.length,'错词本'],[mastered.length+' / 15','已掌握']].map(([n,t])=>`<div class="stat"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
        ${parent?'':`<div class="wd-options"><button id="wd-all" ${draft?'disabled':''}>整组听写 · 15 词</button><button id="wd-weak" ${draft||!weak.length?'disabled':''}>只练错词 · ${weak.length} 词</button>${draft?'<button id="wd-drop" class="quiet">放弃未完成的一轮</button>':''}</div>`}
        <p class="muted">${parent?'':'点开始后自动朗读。键盘输入，按 Enter 提交。可以重听或慢放。<br>'}每天只计第一次独立作答，连续 3 个练习日答对算掌握。首次练习或答错后，第 1、3、7、14 天安排复习。听写与阅读打卡分开统计。</p>
        <details class="wd-box" ${parent?'open':''}><summary>${parent?'单词掌握情况':'我的错词本'} · ${list.length} 词</summary>
          ${list.map(x=>`<div class="wd-item"><div><b>${x.word}</b> <small>${lookup.get(x.word)[1]}</small></div><span>${x.last===null?'未练习':(x.missed?'错 '+x.missed+' 天　':'')+(x.streak>=3?'已掌握':x.streak+' / 3 天')+(x.ready?' · 待复习':x.due?' · '+date(x.due)+' 复习':'')}</span></div>`).join('')||'<p class="muted">答错的单词会自动收在这里。</p>'}
        </details>
        <div class="wd-box"><h3>最近听写</h3>${historyRows(all.slice(0,12))||'<p class="muted">还没有完成的听写。完成一轮后，在这里查看首答和订正结果。</p>'}</div>`);
      on('#wd-refresh',reload);
      if(parent)return;
      on('#wd-start',()=>start(suggested));
      on('#wd-all',()=>start(names));
      on('#wd-weak',()=>start(weak.map(x=>x.word)));
      on('#wd-drop',()=>{if(confirm('放弃这一轮未完成的听写？已完成的成绩会保留。')){local.draft=null;save();menu()}});
    }
    function start(list){
      if(parent||!list.length)return;
      if(!local.draft)local.draft={order:shuffle(list),answers:[],created:new Date().toISOString()};
      question();
    }
    function question(){
      const d=local.draft,index=d.answers.length, n=d.order.length;
      const word=d.order[index], info=lookup.get(word);
      const special=word==='practise'?'英式拼写 · 动词':word==='object'?'名词':'';
      paint(`<div class="row between"><div class="eyebrow">LISTEN & SPELL　/　${index+1} OF ${n}</div><button class="quiet" id="wd-pause">暂停并返回</button></div>
        <div class="wd-bar"><i style="width:${100*index/n}%"></i></div>
        <div class="wd-box wd-quiz">
          <div class="wd-listen"><button id="wd-play" aria-label="重听单词">${speaker}</button>
          <div><h2>${d.miss?'再拼一次':'听音，写单词'}</h2><div class="wd-note">${special||'可重复播放'}</div></div></div>
          <div class="wd-controls"><button id="wd-repeat">重听</button><button id="wd-slow">慢放</button><button id="wd-sentence">听例句</button><button id="wd-voice">换语音</button></div>
          <div id="wd-status" role="status" class="wd-note"></div>
          <form id="wd-form" autocomplete="off">
            <input id="wd-answer" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off"
            lang="en" inputmode="text" maxlength="30" enterkeyhint="done" aria-label="拼写英文单词" placeholder="在这里输入英文" required>
            <div class="wd-controls"><button type="submit" class="primary">提交　↵</button>
            <button type="button" class="quiet" id="wd-show">${d.miss?'再看答案':'还不会'}</button></div>
          </form>
          <p class="muted">回车提交 · ${d.miss?'订正不会改变首答分数':'不区分大小写'}</p>
        </div>`);
      const input=find('#wd-answer'),status=find('#wd-status');
      const notice=s=>{status.textContent=s};
      function play(text=word,slow=false,alternate=false){
        input.focus({preventScroll:true});
        speak(text,slow,notice,alternate);
      }
      on('#wd-pause',()=>{if(!d.miss&&!d.answers.length)local.draft=null;menu()});
      on('#wd-voice',()=>play(word,false,true));on('#wd-play',()=>play());on('#wd-repeat',()=>play());on('#wd-slow',()=>play(word,true));on('#wd-sentence',()=>play(info[2]));
      function submit(typed){
        stopVoice();
        const at=new Date().toISOString();
        if(typed!==word){
          d.miss??={first:typed,at,errors:0};
          d.miss.errors++;save();feedback(info,typed,false,false,index,n);
          return;
        }
        const row={word,first:d.miss?.first??typed,at:d.miss?.at||at,errors:d.miss?.errors||0};
        d.answers.push(row);delete d.miss;
        if(d.answers.length===n){
          const round={id:crypto.randomUUID(),article:topic,status:'dictation',created:d.created,completedAt:at,practices:d.answers,recordings:[]};
          local.pending.push(round);local.draft=null;save();void flush();
          feedback(info,typed,true,row.errors>0,index,n,round);
        }else{save();feedback(info,typed,true,row.errors>0,index,n)}
      }
      find('#wd-form').onsubmit=e=>{
        e.preventDefault();
        const typed=norm(input.value);
        if(!/^[a-z]+$/.test(typed)){notice('请切换到英文键盘，只输入英文字母。');input.focus();return}
        submit(typed);
      };
      on('#wd-show',()=>submit(''));
      play();
    }
    function feedback(info,typed,ok,fixed,i,n,round){
      const [word,meaning,example,hint]=info;
      const next=!ok?'遮住答案，再拼一次':round?'查看本轮成绩':'下一个词';
      paint(`<div class="eyebrow">LISTEN & SPELL　/　${i+1} OF ${n}</div>
        <div class="wd-bar"><i style="width:${100*(i+Number(ok))/n}%"></i></div>
        <div class="wd-box wd-quiz ${ok?'':'wd-miss'}">
          <div class="tag ${ok?'done':'draft'}">${ok?fixed?'✓ 订正成功':'✓ 首答正确':typed?'对照一下高亮的字母':'先看一眼，再试一次'}</div>
          <div class="wd-comparison">${ok?'<div class="wd-solution">'+word+'</div>':compared(typed,word)}</div>
          <strong>${meaning}</strong><p class="wd-tip">${hint}</p>
          <div class="wd-example" lang="en">${example}</div>
          <button id="wd-again" class="quiet">${speaker} 听发音</button><div id="wd-status" class="wd-note" role="status"></div>
          <button class="primary" id="wd-next">${next}　↵</button>
        </div>`);
      const status=find('#wd-status');
      on('#wd-again',()=>speak(word,false,s=>status.textContent=s));
      on('#wd-next',()=>{stopVoice();if(round)result(round);else question()});
      find('#wd-next').focus({preventScroll:true});
    }
    function result(round){
      const answers=round.practices,misses=answers.filter(a=>a.word!==a.first);
      paint(`<div class="eyebrow">ROUND COMPLETE</div><h1>这一轮完成了！</h1>
        <div class="wd-hero"><div><h2>首答正确 ${firstScore(answers)} / ${answers.length}</h2>
        <p>${misses.length?'已订正 '+misses.length+' 个词，明天再来试一试。':'全部一次拼对，明天再来复习。'}</p>
        <button id="wd-done">回到单词训练</button></div>${wave}</div>
        <div class="wd-box"><h3>本轮回顾</h3>
        ${answers.map(a=>`<div class="wd-item"><div><b>${a.word}</b> <small>${lookup.get(a.word)[1]}</small></div><span>${a.first===a.word?'✓ 首答正确':esc(a.first||'没写出')+' → 已订正'}</span></div>`).join('')}</div>
        ${misses.length?'<button id="wd-redo" class="primary">再练本轮错词</button>':''}`);
      on('#wd-done',menu);on('#wd-redo',()=>start(misses.map(a=>a.word)));
    }
    const retry=()=>void flush();
    window.addEventListener('online',retry);
    menu();retry();
    return ()=>{active=false;window.removeEventListener('online',retry);stopVoice()};
  }
  return {mount,isWord,progress,plan,names,diff,norm,day,firstScore};
})();
