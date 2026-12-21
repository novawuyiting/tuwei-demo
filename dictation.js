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
  // Classroom cloze items use new contexts so students need to transfer the vocabulary.
  const classroomBlanks={
    cover:'I recognised the book by the red bird on its _____.',
    attend:'All team members must _____ the meeting on Monday.',
    complete:'Please _____ the form by filling in every box.',
    suitable:'The water is shallow, so this pool is _____ for beginners.',
    involve:'Does the trip _____ a long walk through the forest?',
    personality:'Her friendly _____ makes new classmates feel welcome.',
    revolution:'The invention of the steam engine helped bring about an industrial _____.',
    reliable:'We need a _____ bus service that always arrives on time.',
    leader:'Our group chose a _____ to organise the work.',
    popular:'The song is so _____ that nearly everyone knows the words.',
    variety:'The market sells a wide _____ of fresh fruit.',
    furthermore:'The train costs less than the plane. _____, it takes us straight to the city centre.',
    majority:'Eighteen out of twenty students voted yes, so a clear _____ supported the idea.',
    object:'She felt a hard, round _____ at the bottom of her bag.',
    practise:'We need to _____ our song before the concert.'
  };
  const lookup = new Map(words.map(w=>[w[0],w]));
  const names = [...lookup.keys()];
  const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const day = t=>Math.floor((new Date(t).getTime()+8*3600000)/86400000);
  const date = d=>new Date(d*86400000).toISOString().slice(5,10).replace('-','/');
  const today = ()=>day(Date.now());
  const isWord = r=>r.article===topic;
  const levels=['A1','A2','B1','B2'];
  const pos=['名词','动词','形容词','副词','代词','介词','连词','限定词','be 动词','情态动词','感叹词','助动词 do','数词','助动词 have','不定式标记'];
  const banks={class:names}, meta=new Map();
  const cues={
    "'m":"只写 I 后面的缩写，含撇号","'re":"只写 you 后面的缩写，含撇号","'s":"只写 he 后面的缩写，含撇号",
    'a.m.':'上午的缩写','p.m.':'下午的缩写',IT:'信息技术的缩写',it:'代词',May:'月份',may:'可能',March:'月份',march:'行进',Miss:'称呼',miss:'想念',
    I:'我',eye:'眼睛',hear:'听见',here:'这里',their:'他们的',there:'那里',right:'正确的',write:'写',one:'数字',won:'赢的过去式',sea:'海',see:'看见',
    to:'介词或不定式标记',two:'数字',too:'也、太',by:'介词',buy:'购买',bye:'告别',your:'你的',no:'否定',know:'知道',for:'介词',four:'数字',
    new:'新的',knew:'知道的过去式',week:'星期',weak:'虚弱的',meet:'遇见',meat:'肉',sun:'太阳',son:'儿子',pair:'一对',pear:'梨',our:'我们的',hour:'小时',
    weather:'天气',whether:'是否',where:'哪里',wear:'穿戴',whole:'整个的',hole:'洞',peace:'和平',piece:'一块',flower:'花',flour:'面粉',red:'红色',read:'阅读',
    sight:'视力',site:'地点',night:'夜晚',knight:'骑士',road:'道路',rode:'骑的过去式',wait:'等待',weight:'重量',plane:'飞机',plain:'朴素的、平原',
    practice:'英式名词 · 练习',practise:'英式动词 · 练习',object:'名词 · 物体',shorts:'短裤',short:'短的',mail:'邮件',male:'男性',be:'动词',bee:'蜜蜂',
    'face to face':'副词短语，空格分隔','face-to-face':'形容词，带连字符',stationery:'文具',stationary:'静止的',principal:'校长、主要的',principle:'原理',
    sail:'航行',sale:'出售',break:'打破',brake:'刹车',steel:'钢铁',steal:'偷',through:'通过',threw:'扔的过去式',past:'过去',passed:'通过的过去式',
    allowed:'允许的',aloud:'出声地',dear:'亲爱的',deer:'鹿',blue:'蓝色',blew:'吹的过去式',die:'死亡',dye:'染料',tail:'尾巴',tale:'故事',eighth:'第八',
    eight:'数字',ate:'吃的过去式',pain:'疼痛',pane:'窗格',role:'角色',roll:'滚动',board:'板',bored:'无聊的',great:'很棒的',grate:'磨碎',
    'Mr.':'先生的缩写','Mrs.':'夫人的缩写','Ms.':'女士的缩写'
  };
  const spoken={"'m":"I'm","'re":"you're","'s":"he's",IT:'I T','a.m.':'A M','p.m.':'P M','Mr.':'Mister','Mrs.':'Missus','Ms.':'Miz',pH:'P H', 'CD-ROM':'C D Rom', 'MP3 player':'M P three player',HIV:'H I V'};
  const prompt=w=>spoken[w]||w;
  const norm = text=>text.trim().toLowerCase().normalize('NFC').replace(/[’‘ʼ]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ');
  const keyboard=/^[a-zé0-9.' -]{1,60}$/;
  function accepted(w,typed,bank){
    const value=norm(typed);
    return bank==='class'?value===w:meta.get(w)?.forms.some(f=>norm(f)===value);
  }
  const correct=a=>accepted(a.word,a.first,a.bank||'class');
  // Source rows retain the original variant group and every level/POS pairing.
  for(const [raw,...tags] of window.CEFRJ||[]){
    const level=levels[Math.floor(tags[0]/pos.length)];
    const forms=[...new Set(raw.split('/'))];
    if(raw==='emphasize/emphasize')forms.push('emphasise');
    const preferSecond=/^colour|^behaviour|^neighbour|^honour|^favour|our$|isation|ise[dr]?$|yse$|tre$|theatre$|traveller|jewell|grey|aeroplane|aluminium|metre|defence|cheque|practise|shorts|maths|pyjamas|skilful|moustache|chilli|catalogue|dialogue|^e-mail$/;
    const word=raw.startsWith('wornout/')?'worn-out':forms[1]&&preferSecond.test(forms[1])?forms[1]:forms[0];
    const label=tags.map(t=>levels[Math.floor(t/pos.length)]+' '+pos[t%pos.length]).join(' · ');
    if(!banks[level])banks[level]=[];
    banks[level].push(word);
    meta.set(word,{forms,level,label});
    const [meaning,example]=window.WordContext?.[word]||[];
    if(!lookup.has(word))lookup.set(word,[word,meaning||'',example,'']);
  }
  const answerInfo=(w,bank)=>{
    const [word,meaning,example,hint]=lookup.get(w);
    if(bank==='class')return lookup.get(w);
    const {label,forms}=meta.get(w);
    const other=forms.filter(f=>norm(f)!==norm(w));
    return [word,[meaning,label].filter(Boolean).join(' · '),example,[hint,other.length?'也接受 '+other.join(' / '):''].filter(Boolean).join(' ')];
  };
  const hasContext=w=>!!lookup.get(w)?.[2];
  const contexts=Object.keys(banks).reduce((out,b)=>{out[b]=banks[b].filter(hasContext);return out},{});
  const bankOf=r=>r.practices?.[0]?.bank||'class';
  const valid=a=>a && typeof a.first==='string' && (!a.first||keyboard.test(norm(a.first))) && Number.isFinite(day(a.at)) &&
    ((a.bank||'class')==='class'?names.includes(a.word):meta.has(a.word)&&meta.get(a.word).level===a.bank);
  const firstScore = rows=>rows.filter(correct).length;
  function shuffle(list){
    const out=list.slice();
    for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
    return out;
  }
  // Use the first attempt of each Beijing day. Reviewing a correction the same day earns no extra day.
  function progress(rounds, now=today(),bank='class',allSkills=false){
    const byWord=new Map();
    for(const a of rounds.flatMap(r=>r.practices||[]).filter(valid).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))){
      if((a.bank||'class')!==bank)continue;
      if(!byWord.has(a.word))byWord.set(a.word,[]);
      byWord.get(a.word).push(a);
    }
    return banks[bank].map(word=>{
      const seen=byWord.get(word)||[];
      let last=null, streak=0, missed=0, anchor=null, due=null;
      for(const a of seen){
        const d=day(a.at);
        if(d>now||d===last)continue;
        last=d;
        if(!correct(a)||(allSkills&&(!a.meaning?.ok||!a.cloze?.ok))){streak=0;missed++;anchor=d}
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
    if(stats.length>15)return [...due,...shuffle(fresh)].slice(0,7).map(s=>s.word);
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
    if(!first)return '<div class="wd-solution">'+esc(word)+'</div>';
    const pairs=diff(first,norm(word));
    return ['你的拼写','正确拼写'].map((label,k)=>`<div class="wd-letters"><small>${label}</small><span aria-label="${esc(k?word:first)}">${pairs.map(p=>p[0]===p[1]?esc(p[k]):'<mark>'+esc(p[k]||'·')+'</mark>').join('')}</span></div>`).join('');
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
    local.drafts??={};
    if(local.draft){local.drafts.class=local.draft;delete local.draft}
    let bank=Object.hasOwn(banks,local.selected)?local.selected:'class';
    let trial=false, session=null;
    const storeDraft=()=>{if(!trial){local.drafts[bank]=session;local.selected=bank;save()}};
    const stats=()=>progress(rounds(),today(),bank);
    function syncInfo(){
      if(!active||parent)return;
      const el=find('[data-sync]');
      if(!el)return;
      if(trial){el.textContent='试练 · 不保存成绩，不影响今日任务';return}
      el.textContent=(!storage?'本机保存不可用，请保持页面打开。 ':'')+(failed?'暂未同步，联网后点击重试':local.pending.length?'正在同步听写成绩…':justSynced?'成绩已同步到家长端':'完成全部所选练习后同步到家长端');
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
      root.innerHTML=(trial?'<div class="wd-preview">试练 · 不计成绩</div>':'')+content+'<div class="wd-note" data-sync aria-live="polite"></div>';
      syncInfo();
    }
    function scores(rows){
      let summary=`首答正确 ${firstScore(rows)} / ${rows.length}`;
      if(rows.length&&rows.every(a=>a.meaning&&a.cloze)){
        summary='听写 '+summary+['meaning','cloze'].map((k,i)=>`　${i?'填空':'翻译'} ${rows.filter(a=>a[k].ok).length} / ${rows.length}`).join('');
      }
      return summary;
    }
    function review(rows){
      return rows.map(a=>`<div class="wd-item"><div><b>${esc(a.word)}</b> <small>${esc(lookup.get(a.word)[1])}</small></div>
        <span>${correct(a)?'✓ 首答正确':esc(a.first||'没写出')+' → 已订正'}${a.meaning&&a.cloze?`<br>翻译 ${a.meaning.ok?'✓':esc(a.meaning.first)+' → 已订正'}　填空 ${a.cloze.ok?'✓':esc(a.cloze.first||'没写出')+' → 已订正'}`:''}</span></div>`).join('');
    }
    function historyRows(rows){
      return rows.map(r=>{
        const answers=(r.practices||[]).filter(valid);
        return `<details class="wd-log"><summary>${esc(new Date(r.completedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))}　${scores(answers)}</summary>${review(answers)}</details>`;
      }).join('');
    }
    const stageNames={listen:'听写',meaning:'翻译',cloze:'填空'};
    const bankName=()=>bank==='class'?'课堂':'CEFR-J '+bank;
    const stageLabel=d=>d.triple?`${Object.keys(stageNames).indexOf(d.stage)+1} / 3 · ${stageNames[d.stage]}`:'听写';
    function menu(){
      trial=false;session=null;stopVoice();
      window.speechSynthesis?.getVoices();
      const classroom=bank==='class', pool=banks[bank], all=rounds().filter(r=>bankOf(r)===bank);
      const s=stats(), due=s.filter(x=>x.ready), weak=s.filter(x=>x.weak), mastered=s.filter(x=>x.streak>=3);
      const next=plan(s),draft=local.drafts[bank], practiced=s.filter(x=>x.last!==null);
      const suggested=next.length?next:shuffle(pool).slice(0,7);
      const tripleRows=all.filter(r=>r.practices?.[0]?.cloze);
      const done=tripleRows.find(r=>day(r.completedAt)===today());
      const available=contexts[bank];
      const dailyStats=progress(tripleRows,today(),bank,true).filter(x=>hasContext(x.word));
      const scheduled=plan(dailyStats);
      const daily=scheduled.length?scheduled:shuffle(available).slice(0,7);
      const count=draft?draft.order.length:daily.length;
      const title=draft?'接着上次练习':!daily.length?'请刷新以加载例句':done?'今天的三轮已完成':'同一组词，练三遍';
      const action=draft?(draft.triple?'继续'+stageNames[draft.stage]:'继续听写'):done?'再练一组':'开始三轮练习';
      const list=(parent?practiced:weak).sort((a,b)=>Number(b.ready)-Number(a.ready)||b.missed-a.missed);
      const blocked=draft?'disabled':'';
      const steps='① 听写　② 选中文义　③ 句子填空';
      paint(`<div class="eyebrow">LISTEN & SPELL　/　${classroom?'CLASS':bank}</div>
        <div class="row between"><h1>${parent?'单词训练记录':'单词训练'}</h1><button id="wd-refresh" class="quiet">刷新进度</button></div>
        <div class="wd-banks" role="group" aria-label="选择词库">${['class',...levels].filter(b=>banks[b]).map(b=>`<button id="wd-bank-${b}" aria-pressed="${bank===b}"><b>${b==='class'?'课堂':b}</b><small>${banks[b].length} 词</small>${local.drafts[b]?'<i>待续</i>':''}</button>`).join('')}</div>
        ${levels.every(b=>banks[b])?'':'<p class="muted">分级词库未加载，请联网刷新页面。</p>'}
        ${parent?'':`<div class="wd-hero"><div><h2>${title}</h2>
        <p>${draft?stageLabel(draft)+' · 已答 '+(draft.stage&&draft.stage!=='listen'?draft.cursor:draft.answers.length)+' / '+count+' 词':done?scores(done.practices):'本轮 '+count+' 词 · '+steps}</p>
        <button id="wd-daily" ${!daily.length&&!draft?'disabled':''}>${speaker} ${action} →</button></div>${wave}</div>
        <div class="wd-options">
        ${classroom?`<button id="wd-one" ${blocked}>第一组 · 7 词</button><button id="wd-two" ${blocked}>第二组 · 8 词</button>`:''}
        <button id="wd-preview" class="quiet" ${!daily.length?'disabled':''}>试练三轮 · 不计成绩</button>
        ${draft?'<button id="wd-drop" class="quiet">放弃未完成的一轮</button>':''}</div>`}
        <p class="wd-note">${classroom?'课堂两组均可练三轮。':`CEFR-J ${bank} 共 ${pool.length} 词，全部可听写。${available.length} 词配有释义和例句，可练三轮。`}${parent?'':'完成所选练习后同步成绩，暂停可在本机继续。'}</p>
        <div class="wd-section row between"><h2>${bankName()} · 听写</h2><span class="wd-note">已练 ${practiced.length} / ${pool.length} 词</span></div>
        <div class="wd-bar"><i style="width:${100*practiced.length/pool.length}%"></i></div>
        ${parent?'':`<div class="wd-options"><button id="wd-start" ${blocked}>只听写 · 本轮 ${suggested.length} 词</button>${classroom?`<button id="wd-all" ${blocked}>整组听写 · 15 词</button>`:''}<button id="wd-weak" ${draft||!weak.length?'disabled':''}>只练错词 · ${Math.min(weak.length,8)} 词</button></div>`}
        <div class="stats">${[[due.length,'到期复习'],[weak.length,'听写错词'],[mastered.length,'听写已掌握']].map(([n,t])=>`<div class="stat"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
        <p class="muted">听写先复习到期词，再加入新词。每天只计第一次独立拼写，连续 3 个练习日答对算掌握。首次练习或答错后，第 1、3、7、14 天安排复习。听写与阅读打卡分开统计。</p>
        <details class="wd-box" ${parent?'open':''}><summary>${parent?'已练单词':'我的听写错词本'} · ${list.length} 词</summary>
          <div id="wd-list"></div>${list.length>40?'<button id="wd-more" class="quiet">显示更多</button>':''}
        </details>
        <div class="wd-box"><h3>最近练习 · ${bankName()}</h3>${historyRows(all.slice(0,12))||'<p class="muted">完成练习后，在这里查看首答和订正结果。</p>'}</div>
        <details class="wd-note"><summary>关于 CEFR-J 分级词库</summary>按词头首次出现的级别分组，保留原表词性和拼写变体。CEFR-J 分级供学习参考，不代表 AEAS 官方要求。释义和例句由本站补充。<br>The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. © Tono Laboratory, TUFS. <a href="http://www.cefr-j.org/download.html">原始词表</a> · <a href="https://github.com/openlanguageprofiles/olp-en-cefrj">Open Language Profiles</a></details>`);
      let limit=0;
      function more(){
        limit+=40;
        find('#wd-list').innerHTML=list.slice(0,limit).map(x=>`<div class="wd-item"><div><b>${esc(x.word)}</b> <small>${esc(answerInfo(x.word,bank)[1])}</small></div><span>${(x.missed?'错 '+x.missed+' 天　':'')+(x.streak>=3?'已掌握':x.streak+' / 3 天')+(x.ready?' · 待复习':x.due?' · '+date(x.due)+' 复习':'')}</span></div>`).join('')||'<p class="muted">这里还没有记录。</p>';
        if(limit>=list.length&&find('#wd-more'))find('#wd-more').hidden=true;
      }
      more();on('#wd-more',more);
      on('#wd-refresh',reload);
      for(const b of Object.keys(banks))on('#wd-bank-'+b,()=>{bank=b;if(!parent){local.selected=b;save()}menu()});
      if(parent)return;
      on('#wd-daily',()=>start(daily,true));
      on('#wd-one',()=>start(names.slice(0,7),true));
      on('#wd-two',()=>start(names.slice(7),true));
      on('#wd-preview',()=>start(daily.slice(0,3),true,true));
      on('#wd-start',()=>start(suggested));
      on('#wd-all',()=>start(names));
      on('#wd-weak',()=>start(weak.slice(0,8).map(x=>x.word)));
      on('#wd-drop',()=>{if(confirm('放弃这一轮未完成的练习？已完成的成绩会保留。')){delete local.drafts[bank];save();menu()}});
    }
    function start(list,triple=false,preview=false){
      if(parent||!list.length)return;
      trial=preview;
      session=(!trial&&local.drafts[bank])||{order:shuffle(list),answers:[],created:new Date().toISOString(),stage:'listen',triple};
      session.stage??='listen';
      if(session.stage==='listen')question();else contextQuestion();
    }
    function finish(){
      const round={id:crypto.randomUUID(),article:topic,status:'dictation',created:session.created,completedAt:new Date().toISOString(),practices:session.answers,recordings:[]};
      if(!trial){
        local.pending.push(round);delete local.drafts[bank];save();void flush();
      }
      return round;
    }
    function advance(stage){
      const d=session;
      d.stage=stage;d.cursor=0;
      const order=shuffle(d.order);
      if(order.length>1&&order.every((w,i)=>w===d.order[i]))order.push(order.shift());
      d.order=order;
    }

    function question(){
      const d=session,index=d.answers.length, n=d.order.length;
      const word=d.order[index], info=answerInfo(word,bank);
      const special=bank==='class'?(word==='practise'?'英式拼写 · 动词':word==='object'?'名词':''):
        (cues[word]||[meta.get(word).label.split(' · ')[0],word.includes(' ')?'短语，注意空格':'',word.includes('-')?'含连字符':''].filter(Boolean).join(' · '));
      paint(`<div class="row between"><div class="eyebrow">${stageLabel(d)}　/　${index+1} OF ${n}</div><button class="quiet" id="wd-pause">${trial?"退出试练":"暂停并返回"}</button></div>
        <div class="wd-bar"><i style="width:${100*index/n}%"></i></div>
        <div class="wd-box wd-quiz">
          <div class="wd-listen"><button id="wd-play" aria-label="重听单词">${speaker}</button>
          <div><h2>${d.miss?'再拼一次':'听音，写单词'}</h2><div class="wd-note">${special||'可重复播放'}</div></div></div>
          <div class="wd-controls"><button id="wd-repeat">重听</button><button id="wd-slow">慢放</button>${info[2]?'<button id="wd-sentence">听例句</button>':''}<button id="wd-voice">换语音</button></div>
          <div id="wd-status" role="status" class="wd-note"></div>
          <form id="wd-form" autocomplete="off">
            <input id="wd-answer" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off"
            lang="en" inputmode="text" maxlength="60" enterkeyhint="done" aria-label="拼写英文单词" placeholder="在这里输入英文" required>
            <div class="wd-controls"><button type="submit" class="primary">提交　↵</button>
            <button type="button" class="quiet" id="wd-show">${d.miss?'再看答案':'还不会'}</button></div>
          </form>
          <p class="muted">回车提交 · ${d.miss?'订正不会改变首答分数':'不区分大小写'}</p>
        </div>`);
      const input=find('#wd-answer'),status=find('#wd-status');
      const notice=s=>{status.textContent=s};
      function play(text=prompt(word),slow=false,alternate=false){
        input.focus({preventScroll:true});
        speak(text,slow,notice,alternate);
      }
      on('#wd-pause',menu);
      on('#wd-voice',()=>play(prompt(word),false,true));on('#wd-play',()=>play());on('#wd-repeat',()=>play());on('#wd-slow',()=>play(prompt(word),true));on('#wd-sentence',()=>play(info[2]));
      function submit(typed){
        stopVoice();
        const at=new Date().toISOString();
        if(!accepted(word,typed,bank)){
          d.miss??={first:typed,at,errors:0};
          d.miss.errors++;storeDraft();feedback(info,typed,false,false,index,n);
          return;
        }
        const row={bank,word,first:d.miss?.first??typed,at:d.miss?.at||at,errors:d.miss?.errors||0};
        d.answers.push(row);delete d.miss;
        let round;
        if(d.answers.length===n){
          if(d.triple)advance('meaning');
          else round=finish();
        }
        if(!round)storeDraft();
        feedback(info,typed,true,row.errors>0,index,n,round);
      }
      find('#wd-form').onsubmit=e=>{
        e.preventDefault();
        const typed=norm(input.value);
        if(!keyboard.test(typed)){notice('请用英文键盘输入，可包含空格、撇号和连字符。');input.focus();return}
        submit(typed);
      };
      on('#wd-show',()=>submit(''));
      play();
    }
    function feedback(info,typed,ok,fixed,i,n,round){
      const [word,meaning,example,hint]=info;
      const next=!ok?'遮住答案，再拼一次':round?'查看本轮成绩':session.stage==='meaning'?'进入翻译练习':'下一个词';
      paint(`<div class="eyebrow">LISTEN & SPELL　/　${i+1} OF ${n}</div>
        <div class="wd-bar"><i style="width:${100*(i+Number(ok))/n}%"></i></div>
        <div class="wd-box wd-quiz ${ok?'':'wd-miss'}">
          <div class="tag ${ok?'done':'draft'}">${ok?fixed?'✓ 订正成功':'✓ 首答正确':typed?'对照一下高亮的字母':'先看一眼，再试一次'}</div>
          <div class="wd-comparison">${ok?'<div class="wd-solution">'+word+'</div>':compared(typed,word)}</div>
          <strong>${esc(meaning)}</strong>${hint?`<p class="wd-tip">${esc(hint)}</p>`:''}
          ${example?`<div class="wd-example" lang="en">${esc(example)}</div>`:''}
          <button id="wd-again" class="quiet">${speaker} 听发音</button><div id="wd-status" class="wd-note" role="status"></div>
          <button class="primary" id="wd-next">${next}　↵</button>
        </div>`);
      const status=find('#wd-status');
      on('#wd-again',()=>speak(prompt(word),false,s=>status.textContent=s));
      on('#wd-next',()=>{stopVoice();if(round)result(round);else if(session.stage==='meaning')contextQuestion();else question()});
      find('#wd-next').focus({preventScroll:true});
    }
    function contextQuestion(){
      const d=session, meaning=d.stage==='meaning', i=d.cursor, n=d.order.length;
      const word=d.order[i], row=d.answers.find(a=>a.word===word);
      const [,gloss,example]=lookup.get(word);
      const sentence=classroomBlanks[word]||example.replace(new RegExp('\\b'+word+'\\b','i'),'_____');
      const alternatives=[...new Set([...shuffle(d.order),...shuffle(names)].map(w=>lookup.get(w)[1]))];
      const choices=shuffle([gloss,...alternatives.filter(g=>g!==gloss).slice(0,3)]);
      const heading=meaning?'选出这个词在句中的意思':'用本组学过的词填空';
      const body=meaning?`<h2 lang="en">${esc(word)}</h2><p lang="en" class="wd-example">${esc(example)}</p>
        <div class="wd-choices">${choices.map((g,j)=>`<button id="wd-option-${j}">${esc(g)}</button>`).join('')}</div>`:
        `<p class="wd-example" lang="en">${esc(sentence)}</p>
        <form id="wd-form" autocomplete="off"><input id="wd-answer" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="en" maxlength="60" placeholder="输入空缺的英文" aria-label="填入单词" required>
        <div class="wd-controls"><button type="submit" class="primary">提交　↵</button><button id="wd-show" type="button" class="quiet">还不会</button></div></form>`;
      paint(`<div class="row between"><div class="eyebrow">${stageLabel(d)}　·　${i+1} / ${n}</div><button id="wd-pause" class="quiet">${trial?'退出试练':'暂停并返回'}</button></div>
        <div class="wd-bar"><i style="width:${100*i/n}%"></i></div>
        <div class="wd-box wd-quiz"><h3>${heading}</h3>${body}<div class="wd-note" id="wd-status" role="status"></div></div>`);
      on('#wd-pause',menu);
      function submit(typed){
        const ok=meaning?typed===gloss:accepted(word,typed,bank);
        const key=d.stage;
        row[key]??={first:typed,ok};
        let round, next='再试一次';
        if(ok){
          next='下一个词';
          if(++d.cursor===n){
            if(meaning){advance('cloze');next='进入句子填空'}
            else{round=finish();next='查看本轮成绩'}
          }
        }
        if(!round)storeDraft();
        paint(`<div class="wd-box wd-quiz">
          <div class="tag ${ok?'done':'draft'}">${ok?row[key].ok?'✓ 首答正确':'✓ 订正成功':'看一眼，再试一次'}</div>
          <div class="wd-comparison">${!ok&&!meaning?compared(typed,word):`<div class="wd-solution">${esc(word)}</div>`}</div>
          <p>${esc(gloss)}</p><div class="wd-example" lang="en">${esc(meaning?example:sentence.replace('_____',word==='furthermore'?'Furthermore':word))}</div>
          <button class="primary" id="wd-next">${next}　↵</button></div>`);
        on('#wd-next',()=>round?result(round):contextQuestion());
        find('#wd-next').focus({preventScroll:true});
      }
      if(meaning)choices.forEach((g,j)=>on('#wd-option-'+j,()=>submit(g)));
      else{
        const input=find('#wd-answer');input.focus({preventScroll:true});
        find('#wd-form').onsubmit=e=>{
          e.preventDefault();
          const typed=norm(input.value);
          if(!keyboard.test(typed)){find('#wd-status').textContent='请用英文键盘输入。';return}
          submit(typed);
        };
        on('#wd-show',()=>submit(''));
      }
    }
    function result(round){
      const answers=round.practices, triple=!!answers[0].cloze;
      const misses=answers.filter(a=>!correct(a)||a.meaning?.ok===false||a.cloze?.ok===false);
      paint(`<div class="eyebrow">ROUND COMPLETE　/　${bankName()}</div><h1>${triple?'三轮完成了！':'这一轮完成了！'}</h1>
        <div class="wd-hero"><div><h2>${scores(answers)}</h2>
        <p>${trial?'试练结束，成绩不会保存。':misses.length?'已订正 '+misses.length+' 个词，明天再来试一试。':'全部一次答对，明天再来复习。'}</p>
        <button id="wd-done">回到单词训练</button></div>${wave}</div>
        <div class="wd-box"><h3>本轮回顾</h3>${review(answers)}</div>
        ${misses.length?'<button id="wd-redo" class="primary">再练本轮错词</button>':''}`);
      on('#wd-done',menu);on('#wd-redo',()=>start(misses.map(a=>a.word),triple,trial));
    }

    const retry=()=>void flush();
    window.addEventListener('online',retry);
    menu();retry();
    return ()=>{active=false;window.removeEventListener('online',retry);stopVoice()};
  }
  return {mount,isWord,progress,plan,names,diff,norm,day,firstScore,banks,contexts,meta,accepted,prompt,keyboard,answerInfo,classroomBlanks};
})();
