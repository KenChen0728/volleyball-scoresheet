// 12/13 五局制（大專盃）：賽制選擇、每局分數、換邊換發球、決勝局挑邊與 8 分換場、幾勝結束、局間、積分、棄權、觀看、紙本每局與 R6
// 用法：node bo5-1213.js <hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const draft=C(sim);draft.id='bo5';
draft.events=draft.events.slice(0,draft.events.findIndex(e=>e.type==='SET_STARTED')).map(e=>Object.assign({},e,{matchId:'bo5'}));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' ')));
 await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[draft],cups:[]}]);await p.reload();await W(600);
 const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
 const T=s=>p.evaluate(s=>__T(s),s),J=async s=>JSON.parse(await T(s));
 await T("db.currentId='bo5';view='setup';ui.page='info';render();''");await W(300);
 // B1 沒選：三局制（和舊資料一樣）
 let x=await J("var s=reduce(current().events);JSON.stringify({bo:bestOf(s),t:setNos(s).map(function(n){return target(s,n)}),need:winNeed(s)})");
 ok('B1 沒選賽制：三局兩勝，25、25、15，2 勝結束',x.bo===3&&x.t.join()==='25,25,15'&&x.need===2,x);
 ok('B1 比賽資料頁寫「三局兩勝」',/三局兩勝\s*25、25、15/.test(await p.locator('.ptsum').innerText()));
 ok('B15 三局制：比賽資料頁沒有大專欄位',await p.locator('[data-act=infoseg]').count()===0&&await p.locator('#i-home').count()===0);
 // B2 選五局三勝
 await p.click('[data-act=sheet][data-v=points]');await W(250);await p.click('.sheet [data-act=bestof][data-v="5"]');await W(250);
 x=await J("var s=reduce(current().events),e=current().events[current().events.length-1];JSON.stringify({bo:bestOf(s),t:setNos(s).map(function(n){return target(s,n)}),need:winNeed(s),ev:[e.type,e.data.field,e.data.value]})");
 ok('B2 選「五局三勝」：存成 INFO_SET bestOf=5',x.bo===5&&x.ev.join()==='INFO_SET,bestOf,5',x);
 ok('B2 五局三勝：25、25、25、25、15，3 勝結束',x.t.join()==='25,25,25,25,15'&&x.need===3,x);
 ok('B2 分數設定有 5 局',await p.locator('.sheet .ptset strong').count()===5);
 await p.screenshot({path:path.join(OUT,'B2-points.png')});
 await p.click('.sheet [data-act=close]');await W(200);
 ok('B2 比賽資料頁寫「五局三勝」',/五局三勝\s*25、25、25、25、15/.test(await p.locator('.ptsum').innerText()));
 ok('B15 五局制：比賽資料頁出現主場學校、級別、賽別',await p.locator('#i-home').count()===1&&await p.locator('[data-act=infoseg][data-f=level]').count()===3&&await p.locator('[data-act=infoseg][data-f=stage]').count()===3);
 await p.fill('#i-home','虛構大學');await p.locator('#i-home').blur();await W(200);
 await p.click('[data-act=infoseg][data-f=level][data-v="公開組第二級"]');await W(150);await p.click('[data-act=infoseg][data-f=stage][data-v="複賽"]');await W(150);
 await p.click('[data-act=infoseg][data-f=stage][data-v="決賽"]');await W(150);
 x=await J("var s=reduce(current().events);JSON.stringify({h:s.info.homeSchool,l:s.info.level,st:s.info.stage})");
 ok('B15 填主場學校、級別；賽別單選（改選決賽就取代複賽）',x.h==='虛構大學'&&x.l==='公開組第二級'&&x.st==='決賽',x);
 await p.screenshot({path:path.join(OUT,'B15-info.png'),fullPage:true});
 x=await J("var t=current()&&reduce(current().events).teams.t1;JSON.stringify({u:staffOf(t).map(function(f){return f[1]}),c:staffOf(t,'ct').map(function(f){return f[1]})})");
 ok('B15 職員：大專格式顯示「教練、助理教練、訓練員、管理」（新增兩欄），協會格式不變',x.u.join()==='教練,助理教練,訓練員,管理'&&x.c.join()==='執行教練,教練,領隊,管理',x);
 await T("dispatch('STAFF_SET',{team:'t1',field:'asstCoach',value:'虛構甲'});dispatch('STAFF_SET',{team:'t1',field:'trainer',value:'虛構乙'});dispatch('STAFF_SET',{team:'t1',field:'leader',value:'虛構丙'});''");
 // 開打：A 隊（第 1 局左邊）拿第 1、3 局，B 隊拿第 2、4 局，第 5 局 A 隊 15 分
 const play=`function d(t,x){dispatch(t,x)}function pl(n,win){var g=0;while(!setWinner(reduce(current().events))&&g++<90){d('SERVE',{set:n});d('POINT',{set:n,team:win})}}
  function fin(n,win){d('INFO_SET',{field:'en'+n,value:['19:24','19:52','20:21','20:50','21:08'][n-1]});d('SET_ENDED',{set:n,winner:win})}`;
 await T(`${play};d('SET_STARTED',{set:1});''`);
 x=await J("var s=reduce(current().events);JSON.stringify({L:s.sets[1].left,S:s.sets[1].serve})");const A=x.L,B=A==='t1'?'t2':'t1',S1=x.S;
 await T("ui.page='points';ui.sheet={type:'points'};render();''");await W(200);
 ok('B3 開賽後不能改賽制',await p.locator('.sheet [data-act=bestof]:not([disabled])').count()===0);
 await T("ui.sheet=null;render();''");
 const res=[];
 for(const [n,win] of [[1,A],[2,B],[3,A],[4,B]]){
  await T(`${play};pl(${n},'${win}');fin(${n},'${win}');''`);
  x=await J(`var s=reduce(current().events);JSON.stringify({over:matchOver(s),w:setsWon(s),brk:!!brkOf(s)})`);
  res.push(x);
  if(n<4){await T(`${play};d('SET_ADVANCED',{});''`);
   const y=await J(`var s=reduce(current().events),c=s.sets[${n+1}],p=s.sets[${n}];JSON.stringify({L:c.left,S:c.serve,pL:p.left,pS:p.serve,pg:(function(q){return q.setNo>1&&q.setNo<lastSet(q)})(s)?'lineup':'toss'})`);
   ok(`B4 第 ${n+1} 局：自動換邊、換發球（12.1.2、18.2.1），直接排陣容不挑邊`,y.L===(y.pL==='t1'?'t2':'t1')&&y.S===(y.pS==='t1'?'t2':'t1')&&y.pg==='lineup',y);
   await T(`${play};d('SET_STARTED',{set:${n+1}});''`)}}
 ok('B5 2:2 前都沒結束',res.every(r=>!r.over),res);
 await T(`${play};d('SET_ADVANCED',{blank:true});''`);
 x=await J("var s=reduce(current().events);JSON.stringify({no:s.setNo,t:target(s,5),pg:(s.setNo>1&&s.setNo<lastSet(s))?'lineup':'toss',left:s.sets[5].left||null})");
 ok('B6 第 5 局：決勝局要重新挑邊（7.1、12.1.1），15 分（6.3.2）',x.no===5&&x.t===15&&x.pg==='toss'&&!x.left,x);
 x=await J(`var v=uvlValues(reduce(current().events)).values;JSON.stringify({s5:Object.keys(v).filter(function(k){return /^s5\./.test(k)}).length,tot:v['result.5.3']==null&&v['result.winner.name']==null})`);
 ok('B16 第 5 局還沒開打、比賽沒結束：第 5 局和總計、勝隊都不給值',x.s5===0&&x.tot,x);
 const pre5=await T("uvlSvg(reduce(current().events))");
 ok('B13 第 5 局還沒開打：整張表第 5 局不填推算的開始時間',!/>20:53</.test(pre5)&&/>20:50</.test(pre5));
 await T(`${play};d('TOSS_SET',{set:5,left:'${A}',serve:'${A}'});var lu=reduce(current().events).sets[4].lineups;['t1','t2'].forEach(function(k){lu[k].forEach(function(no,i){d('LINEUP_SET',{set:5,team:k,pos:i,no:no})});d('LINEUP_LOCKED',{set:5,team:k})});d('SET_STARTED',{set:5});''`);
 for(let i=0;i<8;i++)await T(`${play};d('SERVE',{set:5});d('POINT',{set:5,team:'${A}'});''`);
 x=await J("var s=reduce(current().events);JSON.stringify({sw:needSwap(s),sc:s.sets[5].score})");
 ok('B7 第 5 局一隊到 8 分：要換場（18.2.2）',x.sw===true,x);
 const n3=await J("var s=reduce(current().events);JSON.stringify([3,4].map(function(n){var c=s.sets[n];return Math.max(c.score.t1,c.score.t2)}))");
 ok('B7 第 3、4 局不算決勝局（打到 25，中間不換場）',n3.every(v=>v===25),n3);
 x=await J(`var v=uvlValues(reduce(current().events)).values;JSON.stringify({r:Object.keys(v).filter(function(k){return /^s5\.R\./.test(k)}).length,l:Object.keys(v).filter(function(k){return /^s5\.L\.point\./.test(k)}).length})`);
 ok('B16 8 分換場前：第 5 局右段完全空白，左段已到 8 分',x.r===0&&x.l===8,x);
 const sw5=await T("uvlSvg(reduce(current().events))");
 ok('B13 8 分換場前：第 5 局右段（換邊分數）不填數字',/換邊/.test(sw5)&&/分數/.test(sw5));
 await T(`${play};d('SIDES_SWAPPED',{set:5});pl(5,'${A}');fin(5,'${A}');''`);
 x=await J("var s=reduce(current().events);JSON.stringify({over:matchOver(s),txt:setsText(s),w:setsWon(s),sc:s.sets[5].score})");
 ok('B8 第 5 局 15 分打完：3:2 結束',x.over&&x.txt==='3:2'&&x.sc[A]===15,x);
 // 積分：3:2 勝 2 分、負 1 分；3:1、3:0 勝 3 分
 x=await J("JSON.stringify([rankPts({pts:'fivb'},{s:3},{s:2}),rankPts({pts:'fivb'},{s:2},{s:3}),rankPts({pts:'fivb'},{s:3},{s:1}),rankPts({pts:'fivb'},{s:1},{s:3}),rankPts({pts:'fivb'},{s:3},{s:0})])");
 ok('B9 積分（預設）：3:2 勝 2 負 1、3:1 勝 3 負 0、3:0 勝 3',x.join()==='2,1,3,0,3',x);
 x=await J("var s=reduce(current().events),r=rankRes({},s);JSON.stringify({a:r[s.sets[1].left].s,sets:r.sets.length})");
 ok('B9 積分計算拿到 5 局比分',x.sets===5&&x.a===3,x);
 x=await J("var s=reduce(current().events);s.forfeit='t2';var r=rankRes({},s);JSON.stringify({w:r.t1,l:r.t2,n:r.sets.length})");
 ok('B10 五局制棄權：3:0、75 分、3 局',x.w.s===3&&x.w.p===75&&x.l.s===0&&x.n===3,x);
 // 觀看端局分列表、比賽結果
 x=await J("var s=reduce(current().events);JSON.stringify({rows:wtSetRows(s,'t1','t2').split('<th>第 ').length-1})");
 ok('B11 觀看端列出 5 局比分',x.rows===5,x);
 // 紙本：每局記錄表、R6、整張先顯示說明
 x=await J("var s=reduce(current().events);JSON.stringify({sv:[1,2,3,4,5].map(function(n){var v=setSvg(s,n);return /<svg/.test(v)&&v.length>2000}),r6:(function(){var v=r6Svg(s);var m=/viewBox=\"0 0 ([\\d.]+)/.exec(v);return m?Number(m[1]):0})(),all:(function(v){return /大專校院排球聯賽記錄表/.test(v)&&!/製作中/.test(v)&&(v.match(/第 [1-5] 局記錄表/g)||[]).length===5&&/勝隊/.test(v)&&/比 ?賽 ?成 ?績/.test(v)&&(v.match(/發 球 次 序/g)||[]).length===3})(xpItemSvg0(s,'all')),it5:/^<svg/.test(xpItemSvg0(s,'5'))})");
 ok('B12 紙本第 1～5 局記錄表都畫得出來',x.sv.every(Boolean),x);
 ok('B12 R6 自由球員表 11 塊（寬 180×11＋6）',x.r6===180*11+6,x);
 ok('B12 整張改用大專校院排球聯賽記錄表：5 局格子、比賽成績、勝隊都在',x.all&&x.it5,x);
 await T("ui.sheet={type:'export'};render();''");await W(200);
 ok('B12 存檔分享列出第 1～5 局',await p.locator('.sheet [data-act=xpitem][data-v="5"]').count()===1);
 ok('B12 五局制「整張記錄表」可以選（大專聯賽記錄表）',await p.locator('.sheet [data-act=xpitem][data-v=all]:not([disabled])').count()===1&&/大專校院排球聯賽/.test(await p.locator('.sheet [data-act=xpitem][data-v=all]').innerText()));
 await p.screenshot({path:path.join(OUT,'B12-export.png')});
 await T("ui.sheet=null;view='setup';ui.page='play';ui.liveSheet=true;ui.rtab='s5';render();''");await W(300);
 await p.screenshot({path:path.join(OUT,'B12-set5.png')});
 await T("dispatch('INFO_SET',{field:'remarks',value:'虛構手動記事：比賽前更換球網'});''");
 x=await J(`var s=reduce(current().events),v=uvlSvg(s),r6=r6Svg(s),I='#1616c8';JSON.stringify({roman:v.indexOf('>VI<'+'/text>')>=0&&v.indexOf('>六<'+'/text>')<0,ch:['第','8','分','換','場','地'].every(function(c){return v.indexOf('>'+c+'</text>')>=0}),rem:v.indexOf('虛構手動記事')>=0,abBlue:v.indexOf('fill="'+I+'" font-weight="700" text-anchor="middle" dominant-baseline="central">A<')>=0,three:/fill="#000"[^>]*>3</.test(v),lose:v.indexOf('fill="'+I+'" font-weight="700" text-anchor="middle" dominant-baseline="central">2<')>=0,over:/data-over/.test(v),r6t:[1,2,3,4,5].map(function(n){return (r6.match(new RegExp('>第 '+n+' 局<','g'))||[]).length}),name:/>大專校院排球聯賽</.test(v)})`);
 ok('B14 大專聯賽表：位置 I～VI、第 5 局「第8分換場地」',x.roman&&x.ch,x);
 ok('B14 手動記事有印到記事欄',x.rem,x);
 ok('B14 填寫的 A/B 和輸的局數是藍字、勝隊「3」是預印黑字',x.abBlue&&x.three&&x.lose,x);
 ok('B14 沒超出格數時不顯示提醒',!x.over,x);
 ok('B14 R6 每局各一個標題（第 1～5 局）',x.r6t.join()==='1,1,1,1,1',x);
 x=await J(`var v=uvlSvg(reduce(current().events)),I='#1616c8';JSON.stringify({h:v.indexOf('>虛構大學<')>=0,st:(v.match(/stroke="#1616c8" stroke-width="1.6"/g)||[]).length,ec:v.indexOf('>虛構甲<')>=0,ld:v.indexOf('>虛構乙<')>=0})`);
 ok('B15 整張表填入主場學校、級別和賽別打 X、助理教練與訓練員',x.h&&x.ec&&x.ld&&x.st>=4,x);
 x=await J("var t=reduce(current().events).teams.t1;JSON.stringify({u:staffOf(t).map(function(f){return f[1]}),txt:teamText(t)})");
 ok('B15 協會欄位填過的領隊仍列出；名單文字寫助理教練、訓練員、領隊（讀回不會對錯欄）',x.u.indexOf('領隊')>=0&&/助理教練：虛構甲/.test(x.txt)&&/訓練員：虛構乙/.test(x.txt)&&/領隊：虛構丙/.test(x.txt),x);
 x=await J(`var s=reduce(current().events),r=uvlValues(s),v=r.values;JSON.stringify({n:Object.keys(v).length,w:r.warnings,s5c:v['s5.R.change'],s5L:Object.keys(v).filter(function(k){return /^s5\.L\.point\./.test(k)}).length,res:[v['result.5.3'],v['result.5.5'],v['result.winner.losses']],st:v['s1.L.time.hour']+':'+v['s1.L.time.minute'],rem:Object.keys(v).some(function(k){return /^note\./.test(k)&&/虛構手動記事/.test(v[k])})})`);
 ok('B16 紙本欄位投影：第 5 局換邊分數 8、左段 8 分、總分與勝隊輸 2 局、第 1 局 19:00、手動記事',x.s5c===8&&x.s5L===8&&x.res[2]===2&&x.st==='19:00'&&x.rem&&x.w.length===0,x);
 x=await J("var m=uvlValues(reduce(current().events)).marks;JSON.stringify({f1:[m['s1.L'].final,m['s1.R'].final].filter(Boolean).length,r1:[m['s1.L'].rest,m['s1.R'].rest],l1:[m['s1.L'].last,m['s1.R'].last],t:m['s1.L'].ticks.length>0,pre:m['s5.R'].pre,cur:m['s1.L'].cur})");
 ok('B17 記號：第 1 局有一個局末圈、輸隊剩下分數到 48 打 X、最後一分粗線、發球格打勾；第 5 局右段換場前直線到 8',x.f1===1&&x.r1.every(function(r){return r&&r[1]===48})&&x.l1.indexOf(25)>=0&&x.t&&x.pre===8&&x.cur===null,x);
 fs.writeFileSync(path.join(OUT,'uvl-marks.json'),await T("JSON.stringify(uvlValues(reduce(current().events)).marks)"));
 fs.writeFileSync(path.join(OUT,'uvl-values.json'),await T("JSON.stringify(uvlValues(reduce(current().events)).values)"));
 fs.writeFileSync(path.join(OUT,'uvl-all.svg'),await T(`xpItemSvg0(reduce(db.matches[0].events),'all')`));
 for(const n of [1,5]){const v=await T(`xpItemSvg0(reduce(db.matches[0].events),'${n}')`);fs.writeFileSync(path.join(OUT,'set'+n+'.svg'),v)}
 errs.forEach(e=>console.log("PAGEERR",e));ok("無頁面錯誤",errs.length===0,errs);
 console.log('bo5-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
