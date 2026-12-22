// Calendar dates are Beijing civil days. UTC here is only a convenient day index.
window.ReadingStreak = (() => {
  const DAY = 86400000;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone:'Asia/Shanghai', year:'numeric', month:'numeric', day:'numeric'
  });
  function dayNumber(value) {
    const date = new Date(value);
    if (value == null || !Number.isFinite(date.getTime())) return NaN;
    const parts = Object.fromEntries(formatter.formatToParts(date).map(p => [p.type, p.value]));
    return Date.UTC(+parts.year, parts.month - 1, +parts.day) / DAY;
  }
  function summary(rows, now = new Date()) {
    const today = dayNumber(now), days = new Set();
    for (const r of rows) {
      if (r.sample || r.status !== 'finished') continue;
      const n = dayNumber(r.completedAt || r.created);
      if (n <= today) days.add(n);
    }
    return totals(days,today);
  }
  function learning(reading,wordDays) {
    const days = new Set([...reading.days,...wordDays]);
    return {...totals(days,reading.today),readingDays:reading.days,wordDays};
  }
  function totals(days,today) {
    let best = 0, current = 0, last;
    for (const n of [...days].sort((a,b) => a-b)) {
      current = n === last + 1 ? current + 1 : 1;
      best = Math.max(best, current);
      last = n;
    }
    if (last < today - 1) current = 0;
    return {days,today,best,current,done:days.has(today)};
  }
  function calendar({days,today,readingDays,wordDays}, offset) {
    const now = new Date(today * DAY);
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()+offset, 1));
    const y = start.getUTCFullYear(), m = start.getUTCMonth()+1;
    const end = Date.UTC(y,m,1)/DAY, first = start.getTime()/DAY;
    let cells = '', count = 0;
    for (let n = first; n < end; n++) {
      const d = n-first+1, done = days.has(n), isToday = n === today;
      if (done) count++;
      const words = wordDays?.has(n), both = words && readingDays.has(n);
      const detail = !wordDays || !done ? '' : both ? ' · 阅读和单词都完成' : words ? ' · 单词' : ' · 阅读';
      const label = `${m}月${d}日${isToday?' 今天':''}${done?' 已打卡':n<today?' 未打卡':''}${detail}`;
      cells += `<span role="img" aria-label="${label}" title="${label}"
        class="rs-date${done?' rs-done':''}${both?' rs-both':words?' rs-words':''}${n>today?' rs-future':''}"
        ${isToday?'aria-current="date"':''} ${d===1?'style="grid-column:'+((start.getUTCDay()+6)%7+1)+'"':''}>${d}</span>`;
    }
    return `<div class="rs-head">
      <strong aria-live="polite">${y} 年 ${m} 月</strong><small>打卡 ${count} 天</small>
      <button type="button" data-month="0" ${offset===0?'disabled':''}>本月</button>
      <button type="button" data-month="-1" aria-label="上个月">‹</button>
      <button type="button" data-month="1" aria-label="下个月" ${offset===0?'disabled':''}>›</button>
    </div><div class="rs-dates">${[...'一二三四五六日'].map(w=>'<small>'+w+'</small>').join('')}${cells}</div>
    <div class="rs-key">${wordDays?'<i></i>阅读<i class="rs-word-dot"></i>单词<b aria-hidden="true">★</b>两项都完成':'<i></i>已打卡'}<i class="rs-today-dot"></i>今天<span>北京时间</span></div>`;
  }
  function message({current,done,best,today,wordDays,readingDays}, parent) {
    if (wordDays) {
      if (!done) return parent ? '今天还没有新的打卡。' : current
        ? `今天任选一项完成，就能连续打卡 ${current+1} 天。`
        : '读一篇故事或练完每日 7 词，点亮今天吧。';
      if (readingDays.has(today) && wordDays.has(today)) return '今天两枚章都拿到了，日历上多了一颗星！';
      const task = wordDays.has(today) ? '单词' : '阅读';
      return `今天已完成${task}，${current===1?'第一天打卡成功！':'连续打卡 '+current+' 天啦！'}`;
    }
    if (parent) return done ? '今天已完成阅读打卡。' : '今天还没有新的打卡。';
    if (done) {
      if ([3,7,14].includes(current) || current % 30 === 0) return `达成 ${current} 天连胜！明天再来读一篇吧。`;
      return current === 1 ? '第一天，打卡成功！明天再来吧。' : `今天已打卡！明天就是第 ${current+1} 天。`;
    }
    if (current) return `今天完成一篇，就能连续打卡 ${current+1} 天。`;
    return best ? '再读一篇，今天就是新的第一天。' : '完成一篇朗读，点亮第一个日子吧。';
  }
  function panel(s, parent = false, extra = '') {
    const goal = [3,7,14].find(n => n>s.current) || 30*(1+Math.floor(s.current/30));
    return `<div class="rs-left">
      <div class="rs-title"><svg aria-hidden="true" width="33" height="40" viewBox="0 0 36 44">
        <path fill="#ec8137" d="M17 1C18 13 4 15 5 28c-2-2-3-5-3-8C-4 35 8 43 18 43c11 0 18-8 17-18-.4-6-4-11-7-13 1 4 0 7-2 8C28 12 23 5 17 1Z"/>
        <path fill="#ffd77d" d="M18 21c1 7-8 8-8 15 0 4 4 7 8 7s9-3 9-8c0-5-4-9-9-14Z"/></svg>
        <span>连续打卡 <b>${s.current}</b> 天</span><small>历史最佳 ${s.best} 天</small></div>
      <p>${message(s,parent)}</p>
      <div class="rs-goal">下个目标 · 连续 ${goal} 天<span>${s.current} / ${goal}</span></div>
      <div class="rs-track"><div style="width:${100*s.current/goal}%"></div></div>
      ${extra}
    </div><div class="rs-calendar">${calendar(s,0)}</div>`;
  }
  function bind(root, s) {
    if (!root?.querySelector) return;
    const cal = root.querySelector('.rs-calendar');
    let offset = 0;
    cal.onclick = event => {
      const button = event.target.closest('[data-month]');
      if (!button || button.disabled) return;
      const step = Number(button.dataset.month);
      offset = step ? Math.min(0,offset+step) : 0;
      cal.innerHTML = calendar(s,offset);
      cal.querySelector(`[data-month="${offset?step:-1}"]`).focus({preventScroll:true});
    };
  }
  // Repaint an open page when Beijing reaches midnight, including after device sleep.
  function watchDay(change) {
    let day = dayNumber(new Date());
    const check = () => {
      const now = dayNumber(new Date());
      if (now !== day) { day = now; change(); }
    };
    window.setInterval?.(check, 30000);
    document.addEventListener?.('visibilitychange', check);
  }
  return {summary,learning,calendar,message,panel,bind,watchDay};
})();
