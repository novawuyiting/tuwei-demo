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
  const clozeBank=window.WordCloze||{};
  const canFill=w=>!!clozeBank[w];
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
    return [word,[meaning,[...new Set(label.split(' · ').map(item=>item.slice(3)))].join(' / ')].filter(Boolean).join(' · '),example,[hint,other.length?'也接受 '+other.join(' / '):''].filter(Boolean).join(' ')];
  };
  const hasContext=w=>!!lookup.get(w)?.[2];
  const contexts=Object.keys(banks).reduce((out,b)=>{out[b]=banks[b].filter(hasContext);return out},{});
  const valid=a=>a && typeof a.first==='string' && (!a.first||keyboard.test(norm(a.first))) && Number.isFinite(day(a.at)) &&
    ((a.bank||'class')==='class'?names.includes(a.word):meta.has(a.word)&&meta.get(a.word).level===a.bank);
  const firstScore = rows=>rows.filter(correct).length;
  // One timeline per word across classroom, individual levels and the daily queue.
  // A completed three-stage exercise supplies one independent observation per Beijing day.
  function memory(records,now=today()){
    const byWord=new Map();
    const ordered=records.filter(r=>isWord(r)&&!r.sample&&!r.trial&&(!r.status||r.status==='dictation')&&r.completedAt&&day(r.completedAt)<=now)
      .sort((a,b)=>Date.parse(a.completedAt)-Date.parse(b.completedAt)||String(a.id).localeCompare(String(b.id)));
    for(const round of ordered){
      const dateKey=day(round.completedAt);
      for(const a of round.practices||[]){
        if(!valid(a))continue;
        if(!byWord.has(a.word))byWord.set(a.word,{word:a.word,streak:0,missed:0,last:null,due:null,masteredOn:null});
        const state=byWord.get(a.word);
        state.seen=dateKey;state.spellingMiss=!correct(a);
        // finish() only persists a triple after every correction has been answered correctly.
        // The .ok fields describe the first attempt, so false still earns voyage credit.
        if(typeof a.meaning?.ok!=='boolean'||typeof a.cloze?.ok!=='boolean'||state.last===dateKey)continue;
        if(state.last===null){state.collectedOn=dateKey;state.firstRound=round.id}
        state.last=dateKey;
        if(correct(a)&&a.meaning.ok===true&&a.cloze.ok===true){
          state.streak++;
          if(state.streak===3)state.masteredOn=dateKey;
        }else{
          state.streak=0;state.missed++;state.masteredOn=null;
        }
        // Prioritise early recall, then space out maintenance to leave room for new words.
        state.due=dateKey+[1,1,2,10,30,90][Math.min(state.streak,5)];
      }
    }
    const seen=[...byWord.values()].sort((a,b)=>b.seen-a.seen||a.word.localeCompare(b.word));
    const learned=seen.filter(x=>x.streak>=3).sort((a,b)=>b.masteredOn-a.masteredOn);
    const learning=seen.filter(x=>x.streak<3);
    const collected=seen.filter(x=>x.collectedOn!=null);
    return {byWord,seen,learned,learning,collected};
  }
  const dailyPool=[...new Set([...levels.flatMap(b=>contexts[b]||[]),...names])];
  function difficulty(word){
    const band=Math.max(0,levels.indexOf(meta.get(word)?.level));
    return band*3+(word.length<=5?0:word.length<=7?1:2);
  }
  // The same stage boundaries are used for the map and both exercise queues.
  const stageSize=2000, ports=['灯塔湾','椰林岛','鲸歌礁','极光港'];
  const goal=stageSize*ports.length;
  const orderedWords=levels.flatMap(b=>banks[b]||[]).sort((a,b)=>difficulty(a)-difficulty(b));
  const stageOf=new Map(orderedWords.map((w,i)=>[w,Math.floor(i/stageSize)]));
  const number=n=>n.toLocaleString('en-US');
  const tier=w=>(stageOf.get(w)??0)*20+difficulty(w);
  const flags=[10,25,50,100,200,350,500,750,1000,1250,1500,1750,2000];
  function voyage(report){
    const stages=ports.map((name,i)=>{
      const here=x=>(stageOf.get(x.word)??0)===i;
      const learned=report.learned.filter(here),learning=report.learning.filter(here);
      const size=orderedWords.slice(i*stageSize,(i+1)*stageSize).length;
      const ready=dailyPool.filter(w=>stageOf.get(w)===i).length;
      const count=report.collected.filter(here).length;
      const next=flags.find(n=>n>count);
      return {name,learned,learning,seen:learned.length+learning.length,count,next,size,ready,flags:flags.filter(n=>n<=count).length};
    });
    // The boat traces the total distance. Individual islands report only their own words.
    const nextStage=stages.findIndex(s=>s.count<s.ready);
    return {stages,seen:report.seen.length,total:report.collected.length,active:nextStage===-1?3:nextStage};
  }
  function seaChart(v){
    const {total,stages}=v;
    const stops=[[41,150],[161,151],[340,121],[527,161],[728,124]];
    const frac=Math.min(total/stageSize,ports.length),i=Math.min(ports.length-1,Math.floor(frac));
    // Place early flags closer together in word count so a small gain is visible on the chart.
    const t=Math.sqrt(frac-i);
    const [x,y]=stops[i], [u,z]=stops[i+1];
    const cx=(x+u)/2,cy=(y+z)/2+(i%2?44:24);
    const bx=(1-t)**2*x+2*(1-t)*t*cx+t*t*u,by=(1-t)**2*y+2*(1-t)*t*cy+t*t*z;
    const line=stops.slice(1).map(([b,c],j)=>{
      const [a,d]=stops[j];
      return `Q${(a+b)/2} ${(c+d)/2+(j%2?44:24)} ${b} ${c}`;
    });
    const shore=(x,y,theme,art,j)=>`<g transform="translate(${x} ${y})">
      <ellipse rx="71" ry="20" cy="6" fill="#65c4be" opacity=".34"/>
      <ellipse rx="63" ry="17" cy="4" fill="none" stroke="#fbfff0" stroke-width="3" stroke-dasharray="103 15 35 6"/>
      <path d="M-54 2Q-51-8-33-10L22-10Q50-8 54 1Q51 14 5 14Q-45 14-54 2" fill="#e5a961"/>
      <ellipse rx="54" ry="11" fill="#ffe0a0"/><ellipse rx="43" ry="8" cy="-4" fill="${theme}"/>
      ${art}
      ${stages[j].flags?`<g transform="translate(38 -3)"><path d="M0 0V-38" stroke="#285656" stroke-width="3"/><path d="M0-38L26-30L0-22Z" fill="#f26545" stroke="white" stroke-width="1.5"/></g>`:''}
      </g>`;
    return `<svg class="wd-sea" viewBox="0 0 800 202" role="img" aria-label="四段航程，已收集 ${number(total)} 个单词，目的地 8,000 词">
      <defs>
        <linearGradient id="wd-lagoon" x2="0" y2="1"><stop stop-color="#dcf4ee"/><stop offset="1" stop-color="#9adee0"/></linearGradient>
        <pattern id="wd-ripple" width="127" height="46" patternUnits="userSpaceOnUse">
          <path d="M8 15q5 4 10 0t10 0m56 20h12m5 0h5" stroke="#fff" opacity=".7" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        </pattern>
        <g id="wd-palm"><path d="M0 0Q-9-24 2-45" stroke="#915b35" fill="none" stroke-width="6"/>
          <path d="M2-44Q-11-66-31-48Q-13-51 2-44Q-23-48-22-25Q-12-39 2-44Q20-44 25-27Q30-48 2-44Q16-58 32-49Q18-68 2-44" fill="#196b55"/>
          <path d="M2-44Q-6-59 5-73Q12-57 2-44Q-14-39-9-21Q-1-31 2-44" fill="#41a45f"/>
          <circle r="4" cx="2" cy="-42" fill="#f5a64e"/></g>
        <g id="wd-pine"><path d="M0 0V-15" stroke="#745636" stroke-width="4"/><path d="M0-44L-10-22H-6L-15-7H15L6-22H10Z" fill="#216b61"/><path d="M0-44L0-7H15L6-22H10Z" fill="#104d4c"/></g>
        <g id="wd-birds" fill="none" stroke="#397779" stroke-width="2.6" stroke-linecap="round"><path d="M0 0q6-3 12 4q3-8 10-8m5 15q4-2 8 2q3-5 7-5"/></g>
      </defs>
      <rect width="800" height="202" fill="url(#wd-lagoon)"/><rect width="800" height="202" fill="url(#wd-ripple)"/>
      <path d="M-10 28Q170-4 203 37T460 50T830 22M-10 35Q170 3 203 44T460 57T830 29" stroke="#f6fff4" stroke-width="2" opacity=".45" fill="none"/>
      <use href="#wd-birds" x="37" y="49"/><use href="#wd-birds" x="394" y="42"/><use href="#wd-birds" x="576" y="61"/>
      <path d="M41 150 ${line.join(' ')}" stroke="#458d91" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="4 10" fill="none"/>
      <path d="M41 150 ${line.slice(0,i).join(' ')} Q${x+t*(cx-x)} ${y+t*(cy-y)} ${bx} ${by}" stroke="#136b61" stroke-width="4" fill="none"/>
      ${shore(131,105,'#82bd77',`<use href="#wd-pine" transform="translate(-29 -4) scale(.77)"/><use href="#wd-pine" x="20" y="-6"/>
        <path fill="#fffaf0" d="M-16-5L-10-55H7L13-5Z"/><path fill="#f3684d" d="M-13-37H9L11-23H-14ZM-17-57H13V-51H-17Z"/>
        <path fill="#205566" d="M-11-57V-72H7V-57ZM-5-5V-15Q-1-20 3-15V-5Z"/><path fill="#ffda79" d="M-7-68H3V-59H-7Z"/>
        <path d="M-17-71L-2-83L13-71Z" fill="#e65d43"/><path d="M-9-68L-76-81V-54L-9-61Z" fill="#fff4b2" opacity=".76"/>`,0)}
      ${shore(306,79,'#94cf67',`<use href="#wd-palm" transform="translate(7 -4) rotate(18) scale(.93)"/><use href="#wd-palm" transform="translate(-9 -5) rotate(-21) scale(.7)"/>
        <path d="M-38-3Q-39-22-23-10Q-9-26-5-7Q13-15 26-4Z" fill="#399161"/>
        <circle cx="-25" cy="-12" r="3" fill="#ff8254"/><circle cx="11" cy="-7" r="3" fill="#ffd45e"/>`,1)}
      ${shore(497,114,'#7ab8ae',`<path d="M-37-5L-11-53L0-38L15-64L39-5Z" fill="#6685a4"/>
        <path d="M-11-53L-23-29L-11-35L-4-28L0-38ZM15-64L2-39L15-45L26-34Z" fill="#fffdf1"/>
        <path d="M-42-3Q-26-26-8-11Q7-25 24-6Z" fill="#4b9b7f"/><use href="#wd-pine" transform="translate(-28 -5) scale(.7)"/>`,2)}
      <g transform="translate(420 95)"><path d="M-18 0Q-18-19 3-18Q15-16 21-7Q27-2 34-6Q28-15 34-19L39-12L50-15Q49-5 39-5Q24 12-3 9Q-17 8-18 0" fill="#36769c"/><path d="M-16 3Q1 2 19 5Q-6 15-16 3" fill="#fff9de"/><circle cx="-7" cy="-6" r="2" fill="#173f59"/>
      <path d="M-1-23Q-4-35-12-32M2-24Q2-37 10-36" stroke="#41aabb" stroke-width="3" fill="none" stroke-linecap="round"/></g>
      ${shore(689,82,'#76b597',`<path d="M-49-5L-21-61L-7-38L9-75L43-4Z" fill="#6683a0"/>
        <path d="M9-75L-9-34L4-42L12-33L18-47L27-37ZM-21-61L-36-31L-20-42L-12-32L-7-38Z" fill="#fffdf5"/>
        <use href="#wd-pine" x="-32" y="-4"/><use href="#wd-pine" transform="translate(25 -5) scale(.77)"/>
        <path d="M-15-5V-23H9V-5Z" fill="#fff4ca"/><path d="M-20-22L-3-38L15-22Z" fill="#e55b42"/><path d="M-7-5V-18H0V-5Z" fill="#22535a"/>`,3)}
      <g transform="translate(${bx} ${by})"><ellipse rx="28" ry="5" cy="7" fill="#5bafaf"/><g class="wd-boat">
        <path d="M0-43V0" stroke-width="3" stroke="#285555"/><path d="M-3-38L-24-5H-3Z" fill="#fffaf0" stroke="#498782" stroke-width="1.4"/>
        <path d="M3-33Q17-19 21-5H3Z" fill="#ffc451"/><path d="M0-45L16-40L0-35Z" fill="#fa6442"/>
        <path d="M-28-3H28L17 8H-18Z" fill="#b44735"/><path d="M-28-4H28L24 0H-25Z" fill="#ff7950"/>
        <path d="M-31 7q6 4 12 0t12 0t12 0t12 0t12 0" stroke="#fff" stroke-width="2.5" fill="none"/></g></g>
      </svg>`;
  }

  // Repeatable random ordering across devices until the next Beijing midnight.
  function dailyPlan(records,now=today(),student=''){
    const past=records.filter(r=>day(r.completedAt)<now);
    const {byWord}=memory(past,now);
    let state=17;
    for(const c of student+'|'+now)state=(Math.imul(state,31)+c.charCodeAt(0))>>>0;
    const pick=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state};
    const mixed=dailyPool.map(word=>({word,rank:pick(),tier:tier(word),info:byWord.get(word)}))
      .sort((a,b)=>a.rank-b.rank);
    const due=mixed.filter(x=>x.info?.due!=null&&x.info.due<=now)
      .sort((a,b)=>a.info.due-b.info.due||b.info.missed-a.info.missed);
    const fresh=mixed.filter(x=>x.info?.last==null).sort((a,b)=>a.tier-b.tier);
    const reserve=mixed.filter(x=>x.info?.due>now).sort((a,b)=>a.info.due-b.info.due);
    const quota=due.length>8?6:due.length>5?5:4;
    const chosen=[...due.slice(0,quota),...fresh,...due.slice(quota),...reserve].slice(0,7);
    return chosen.sort((a,b)=>a.tier-b.tier||a.rank-b.rank).map(x=>x.word);
  }
  function isDaily(r){
    return r.practices?.length===7&&r.practices.every(a=>valid(a)&&a.daily===true&&a.meaning&&a.cloze);
  }
  const wordBank=w=>names.includes(w)?'class':meta.get(w).level;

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
  const storageKey=member=>'aeas-words-v1:'+JSON.stringify([member.familyId,member.studentId,member.uid]);
  function dailyStatus(member,cloud,now=today()){
    let local;
    if(member.role==='student'){
      try{local=JSON.parse(localStorage.getItem(storageKey(member)))}catch{}
    }
    // A daily stamp and a calendar mark always come from the same completed round.
    const days=new Set();
    function collect(rows){
      for(const r of rows){
        if(r.sample||!isWord(r)||r.status!=='dictation'||!isDaily(r)||!r.completedAt)continue;
        const n=day(r.completedAt);
        if(n<=now)days.add(n);
      }
    }
    collect(cloud);
    const synced=days.has(now);
    collect(local?.pending||[]);
    const done=days.has(now);
    const pending=done&&!synced;
    const d=local?.drafts?.daily;
    const draft=!!(!done&&d&&(day(d.created)===now||d.answers.length||d.miss)&&
      !cloud.some(r=>!r.sample&&isWord(r)&&isDaily(r)&&Date.parse(r.completedAt)>=Date.parse(d.created)));
    const steps=done?3:draft?['listen','meaning','cloze'].indexOf(d.stage):0;
    return {days,done,steps,draft,pending,cursor:draft?(steps===0?d.answers.length:d.cursor):0};
  }
  function mount({root,member,cloud,send,reload,task=false,goHome}){
    const parent=member.role==='parent';
    const key=storageKey(member);
    let local={pending:[],draft:null}, storage=true, active=true, syncing=false, failed=false, justSynced=false;
    try{if(!parent)local=JSON.parse(localStorage.getItem(key))||local}catch{storage=false}
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(local));storage=true}catch{storage=false}};
    const find=sel=>root.querySelector(sel);
    const on=(sel,fn)=>{const el=find(sel);if(el)el.onclick=fn};
    const rounds=()=>[...new Map([...local.pending,...cloud].filter(r=>isWord(r)&&!r.sample).map(r=>[r.id,r])).values()].sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt));
    local.drafts??={};
    if(local.draft){local.drafts.class=local.draft;delete local.draft}
    let bank='daily';
    let trial=false, session=null;
    const storeDraft=()=>{if(!trial){local.drafts[bank]=session;save()}};
    const sessionBank=w=>bank==='daily'||bank==='extra'?wordBank(w):bank;
    function syncInfo(){
      if(!active||parent)return;
      const el=find('[data-sync]');
      if(!el)return;
      if(trial){el.textContent='试练 · 不保存成绩，不影响今日任务';return}
      const syncedToday=cloud.some(r=>!r.sample&&isWord(r)&&isDaily(r)&&day(r.completedAt)===today());
      el.textContent=(!storage?'本机保存不可用，请保持页面打开。 ':'')+(failed?'暂未同步，联网后点击重试':local.pending.length?'正在同步听写成绩…':justSynced?'成绩已同步到家长端':syncedToday?'今日 7 词已同步到家长端':'完成全部所选练习后同步到家长端');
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
    let clearQuestion=()=>{};
    function paint(content){
      clearQuestion();clearQuestion=()=>{};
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
        return `<details class="wd-log"><summary>${isDaily(r)?'每日 7 词 · ':''}${esc(new Date(r.completedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))}　${scores(answers)}</summary>${review(answers)}</details>`;
      }).join('');
    }
    const stageNames={listen:'听写',meaning:'翻译',cloze:'填空'};
    const stageLabel=d=>d.triple?`${Object.keys(stageNames).indexOf(d.stage)+1} / 3 · ${stageNames[d.stage]}`:'听写';
    const credits='<details class="wd-note"><summary>词表来源</summary>CEFR-J 分级供学习参考，不代表 AEAS 官方要求。释义和例句由本站补充。<br>The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. © Tono Laboratory, TUFS. <a href="http://www.cefr-j.org/download.html">原始词表</a> · <a href="https://github.com/openlanguageprofiles/olp-en-cefrj">Open Language Profiles</a></details>';
    function chartHTML(v,gained,practised){
      return `<section class="wd-chart" aria-label="单词航海图">
        <div class="wd-maphead"><div><h2>单词航海图</h2>
          <span>今天练了 <b>${practised}</b> 词 · 累计练过 <b>${number(v.seen)}</b> 词${gained?' · 今天新收集 '+gained+' 词！':''}</span></div>
          <div class="wd-distance"><strong>${number(v.total)}</strong> / ${number(goal)} 词<small>已收集 / 远航目标</small></div>
        </div>
        <div class="wd-waters">${seaChart(v)}
          ${v.stages.map((s,i)=>`<button class="wd-land" id="wd-land-${i}" tabindex="-1" aria-label="查看${s.name}的航海日志" style="left:${[16,38,62,86][i]}%"></button>`).join('')}
        </div>
        <div class="wd-ports" role="group" aria-label="四段航程">${v.stages.map((s,i)=>`<button id="wd-port-${i}" aria-pressed="${i===v.active}" aria-controls="wd-port-log">
          <small>第${'一二三四'[i]}站</small><b>${s.name}</b><span>练过 ${number(s.seen)} 词</span><small>收集 ${number(s.count)} / 2,000</small>
          <i><i style="width:${s.count/stageSize*100}%;min-width:${s.count?3:0}px"></i></i></button>`).join('')}
        </div>
        <div id="wd-port-log" aria-live="polite"></div>
        ${parent?`<p class="wd-capacity">远航目标共 8,000 词。已收录 ${number(orderedWords.length)} 词，其中 ${dailyPool.length} 词有完整三轮练习。第 4 站还需补充 ${number(goal-orderedWords.length)} 词。</p>`:''}
      </section>`;
    }
    function bindChart(v){
      const show=i=>{
        const s=v.stages[i];
        v.stages.forEach((_,j)=>find('#wd-port-'+j)?.setAttribute?.('aria-pressed',String(i===j)));
        const last=s.next&&s.flags?flags[s.flags-1]:0;
        const gap=s.next?s.next-last:1;
        const fill=s.next?(s.count-last)/gap:1;
        const tag=s.next?(s.flags?'下一面旗':'第一面旗'):'已抵达';
        const label=s.next?`再收集 ${number(s.next-s.count)} 个新词，就能升起${s.flags?'下一':'第一'}面旗！`:'这段航程的旗帜已全部升起！';
        const known=s.learned.map(x=>`<span>${esc(x.word)}</span>`);
        const panel=find('#wd-port-log');
        panel.innerHTML=`<div class="wd-island">
          <div class="wd-flag"><svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true"><path d="M5 24V2" stroke="#315655" stroke-width="2.4" stroke-linecap="round"/><path d="M6 3Q10 0 15 3T23 3L20 9L23 14Q19 17 14 14T6 14Z" fill="#e8623d"/></svg></div>
          <div class="wd-steps"><b>${s.name} · ${tag}</b><span>已收集 ${number(s.count)} / ${number(s.next||stageSize)} 词</span>
          <div class="wd-mile" role="progressbar" aria-label="${tag}进度" aria-valuemin="${last}" aria-valuemax="${s.next||stageSize}" aria-valuenow="${s.count}"><i style="width:${100*fill}%"></i></div>
          <p>${label}</p><p>这一站练过 ${s.seen} 词。三轮都答对就能收集，订正也算！每个词只收一次。</p></div></div>
          <details class="wd-port-words"><summary>${s.name}的航海日志 · 已记住 ${s.learned.length} 词 · 巩固中 ${s.learning.length} 词</summary>
          <p>这一站收录了 ${number(s.size)} 个词，其中 ${s.ready} 个可练三轮。${s.size<stageSize?'其余词还在准备中。':''}</p>
          <div class="wd-chips">${known.length?known.join(''):'记住的单词会收藏在这里。'}</div>
          ${s.learning.length?`<p>巩固中</p><div class="wd-chips">${s.learning.map(x=>`<span>${esc(x.word)} · ${x.last===null?'仅听写':x.streak?x.streak+'/3 天':'已收集'}</span>`).join('')}</div>`:''}</details>`;
      };
      v.stages.forEach((_,i)=>{
        on('#wd-port-'+i,()=>show(i));
        on('#wd-land-'+i,()=>show(i));
      });
      show(v.active);
    }

    function menu(){
      trial=false;session=null;stopVoice();
      window.speechSynthesis?.getVoices();
      const now=today(), all=rounds(), report=memory(all,now);
      const done=all.find(r=>isDaily(r)&&day(r.completedAt)===now);
      const prior=local.drafts.daily;
      if(!parent&&prior){
        const synced=all.some(r=>isDaily(r)&&Date.parse(r.completedAt)>=Date.parse(prior.created));
        const unopened=day(prior.created)<now&&!prior.answers.length&&!prior.miss;
        if(synced||unopened){delete local.drafts.daily;save()}
      }
      const draft=local.drafts.daily;
      const daily=done?done.practices.map(a=>a.word):draft?.order||dailyPlan(all,now,member.studentId||member.familyId);
      const activeDraft=draft&&!done;
      const count=activeDraft?(draft.stage==='listen'?draft.answers.length:draft.cursor):0;
      const title=done?'今天的 7 个词练完了！':activeDraft?'继续今天的 7 个词':'今天的 7 个词';
      const action=activeDraft?'继续'+stageNames[draft.stage]:'开始三轮练习';
      const summary=done?scores(done.practices):activeDraft?stageLabel(draft)+' · 已答 '+count+' / 7 词':'① 听写　② 选中文义　③ 四选一填空';
      const {learned,learning,seen}=report;
      const gained=report.collected.filter(x=>x.collectedOn===now).length;
      const map=voyage(report);
      const wordsList=(key,title,items,empty)=>`<details class="wd-log wd-vocab"><summary>${title} · ${items.length} 词</summary>
        <div id="wd-list-${key}">${items.length?'':empty}</div>${items.length>30?`<button class="quiet" id="wd-more-${key}">显示更多</button>`:''}</details>`;
      const older=Object.entries(local.drafts).filter(([k,v])=>v&&k!=='daily');
      const canLoad=levels.every(b=>banks[b])&&window.WordContext&&dailyPool.every(canFill);
      const ready=canLoad&&(!draft||draft.order.every(hasContext));
      const pool=orderedWords;
      const extra=shuffle((pool.length?pool:names).filter(w=>!report.byWord.has(w)&&!daily.includes(w)))
        .sort((a,b)=>tier(a)-tier(b)).slice(0,7);
      const weak=learning.filter(x=>x.last===null?x.spellingMiss:x.streak===0).slice(0,7).map(x=>x.word);
      const notices=older.map(([k,d],i)=>`<button id="wd-resume-${i}" ${d.order.some(w=>!lookup.has(w)||(d.triple&&(!hasContext(w)||!canFill(w))))?'disabled':''}>继续${stageNames[d.stage||'listen']} · ${d.order.length} 词</button>`).join('');
      paint(`<div class="eyebrow">DAILY WORDS　/　${date(now)}</div>
        <div class="row between"><h1>${parent?'单词训练记录':'单词训练'}</h1><button id="wd-refresh" class="quiet">刷新进度</button></div>
        ${!canLoad?'<p class="muted">部分词库未加载，请联网刷新页面。</p>':''}
        ${parent?`<p class="wd-note">${done?'今日已完成 · '+summary:'今天还没有收到每日 7 词的练习记录。'}</p>`:
        `<div class="wd-hero wd-today"><div><h2>${title}</h2><p>${summary}</p>
        ${done?'<button id="wd-recap">回顾今天的单词 →</button>'+(ready?' <button id="wd-replay">重练今日填空 · 不计成绩</button>':''):`<button id="wd-daily" ${!ready?'disabled':''}>${speaker} ${action} →</button>`}</div>${wave}</div>`}
        ${canLoad?chartHTML(map,gained,seen.filter(x=>x.seen===now).length):'<p>已收集 '+map.total+' / 8,000 词</p>'}
        <section class="wd-box wd-memory" aria-label="掌握记录">
          <div class="row between"><h3>单词本</h3><span class="wd-gain">练过 ${number(seen.length)} 个词</span></div>
          <p class="wd-note">听写、翻译和填空连续 3 个练习日都一次答对，就算「已记住」。复习答错会回到「巩固中」，收集的单词和旗帜都会保留。</p>
          ${wordsList('known','已记住',learned,'坚持复习，记住的单词会出现在这里。')}
          ${wordsList('learning','巩固中',learning,'练完今天的单词，这里就会显示进度。')}
        </section>
        ${parent?'':`${notices?`<div class="wd-options">${notices}</div>`:''}
        <details class="wd-box wd-extras"><summary>更多练习</summary><div class="wd-options">
          <button id="wd-preview" class="quiet" ${canLoad?"":"disabled"}>试练三轮 · 不计成绩</button>
          <button id="wd-start" ${local.drafts.extra?'disabled':''}>额外听写 · ${extra.length||7} 词</button>
          ${weak.length?`<button id="wd-weak" ${local.drafts.extra?'disabled':''}>只练错词 · ${weak.length} 词</button>`:''}
          </div><p class="wd-note">额外听写覆盖完整词库，只计入练过的词。每日任务不变。</p>
        </details>`}
        <div class="wd-box"><h3>最近练习</h3>${historyRows(all.slice(0,12))||'<p class="muted">完成练习后，在这里查看首答和订正结果。</p>'}</div>
        ${credits}`);
      function addList(key,items){
        let limit=0;
        function more(){
          if(!items.length)return;
          limit+=30;
          find('#wd-list-'+key).innerHTML=items.slice(0,limit).map(x=>`<div class="wd-item"><div><b>${esc(x.word)}</b> <small>${esc(lookup.get(x.word)[1])}</small></div>
            <span>${x.streak>=3?date(x.masteredOn)+' 记住':x.last===null?'仅练过听写':x.streak?x.streak+' / 3 天':'已收集'}${x.due===null?'':x.due<=now?' · 待复习':' · '+date(x.due)+' 起复习'}</span></div>`).join('');
          if(limit>=items.length&&find('#wd-more-'+key))find('#wd-more-'+key).hidden=true;
        }
        more();on('#wd-more-'+key,more);
      }
      if(canLoad)bindChart(map);
      addList('known',learned);addList('learning',learning);
      on('#wd-refresh',reload);
      if(parent)return;
      on('#wd-daily',()=>{if(today()!==now)return menu();start(daily,true,false,'daily')});
      on('#wd-recap',()=>result(done));
      on('#wd-replay',()=>{
        if(today()!==now)return menu();
        trial=true;bank='daily';
        session={replay:true,order:shuffle(daily),stage:'cloze',cursor:0,triple:true,answers:daily.map(word=>({word}))};
        contextQuestion();
      });
      on('#wd-preview',()=>start(shuffle(dailyPool.filter(w=>!daily.includes(w))).slice(0,3),true,true));
      on('#wd-start',()=>start(extra.length?extra:shuffle(pool.length?pool:names).slice(0,7)));
      on('#wd-weak',()=>start(weak));
      older.forEach(([k,d],i)=>on('#wd-resume-'+i,()=>start(d.order,d.triple,false,k)));
    }
    function start(list,triple=false,preview=false,slot='extra'){
      if(parent||!list.length)return;
      trial=preview;
      bank=slot;
      session=(!trial&&local.drafts[bank])||{order:slot==='daily'?list.slice():shuffle(list),answers:[],created:new Date().toISOString(),stage:'listen',triple};
      session.stage??='listen';
      if(slot==='daily'&&!trial)storeDraft();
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
      const word=d.order[index], source=sessionBank(word), info=answerInfo(word,source);
      const special=source==='class'?(word==='practise'?'英式拼写 · 动词':word==='object'?'名词':''):
        (cues[word]||[meta.get(word).label.split(' · ')[0].slice(3),word.includes(' ')?'短语，注意空格':'',word.includes('-')?'含连字符':''].filter(Boolean).join(' · '));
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
        if(!accepted(word,typed,sessionBank(word))){
          d.miss??={first:typed,at,errors:0};
          d.miss.errors++;storeDraft();feedback(info,typed,false,false,index,n);
          return;
        }
        const row={bank:source,daily:bank==='daily',word,first:d.miss?.first??typed,at:d.miss?.at||at,errors:d.miss?.errors||0};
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
      let submitted=false;
      const [sentence,zh,...others]=clozeBank[word]||[];
      if(!meaning&&!sentence){
        paint('<p>这道题还没加载好，请联网刷新后继续。</p><button id="wd-pause">返回</button>');
        on('#wd-pause',menu);return;
      }
      const choices=meaning
        ? shuffle([gloss,...[...new Set([...shuffle(d.order),...shuffle(names)].map(w=>lookup.get(w)[1]))].filter(g=>g!==gloss).slice(0,3)])
        : shuffle([word,...others]);
      const heading=meaning?'选出这个词在句中的意思':'选一个最合适的词填空';
      const body=meaning?`<h2 lang="en">${esc(word)}</h2><p lang="en" class="wd-example">${esc(example)}</p>
        <div class="wd-choices">${choices.map((g,j)=>`<button id="wd-option-${j}">${esc(g)}</button>`).join('')}</div>`:
        `<p id="wd-cloze" class="wd-example" lang="en">${esc(sentence)}</p>
         <div class="wd-hints"><span>长按英文句子看提示</span><button id="wd-hint" aria-controls="wd-zh" aria-expanded="false">看中文</button></div>
         <div id="wd-zh" class="wd-zh" aria-live="polite" hidden></div>
         <div class="wd-choices wd-abcd" lang="en">${choices.map((g,j)=>`<button id="wd-option-${j}"><b>${'ABCD'[j]}</b> ${esc(g)}</button>`).join('')}</div>
         <div class="wd-note">点击选项，或按键盘 A / B / C / D</div>`;
      paint(`<div class="row between"><div class="eyebrow">${stageLabel(d)}　·　${i+1} / ${n}</div><button id="wd-pause" class="quiet">${trial?'退出试练':'暂停并返回'}</button></div>
        <div class="wd-bar"><i style="width:${100*i/n}%"></i></div>
        <div class="wd-box wd-quiz"><h3>${heading}</h3>${body}<div class="wd-note" id="wd-status" role="status"></div></div>`);
      on('#wd-pause',menu);
      function submit(typed){
        if(submitted||!active)return;
        submitted=true;
        const ok=typed===(meaning?gloss:word);
        const key=d.stage;
        row[key]??={first:typed,ok};
        let round, next='再试一次';
        if(ok){
          next='下一个词';
          if(++d.cursor===n){
            if(meaning){advance('cloze');next='进入四选一填空'}
            else{round=finish();next='查看本轮成绩'}
          }
        }
        if(!round)storeDraft();
        paint(`<div class="wd-box wd-quiz">
          <div class="tag ${ok?'done':'draft'}">${ok?row[key].ok?'✓ 首答正确':'✓ 订正成功':'看一眼，再试一次'}</div>
          <div class="wd-comparison">${!ok&&!meaning?`<p>你选了 ${esc(typed)}，这里用</p>`:''}<div class="wd-solution">${esc(word)}</div></div>
          <p>${esc(gloss)}</p><div class="wd-example" lang="en">${meaning?esc(example):esc(sentence).replace('_____',`<strong>${esc(/(?:^|[.?!] )_____/.test(sentence)?word[0].toUpperCase()+word.slice(1):word)}</strong>`)}</div>
          ${meaning?'':`<p class="wd-zh">${esc(zh).replace(/\[([^\]]+)\]/,'<strong>$1</strong>')}</p>`}
          <button class="primary" id="wd-next">${next}　↵</button></div>`);
        on('#wd-next',()=>round?result(round):contextQuestion());
        find('#wd-next').focus({preventScroll:true});
      }
      choices.forEach((g,j)=>on('#wd-option-'+j,()=>submit(g)));
      if(meaning)return;
      const line=find('#wd-cloze'),hint=find('#wd-hint'),text=find('#wd-zh');
      const show=visible=>{
        text.textContent=visible?zh.replace(/\[[^\]]+\]/,'_____'):'';
        text.hidden=!visible;
        hint.textContent=visible?'收起中文':'看中文';
        hint.setAttribute?.('aria-expanded',String(visible));
      };
      let timer,x,y;
      const cancel=()=>{clearTimeout(timer);timer=null};
      hint.onclick=()=>show(text.hidden);
      line.onpointerdown=e=>{
        cancel();
        if(e.button!==0||e.isPrimary===false)return;
        x=e.clientX;y=e.clientY;
        timer=setTimeout(()=>show(true),450);
      };
      line.onpointermove=e=>{if(timer&&Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};
      line.onpointerup=line.onpointerleave=line.onpointercancel=cancel;
      line.oncontextmenu=e=>e.preventDefault();
      const choose=e=>{
        if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing||!/^([abcd])$/i.test(e.key))return;
        e.preventDefault();submit(choices['ABCD'.indexOf(e.key.toUpperCase())]);
      };
      document.addEventListener?.('keydown',choose);
      clearQuestion=()=>{cancel();document.removeEventListener?.('keydown',choose)};
    }
    function result(round){
      if(trial&&session?.replay){
        const n=session.answers.filter(a=>a.cloze.ok).length;
        paint(`<div class="wd-box wd-quiz"><h2>今日填空重练完成</h2><p>首答正确 ${n} / ${session.answers.length} · 原有成绩不变</p>
          <button class="primary" id="wd-done">回到单词训练</button></div>`);
        on('#wd-done',menu);return;
      }
      const report=memory(rounds());
      const added=report.collected.filter(x=>x.firstRound===round.id).length;
      const answers=round.practices, triple=!!answers[0].cloze;
      const misses=answers.filter(a=>!correct(a)||a.meaning?.ok===false||a.cloze?.ok===false);
      paint(`<div class="eyebrow">ROUND COMPLETE</div><h1>${triple?'三轮完成了！':'这一轮完成了！'}</h1>
        <div class="wd-hero"><div><h2>${scores(answers)}</h2>
        <p>${trial?'试练结束，成绩不会保存。':misses.length?'已订正 '+misses.length+' 个词，明天再来试一试。':'全部一次答对，明天再来复习。'}</p>
        ${goHome&&!trial&&isDaily(round)?'<button id="wd-home">回到首页 · 查看集章 →</button> ':''}<button id="wd-done">回到单词训练</button></div>${wave}</div>
        ${trial?'':`<p class="wd-total-note">${triple?(added?'本轮新收集 <b>'+added+'</b> 个词':'本轮巩固了 <b>'+answers.length+'</b> 个词'):'本轮听写了 <b>'+answers.length+'</b> 个词'} · 累计收集 <b>${report.collected.length}</b> 个词</p>`}
        <div class="wd-box"><h3>本轮回顾</h3>${review(answers)}</div>
        ${misses.length?'<button id="wd-redo" class="primary">再练本轮错词 · 不计成绩</button>':''}`);
      on('#wd-home',goHome);on('#wd-done',menu);on('#wd-redo',()=>start(misses.map(a=>a.word),triple,true));
    }

    let lastDay=today();
    function checkDay(){
      if(!active||lastDay===today())return;
      lastDay=today();
      if(!session)menu();
    }
    const timer=window.setInterval?.(checkDay,30000);
    document.addEventListener?.('visibilitychange',checkDay);
    const retry=()=>void flush();
    window.addEventListener('online',retry);
    menu();retry();
    if(task&&!parent){
      const button=find('#wd-recap')||find('#wd-daily');
      if(button&&!button.disabled)button.onclick();
    }
    return ()=>{
      active=false;clearQuestion();window.clearInterval?.(timer);
      document.removeEventListener?.('visibilitychange',checkDay);
      window.removeEventListener('online',retry);stopVoice();
    };
  }
  return {mount,dailyStatus,isWord,progress,plan,names,diff,norm,day,firstScore,banks,contexts,meta,accepted,prompt,keyboard,answerInfo,memory,dailyPlan,difficulty,isDaily,stageOf,voyage,seaChart};
})();
