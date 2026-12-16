const P=require('../practice.js');let fails=0;
function ok(c,m){if(!c){fails++;console.log('FAIL',m);}}
function ids(n){return Array.from({length:n},(_,i)=>'p'+i);}
function everyone(s){const a=[];s.tables.forEach(t=>{if(t)t.teams.forEach(tm=>a.push(...tm));});return a.concat(s.waiting);}
for(let n=1;n<=16;n++){for(let seed=1;seed<=30;seed++){
  let x=seed*7919;const rnd=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff;};
  const s=P.start(ids(n),[],rnd,2);
  ok(everyone(s).length===n&&new Set(everyone(s)).size===n,'everyone once n'+n);
  const nums=Object.values(s.nums);ok(new Set(nums).size===n&&nums.every(v=>v>=1&&v<=Math.max(16,n)),'unique nums n'+n);
  const playing=2*Math.floor(Math.min(2,Math.floor(n/4))*2);ok(everyone(s).length-s.waiting.length===Math.min(2,Math.floor(n/4))*4,'slots n'+n);
  // highest four at table 0, highest two a team
  if(n>=4){const t=s.tables[0];const r=ids(n).sort((a,b)=>s.nums[b]-s.nums[a]);ok(t.teams[0][0]===r[0]&&t.teams[0][1]===r[1]&&t.teams[1][0]===r[2]&&t.teams[1][1]===r[3],'rank teams n'+n);}
  if(n>=9)ok(s.waiting.length===n-8&&s.waiting.every(w=>s.nums[w]<Math.min(...[].concat(...s.tables.map(t=>[].concat(...t.teams))).map(i=>s.nums[i]))),'lowest wait n'+n);
}}
// avoid pairs honoured
for(let seed=1;seed<=200;seed++){let x=seed*104729;const rnd=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff;};
  const avoid=[['p0','p1'],['p2','p3'],['p4','p5']];const s=P.start(ids(9),avoid,rnd,2);
  ok(P.partnerViolations(s,avoid).length===0,'avoid honoured seed'+seed);}
// rotation
(function(){let x=5;const rnd=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff;};
  let s=P.start(ids(9),[],rnd,2);const before=everyone(s).slice().sort().join();
  // waiting 1: draw path
  let r=P.resolve(s,0,0,[],rnd);ok(r.note==='draw'&&r.draw,'draw when single waiting');
  ok(everyone(r.state).slice().sort().join()===before,'nobody lost/dup after draw');
  ok(r.state.waiting.length===1&&r.state.waiting[0]===r.draw.sits,'sitter waits');
  ok(r.draw.nums[r.draw.plays]>r.draw.nums[r.draw.sits],'higher plays');
  ok(r.state.tables[0].teams[0].join()===s.tables[0].teams[0].join(),'winners stay');
  // 12 players: waiting 4 -> two come up, losers to back
  s=P.start(ids(12),[],rnd,2);const w0=s.waiting.slice();r=P.resolve(s,1,1,[],rnd);
  ok(r.state.tables[1].teams[1].join()===w0.slice(0,2).join(),'next two come up');
  ok(r.state.waiting.slice(-2).join()===s.tables[1].teams[0].join(),'losers to back');
  ok(everyone(r.state).length===12&&new Set(everyone(r.state)).size===12,'12 stay unique');
  // rematch when nobody waits
  s=P.start(ids(8),[],rnd,2);r=P.resolve(s,0,0,[],rnd);ok(r.note==='rematch'&&JSON.stringify(r.state.tables[0])===JSON.stringify(s.tables[0]),'rematch');
  // late arrival fills a free table
  s=P.start(ids(5),[],rnd,2);ok(s.tables[1]===null&&s.waiting.length===1,'5 players one table');
  let a=P.addLate(s,'x1',3,[]);a=P.addLate(a.state,'x2',4,[]);a=P.addLate(a.state,'x3',5,[]);
  ok(a.filled&&a.state.tables[1]&&a.state.waiting.length===0,'late fill table 2');
  // swap & leave
  s=P.start(ids(10),[],rnd,2);const t=s.tables[0].teams[0][0],w=s.waiting[0];const sw=P.swap(s,t,w);
  ok(sw.tables[0].teams[0][0]===w&&sw.waiting[0]===t,'swap');
  const lv=P.leave(s,w);ok(lv.ok&&!everyone(lv.state).includes(w),'waiting leaves');
  const lv2=P.leave(s,t);ok(lv2.ok&&lv2.replacedBy===s.waiting[0],'player replaced');
  // avoid respected in next-up
  s=P.start(ids(12),[],rnd,2);const av=[[s.waiting[0],s.waiting[1]]];r=P.resolve(s,0,0,av,rnd);
  ok(!P.isAvoid(av,r.state.tables[0].teams[1][0],r.state.tables[0].teams[1][1]),'next-up avoids pair');
})();
console.log(fails?'FAILURES '+fails:'ALL PASS');process.exit(fails?1:0);
