const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const assert = require('node:assert/strict');
const source = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx = vm.createContext({window:{}});
vm.runInContext(source('reading-streak.js'),ctx);
const {summary,calendar,panel,bind} = ctx.window.ReadingStreak;
const done = (completedAt,extra={}) => ({completedAt,status:'finished',...extra});
const rows = [
  done('2026-01-01T15:59:59Z'),done('2025-12-30T16:00:00Z'),
  done('2025-12-30T09:00:00Z'),done('2026-01-01T02:00:00Z'),
  done('2026-01-02T02:00:00Z',{status:'draft'}),done('2026-01-02T02:00:00Z',{sample:true}),
  done('2027-03-01T02:00:00Z'),done('bad'),done(null)
];
const check = (s,count,current,best,today) => assert.deepEqual([s.days.size,s.current,s.best,s.done],[count,current,best,today]);
check(summary([]),0,0,0,false);
check(summary(rows,'2026-01-01T15:59:59Z'),3,3,3,true);
const pending = summary(rows,'2026-01-01T16:00:00Z');
check(pending,3,3,3,false);
check(summary(rows,'2026-01-02T16:00:00Z'),3,0,3,false);
check(summary([...rows, done(null,{created:'2026-01-03T01:00:00Z'})],'2026-01-03T02:00:00Z'),4,1,3,true);
check(summary([...rows,done('2026-01-01T16:00:00Z',{created:'2025-01-01T00:00:00Z'})],'2026-01-02T07:00:00Z'),4,4,4,true);
const leap=summary([done('2024-02-28T10:00:00Z'),done('2024-02-29T10:00:00Z'),done('2024-02-29T16:00:00Z')],'2024-03-01T01:00:00Z');
check(leap,3,3,3,true);
assert.equal(calendar(leap,-1).match(/role="img"/g).length,29);
assert.match(calendar(leap,-1),/grid-column:4/);
assert.match(calendar(leap,0),/今天 已打卡/);
assert.match(panel(pending),/连续打卡 4 天/);
assert.doesNotMatch(panel(pending,true),/连续打卡 4 天/);
const cal={querySelector:()=>({focus(){}})};
bind({querySelector:()=>cal},pending);
const click = month=>cal.onclick({target:{closest:()=>({dataset:{month}})}});
click(-1);assert.match(cal.innerHTML,/2025 年 12 月/);assert.match(cal.innerHTML,/打卡 2 天/);
click(-1);click(0);assert.match(cal.innerHTML,/2026 年 1 月/);assert.match(cal.innerHTML,/打卡 1 天/);
click(1);assert.match(cal.innerHTML,/2026 年 1 月/);
for(const file of ['index.html','student.html','parent.html','family-test.html']){
 const html=source(file);
 assert.match(html,/reading-streak\.css/);
 assert.match(html,/reading-streak\.js/);
}
console.log('Reading streak passed: Beijing midnight, gaps, repeated sessions, best, draft/sample exclusion, month navigation, leap year.');
