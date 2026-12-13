// 12/13 五局制回歸：3:0、3:1 沒打的局、第 5 局換場前後撤銷、存檔重開、舊資料（沒有 bestOf）仍是三局制、紙本投影留白
// 用法：node bo5-regress-1213.js <hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
function draft(id){const d=C(sim);d.id=id;d.events=d.events.slice(0,d.events.findIndex(e=>e.type==='SET_STARTED')).map(e=>Object.assign({},e,{matchId:id}));return d}
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[draft('r30'),draft('r31'),draft('r32'),draft('rold'),draft('r30b')],cups:[]}]);await p.reload();await W(600);
 const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
 const T=s=>p.evaluate(s=>__T(s),s),J=async s=>JSON.parse(await T(s));
 const H=`function d(t,x){dispatch(t,x)}function pl(n,win){var g=0;while(!setWinner(reduce(current().events))&&g++<90){d('SERVE',{set:n});d('POINT',{set:n,team:win})}}
  function fin(n,win){d('INFO_SET',{field:'en'+n,value:['19:24','19:52','20:21','20:50','21:08'][n-1]});d('SET_ENDED',{set:n,winner:win})}
  function nx(n){d('SET_ADVANCED',{});d('SET_STARTED',{set:n})}
  function nx5(L){d('SET_ADVANCED',{blank:true});d('TOSS_SET',{set:5,left:L,serve:L});var lu=reduce(current().events).sets[4].lineups;['t1','t2'].forEach(function(k){lu[k].forEach(function(no,i){d('LINEUP_SET',{set:5,team:k,pos:i,no:no})});d('LINEUP_LOCKED',{set:5,team:k})});d('SET_STARTED',{set:5})}
  function undo(){var l=lastUndoable(current());if(l)d('UNDO',{target:l.id});return l?l.type:''}`;
 async function play(id,wins){await T(`db.currentId='${id}';${H};d('INFO_SET',{field:'bestOf',value:'5'});d('SET_STARTED',{set:1});''`);
  const L=(await J("JSON.stringify(reduce(current().events).sets[1].left)"));const A=L,B=A==='t1'?'t2':'t1';
  for(let i=0;i<wins.length;i++){const n=i+1,w=wins[i]==='A'?A:B;if(n>1)await T(`${H};nx(${n});''`);await T(`${H};pl(${n},'${w}');fin(${n},'${w}');''`)}
  return {A,B}}
 // R1 3:0
 let t=await play('r30','AAA');
 let x=await J(`var s=reduce(current().events),v=uvlValues(s).values;JSON.stringify({over:matchOver(s),w:setsWon(s),s45:Object.keys(v).filter(function(k){return /^s[45]\\./.test(k)}).length,r34:Object.keys(v).filter(function(k){return /^result\\.[34]\\./.test(k)}).length,los:v['result.winner.losses'],tot:v['result.5.3']})`);
 ok('R1 3:0：第 3 局打完就結束',x.over&&x.w[t.A]===3&&x.w[t.B]===0,x);
 ok('R1 3:0：紙本第 4、5 局和成績第 4、5 列全部留白，勝隊輸 0 局、總分 75',x.s45===0&&x.r34===0&&x.los===0&&x.tot===75,x);
 x=await J("var s=reduce(current().events),v=uvlSvg(s);JSON.stringify({ok:/<svg/.test(v)&&v.length>10000,set:[4,5].map(function(n){return /<svg/.test(setSvg(s,n))})})");
 ok('R1 3:0：整張表、沒打的第 4、5 局記錄表都畫得出來',x.ok&&x.set.every(Boolean),x);
 fs.writeFileSync(path.join(OUT,'uvl-values-3to0.json'),await T("JSON.stringify(uvlValues(reduce(current().events)))"));
 // R2 3:1
 t=await play('r31','ABAA');
 x=await J(`var s=reduce(current().events),v=uvlValues(s).values;JSON.stringify({over:matchOver(s),s5:Object.keys(v).filter(function(k){return /^s5\\./.test(k)}).length,s4:Object.keys(v).filter(function(k){return /^s4\\./.test(k)}).length,los:v['result.winner.losses']})`);
 ok('R2 3:1：第 4 局結束比賽；第 5 局留白、勝隊輸 1 局',x.over&&x.s5===0&&x.s4>30&&x.los===1,x);
 fs.writeFileSync(path.join(OUT,'uvl-values-3to1.json'),await T("JSON.stringify(uvlValues(reduce(current().events)))"));
 // R3 第 5 局換場前後撤銷
 t=await play('r32','ABAB');
 await T(`${H};nx5('${t.A}');for(var i=0;i<8;i++){d('SERVE',{set:5});d('POINT',{set:5,team:'${t.A}'})};''`);
 x=await J("var s=reduce(current().events);JSON.stringify({need:needSwap(s),sc:s.sets[5].score})");
 ok('R3 第 5 局 8 分：要換場',x.need===true,x);
 await T(`${H};d('SIDES_SWAPPED',{set:5});d('SERVE',{set:5});d('POINT',{set:5,team:'${t.B}'});''`);
 x=await J(`var s=reduce(current().events),v=uvlValues(s).values;JSON.stringify({sw:!!s.sets[5].swapSnap,c:v['s5.R.change'],r:Object.keys(v).filter(function(k){return /^s5\\.R\\./.test(k)}).length})`);
 ok('R3 換場後：有換場快照，紙本右段有換邊分數 8',x.sw&&x.c===8&&x.r>0,x);
 let u1=await T(`${H};undo()`);
 x=await J("var s=reduce(current().events);JSON.stringify({sw:!!s.sets[5].swapSnap,sc:s.sets[5].score})");
 ok('R3 撤銷 1 次：撤掉換場後那一分（得分），換場還在',x.sw&&x.sc[t.B]===0,{u1,x});
 let u2=await T(`${H};undo()+','+undo()`);
 x=await J(`var s=reduce(current().events),v=uvlValues(s).values;JSON.stringify({sw:!!s.sets[5].swapSnap,need:needSwap(s),r:Object.keys(v).filter(function(k){return /^s5\\.R\\./.test(k)}).length,sc:s.sets[5].score})`);
 ok('R3 再撤銷 2 次（發球、換場）：撤掉換場，回到 8 分、要換場，紙本右段變回空白',!x.sw&&x.need&&x.r===0&&x.sc[t.A]===8,{u1,u2,x});
 await T(`${H};d('SIDES_SWAPPED',{set:5});pl(5,'${t.A}');fin(5,'${t.A}');''`);
 x=await J("var s=reduce(current().events);JSON.stringify({over:matchOver(s),w:setsWon(s),sc:s.sets[5].score})");
 ok('R3 重新換場打完：3:2、第 5 局 15 分',x.over&&x.w[t.A]===3&&x.w[t.B]===2&&x.sc[t.A]===15,x);
 // R4 存檔重開：五局制和大專欄位都還在
 await T("dispatch('INFO_SET',{field:'level',value:'一般組'});''");await p.reload();await W(600);
 x=await J("db.currentId='r32';var s=reduce(current().events);JSON.stringify({bo:bestOf(s),over:matchOver(s),lv:s.info.level,w:setsWon(s)})");
 ok('R4 重開頁面：五局制、3:2、級別都還在',x.bo===5&&x.over&&x.lv==='一般組',x);
 // R5 舊資料（沒有 bestOf）照舊是三局制
 x=await J("db.currentId='rold';var s=reduce(current().events);JSON.stringify({bo:bestOf(s),n:setNos(s).length,t:setNos(s).map(function(n){return target(s,n)}),u:staffOf(s.teams.t1).map(function(f){return f[1]})})");
 ok('R5 舊資料：三局兩勝、25/25/15、職員照協會名稱',x.bo===3&&x.n===3&&x.t.join()==='25,25,15'&&x.u.join()==='執行教練,教練,領隊,管理',x);
 // R6 觀看端（第 5 局換場後）畫得出來
 x=await J("db.currentId='r32';var s=reduce(current().events);JSON.stringify({rows:wtSetRows(s,'t1','t2').split('<th>第 ').length-1})");
 ok('R6 觀看端列出 5 局',x.rows===5,x);
 // R7 五局制棄權（ChatGPT 12/13 真引擎重播找到的缺口）、第 4 局確認時間起算局間
 x=await J(`db.currentId='rold';var ev=current().events.slice();function e(t,d){ev.push({id:'x'+ev.length,seq:ev.length+1,at:new Date().toISOString(),type:t,data:d})}
  e('INFO_SET',{field:'bestOf',value:'5'});e('PRE_FORFEIT',{winner:'t1',reason:'虛構'});var a=reduce(ev);
  var ev2=current().events.slice();ev=ev2;e('INFO_SET',{field:'bestOf',value:'5'});e('FORFEIT',{team:'t2'});var b=reduce(ev);
  var ev3=current().events.slice();ev=ev3;e('PRE_FORFEIT',{winner:'t1',reason:'虛構'});var c=reduce(ev);
  JSON.stringify({a:[matchOver(a),a.setNo,setsWon(a).t1,[1,2,3].map(function(n){return a.sets[n].score.t1})],b:[matchOver(b),b.setNo,setsWon(b).t1],c:[matchOver(c),c.setNo,setsWon(c).t1]})`);
 ok('R7 五局制賽前棄權：3 局 25:0、比賽結束；開打前棄權也是 3:0；三局制照舊 2:0',x.a[0]&&x.a[1]===3&&x.a[2]===3&&x.a[3].join()==='25,25,25'&&x.b[0]&&x.b[2]===3&&x.c[0]&&x.c[1]===2&&x.c[2]===2,x);
 t=await play('r30b','ABAB');
 x=await J("dispatch('SET_ADVANCED',{blank:true});var s=reduce(current().events),b=brkOf(s);JSON.stringify({ok:!!s.sets[4].okAt,brk:b&&b.n,at:b&&b.at===s.sets[4].okAt})");
 ok('R7 第 4 局結束按確定（2:2）：記下確定時間，局間倒數有開始',x.ok&&x.brk===4&&x.at,x);
 errs.forEach(e=>console.log("PAGEERR",e));ok("無頁面錯誤",errs.length===0,errs);
 console.log('bo5-regress-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
