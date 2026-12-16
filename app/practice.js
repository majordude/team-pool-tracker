(function(root){
'use strict';
// Practice (open play) logic: draw numbers, make teams, rotate winners, honour "won't pair" list.
function shuffle(a,rnd){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function drawNumbers(ids,rnd){
  rnd=rnd||Math.random;
  var top=Math.max(16,ids.length),pool=[];for(var i=1;i<=top;i++)pool.push(i);
  pool=shuffle(pool,rnd);var nums={};ids.forEach(function(id,k){nums[id]=pool[k];});return nums;
}
function isAvoid(avoid,a,b){return (avoid||[]).some(function(p){return (p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a);});}
function violations(order,slots,avoid){var v=0;for(var i=0;i+1<slots;i+=2)if(isAvoid(avoid,order[i],order[i+1]))v++;return v;}
// order: ids, highest number first. First `slots` are playing, in pairs (0,1)(2,3)... ; the rest wait.
function arrange(order,slots,avoid){
  var best=order.slice(),bv=violations(best,slots,avoid);if(bv===0||slots<4)return {order:best,violations:bv};
  var n=order.length,pairs=[];
  for(var i=0;i<n;i++)for(var j=i+1;j<n;j++)pairs.push([i,j]);
  pairs.sort(function(x,y){return (x[1]-x[0])-(y[1]-y[0]);});
  function swap(o,p){var c=o.slice(),t=c[p[0]];c[p[0]]=c[p[1]];c[p[1]]=t;return c;}
  for(var a=0;a<pairs.length;a++){var o=swap(order,pairs[a]),v=violations(o,slots,avoid);if(v<bv){bv=v;best=o;if(bv===0)return {order:best,violations:0};}}
  for(var a2=0;a2<pairs.length;a2++){var o1=swap(order,pairs[a2]);for(var b=0;b<pairs.length;b++){var o2=swap(o1,pairs[b]),v2=violations(o2,slots,avoid);if(v2<bv){bv=v2;best=o2;if(bv===0)return {order:best,violations:0};}}}
  return {order:best,violations:bv};
}
function slotsFor(n,tables){return Math.min(tables,Math.floor(n/4))*4;}
function build(order,tables){
  var t=[];for(var k=0;k<tables;k++){var s=order.slice(k*4,k*4+4);t.push(s.length===4?{teams:[[s[0],s[1]],[s[2],s[3]]]}:null);}
  return t;
}
// Start a session: ids = people here. Returns {nums,tables,waiting,note}
function start(ids,avoid,rnd,tables){
  tables=tables||2;rnd=rnd||Math.random;
  var nums=drawNumbers(ids,rnd);
  var ranked=ids.slice().sort(function(a,b){return nums[b]-nums[a];});
  var slots=slotsFor(ranked.length,tables);
  var arr=arrange(ranked,slots,avoid);
  return {nums:nums,tables:build(arr.order,tables),waiting:arr.order.slice(slots),violations:arr.violations};
}
function findPair(list,avoid){
  var lim=Math.min(list.length,5);
  for(var d=1;d<lim;d++)for(var i=0;i+d<lim;i++){if(!isAvoid(avoid,list[i],list[i+d]))return [i,i+d];}
  return [0,1];
}
function removeIdx(list,idxs){return list.filter(function(_,i){return idxs.indexOf(i)<0;});}
// A table finished. state: {tables,waiting,nums}; winner 0 or 1. Returns {state,note,draw}
function resolve(state,ti,winner,avoid,rnd){
  rnd=rnd||Math.random;
  var s=JSON.parse(JSON.stringify(state)),t=s.tables[ti];
  var W=t.teams[winner],L=t.teams[1-winner],w=s.waiting.slice(),note='',draw=null;
  if(w.length>=2){
    var pi=findPair(w,avoid),N=[w[pi[0]],w[pi[1]]];
    w=removeIdx(w,pi).concat(L);
    s.tables[ti]={teams:[W,N]};
    note=nameless('up',N,pi[0]!==0||pi[1]!==1);
  }else if(w.length===1){
    var single=w[0],pool=shuffle(Array.apply(null,{length:16}).map(function(_,i){return i+1;}),rnd);
    var dx={},dl=L.slice();dx[dl[0]]=pool[0];dx[dl[1]]=pool[1];
    var hi=dx[dl[0]]>dx[dl[1]]?dl[0]:dl[1],lo=hi===dl[0]?dl[1]:dl[0],swapped=false;
    if(isAvoid(avoid,single,hi)&&!isAvoid(avoid,single,lo)){var tmp=hi;hi=lo;lo=tmp;swapped=true;}
    s.tables[ti]={teams:[W,[single,hi]]};w=[lo];
    draw={nums:dx,sits:lo,plays:hi,single:single,swapped:swapped};note='draw';
  }else{note='rematch';}
  s.waiting=w;
  return {state:s,note:note,draw:draw,losers:L,winners:W};
}
function nameless(kind,N,skipped){return kind+(skipped?':skip':'');}
// Fill free tables from the waiting list (needs 4 waiting).
function fillFree(state,avoid){
  var s=JSON.parse(JSON.stringify(state)),filled=false;
  for(var k=0;k<s.tables.length;k++){
    if(s.tables[k]||s.waiting.length<4)continue;
    var four=s.waiting.slice(0,4),arr=arrange(four,4,avoid);
    s.tables[k]={teams:[[arr.order[0],arr.order[1]],[arr.order[2],arr.order[3]]]};
    s.waiting=s.waiting.slice(4);filled=true;
  }
  return {state:s,filled:filled};
}
function addLate(state,id,num,avoid){
  var s=JSON.parse(JSON.stringify(state));s.nums[id]=num;s.waiting.push(id);
  return fillFree(s,avoid);
}
function where(s,id){
  for(var k=0;k<s.tables.length;k++){var t=s.tables[k];if(!t)continue;for(var m=0;m<2;m++){var i=t.teams[m].indexOf(id);if(i>=0)return {kind:'t',t:k,team:m,i:i};}}
  var wi=s.waiting.indexOf(id);return wi>=0?{kind:'w',i:wi}:null;
}
function setAt(s,loc,id){if(loc.kind==='t')s.tables[loc.t].teams[loc.team][loc.i]=id;else s.waiting[loc.i]=id;}
function swap(state,a,b){
  var s=JSON.parse(JSON.stringify(state)),la=where(s,a),lb=where(s,b);if(!la||!lb)return s;
  setAt(s,la,b);setAt(s,lb,a);return s;
}
// Remove someone who has left. Only people waiting can simply leave.
function leave(state,id){
  var s=JSON.parse(JSON.stringify(state)),l=where(s,id);
  if(!l)return {state:s,ok:false};
  if(l.kind==='w'){s.waiting.splice(l.i,1);return {state:s,ok:true};}
  if(s.waiting.length){var rep=s.waiting.shift();setAt(s,l,rep);return {state:s,ok:true,replacedBy:rep};}
  return {state:s,ok:false};
}
function partnerViolations(state,avoid){
  var v=[];state.tables.forEach(function(t){if(!t)return;t.teams.forEach(function(tm){if(isAvoid(avoid,tm[0],tm[1]))v.push(tm.slice());});});return v;
}
var api={drawNumbers:drawNumbers,isAvoid:isAvoid,arrange:arrange,start:start,resolve:resolve,fillFree:fillFree,addLate:addLate,swap:swap,leave:leave,where:where,partnerViolations:partnerViolations,slotsFor:slotsFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Practice=api;
})(typeof window!=='undefined'?window:this);
