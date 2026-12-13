// 12/13 15:00 大專盃試用前：五局制全程「點畫面」走一遍（私人版，iPhone 390×844）。全部虛構，網路一律攔截
// 名單（數字鍵）→ 挑邊 → 陣容 → 開賽 → 暫停、替補、判罰 → 第 1～4 局 → 第 5 局挑邊、8 分換場 → 3:2 結束 → 結果各頁 → 整張記錄表（目前版、新版）PDF
// 用法：node ui-bo5-1213.js <私人版 hook> <輸出>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0,step='';const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,4).join(' | ')));
 const T=s=>p.evaluate(s=>__T(s),s),J=async s=>JSON.parse(await T(s));
 const shot=n=>p.screenshot({path:path.join(OUT,n+'.png')});
 try{
 await p.goto('file://'+HOOK);await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.reload();await W(500);
 const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(150)}
 step='新比賽';await T("newMatchIn(null);render();''");await W(300);await shot('01-info');
 ok('U1 開新比賽到比賽資料頁',await p.locator('#i-name').count()===1);
 await p.fill('#i-name','虛構大專盃');await p.locator('#i-name').blur();
 step='五局制';ok('U2 比賽資料頁直接有賽制選擇（三局兩勝／五局三勝）',await p.locator('.vb5-format [data-act=bestof]').count()===2);await p.click('.vb5-format [data-act=bestof][data-v="5"]');await W(250);ok('U2 選了五局三勝後，按鈕亮起、出現大專欄位',(await p.locator('.vb5-format [data-v="5"]').getAttribute('aria-pressed'))==='true'&&await p.locator('#i-home').count()===1);
 ok('U2 選五局三勝',/五局三勝/.test(await p.locator('.ptsum').innerText()));
 await p.fill('#i-home','虛構大學');await p.locator('#i-home').blur();await p.click('[data-act=infoseg][data-f=level][data-v="公開組第一級"]');await p.click('[data-act=infoseg][data-f=stage][data-v="預賽"]');await W(150);
 await shot('02-info-uvl');
 step='名單';await T("ui.page='roster';render();''");await W(300);
 await p.fill('#n-t1','虛構藍隊');await p.locator('#n-t1').blur();await p.fill('#n-t2','虛構橘隊');await p.locator('#n-t2').blur();await W(100);
 async function roster(k,nums,cap,lib){for(const n of nums){await p.locator(`[data-act=slot][data-team=${k}][data-kind=reg][data-no=""]`).first().click();for(const ch of String(n))await p.click(`.kp [data-act=key][data-v="${ch}"]`);await p.click('.kp [data-act=add]');await W(20);if(await p.locator('.kp').count())await p.click('.kp [data-act=kpclose]');await W(20)}
  await p.click(`[data-act=slot][data-team=${k}][data-no="${cap}"]`);await p.click('.kp [data-act=cap]');await p.click('.kp [data-act=kpclose]').catch(()=>{});
  for(const l of lib){await p.click(`[data-act=slot][data-team=${k}][data-no="${l}"]`);await p.click('.kp [data-act=lib]');await W(20);if(await p.locator('.kp').count())await p.click('.kp [data-act=kpclose]')}}
 await roster('t1',[1,3,5,7,8,9,10,16],7,[16]);await roster('t2',[2,4,6,9,11,12,15,18],9,[18]);await W(100);await shot('03-roster');
 let x=await J("var s=reduce(current().events);JSON.stringify({a:s.teams.t1.players.length,b:s.teams.t2.players.length,c:[s.teams.t1.captain,s.teams.t2.captain],l:[s.teams.t1.liberos,s.teams.t2.liberos]})");
 ok('U3 名單用數字鍵：兩隊各 8 人、隊長、自由球員',x.a===8&&x.b===8&&x.c.join()==='7,9'&&x.l[0][0]===16&&x.l[1][0]===18,x);
 step='挑邊';await p.click('#rnext [data-act=rnext]');await W(300);await shot('04-toss');
 await p.click('.side.t1');await W(150);
 const tos=p.locator('[data-act=serveteam]');if(await tos.count()){await tos.first().click();await W(100)}
 await shot('05-toss-done');
 await p.click('.page [data-act=page][data-v=lineup]').catch(async()=>{await T("ui.page='lineup';render();''")});await W(300);
 step='陣容';for(const n of [7,1,8,3,5,10])await p.click(`[data-act=fill][data-no="${n}"]`);await p.click('[data-act=lu-lock]');await W(80);
 for(const n of [9,2,11,4,6,12])await p.click(`[data-act=fill][data-no="${n}"]`);await p.click('[data-act=lu-lock]');await W(80);await shot('06-lineup');
 step='開賽';await p.click('[data-act=start]');await W(200);await shot('07-start-confirm');
 if(await p.locator('#cs-time').count())await p.fill('#cs-time','15:00');
 await p.click('[data-act=cs-yes]');await W(300);await shot('08-play');
 ok('U4 開賽後有發球鍵',await p.locator('[data-act=serve]').count()>=1);
 const S=async()=>J("var s=reduce(current().events);JSON.stringify(s.sets[s.setNo].score)");
 async function rally(t){if(await p.locator('.sheet [data-act=libout]').count()){await p.click('.sheet [data-act=libout]');await W(30)}await p.click('[data-act=serve]');await W(380);await p.click(`[data-act=point][data-team=${t}]`);await W(380)}
 step='第1局';await rally('t1');await rally('t2');
 await p.click('[data-act=timeout][data-team=t2]');await W(100);if(await p.locator('[data-act=toyes]').count())await p.click('[data-act=toyes]');await W(200);if(await p.locator('[data-act=toend]').count())await p.click('[data-act=toend]');await W(100);
 x=await J("var s=reduce(current().events);JSON.stringify({to:s.sets[1].timeouts.t2.length})");ok('U5 暫停',x.to===1,x);await shot('09-timeout');
 ok('U5 暫停時有兩隊自由球員手勢圖（兩隊都在場下）',await p.locator('.vb-libero-status img.vb-libero-gesture').count()===1&&/場下[\s\S]*場下/.test(await p.locator('.vb-libero-teams').innerText()));
 x=await J("var s=reduce(current().events),c=s.sets[s.setNo],r=[];[[1,1],[1,0],[0,1],[0,0]].forEach(function(q){var t=JSON.parse(JSON.stringify(s)),cc=t.sets[t.setNo];['L','R'].forEach(function(z,i){var k=i?other(cc.left):cc.left;cc.cur[k]=cc.cur[k].slice();if(q[i])cc.cur[k][0]=t.teams[k].liberos[0]});var p=VBUILiberoStatus.project(t);r.push(p&&p.index)});JSON.stringify(r)");
 ok('U5 四種狀態（左右各在場上／場下）對到四張圖',JSON.stringify(x)==='[0,1,2,3]',x);
 if(await p.locator('.sheet').count()&&await p.locator('.sheet [data-act=close]').count())await p.click('.sheet [data-act=close]').catch(()=>{});
 step='替補';await p.click('[data-act=subopen][data-team=t2]');await W(150);await shot('10-sub');await p.locator('.pc.t2[data-pos="4"]').click().catch(()=>{});await W(100);await p.locator('[data-act=subin]').first().click().catch(()=>{});await W(100);await p.click('[data-act=subclose]').catch(()=>{});await W(800);
 x=await J("var s=reduce(current().events);JSON.stringify({su:s.sets[1].subs.t2.length})");ok('U6 替補',x.su===1,x);
 step='判罰';await p.click('[data-act=penopen]').catch(async()=>{await p.click('[data-v=more]');await W(100);await p.click('[data-act=penopen]')});await W(100);await shot('11-pen');
 await p.click('[data-act=penteam][data-team=t2]').catch(()=>{});await W(60);await p.click('[data-act=pendo][data-v=DP]').catch(()=>{});await W(60);await p.click('[data-act=penyes]').catch(()=>{});await W(200);
 x=await J("var s=reduce(current().events);JSON.stringify({n:s.sanctions.length,sc:s.sets[1].score})");ok('U7 判罰（延誤罰分）給對方 1 分',x.n===1&&x.sc.t1===2,x);await shot('12-after-pen');
 async function playTo(t){let g=0;while(!(await p.locator('[data-act=endset]').count())&&!(await p.locator('.sheet.setend').count())&&g++<60)await rally(t);await W(1100);if(await p.locator('.sheet.setend').count()){await p.click('.sheet.setend [data-act=endok]');await W(150)}}
 async function nextSet(){await p.click('[data-act=endset]');await W(300);if(await p.locator('[data-act=copy]').count()){await p.click('[data-act=copy]');await W(50);await p.click('[data-act=lu-lock]');await W(50);await p.click('[data-act=copy]');await W(50);await p.click('[data-act=lu-lock]');await W(50)}await p.click('[data-act=start]');await W(200);if(await p.locator('[data-act=cs-yes]').count()){await p.click('[data-act=cs-yes]');await W(200)}}
 await playTo('t1');x=await J("var s=reduce(current().events);JSON.stringify({sc:s.sets[1].score})");ok("U8 第 1 局 25 分結束",x.sc.t1===25&&x.sc.t1===25,x);
 for(const [n,t] of [[2,'t2'],[3,'t1'],[4,'t2']]){step='第'+n+'局';await nextSet();await shot('13-set'+n);await playTo(t);x=await J(`var s=reduce(current().events);JSON.stringify({w:s.sets[${n}].winner,sc:s.sets[${n}].score,over:matchOver(s)})`);ok(`U9 第 ${n} 局 25 分結束、比賽還沒結束`,Math.max(x.sc.t1,x.sc.t2)===25&&!x.over,x)}
 step='第5局挑邊';await p.click('[data-act=endset]');await W(300);await shot('14-set5-toss');
 ok('U10 第 5 局要重新挑邊',await p.locator('.side').count()===2);
 await p.click('.side >> nth=0');await W(150);const tos5=p.locator('[data-act=serveteam]');if(await tos5.count()){await tos5.first().click();await W(100)}
 await p.click('.page [data-act=page][data-v=lineup]').catch(async()=>{await T("ui.page='lineup';render();''")});await W(250);
 await p.click('[data-act=copy]');await W(50);await p.click('[data-act=lu-lock]');await W(50);await p.click('[data-act=copy]');await W(50);await p.click('[data-act=lu-lock]');await W(50);await p.click('[data-act=start]');await W(200);if(await p.locator('[data-act=cs-yes]').count()){await p.click('[data-act=cs-yes]');await W(200)}
 step='8分換場';let g=0;while(g++<10){await rally('t1');if(await p.locator('[data-act=swap8]').count())break}await shot('15-swap8');
 ok('U11 換場視窗有自由球員手勢圖',await p.locator('.sheet .vb-libero-status img').count()===1);
 ok('U11 第 5 局 8 分：出現換場，說明寫 8 分',await p.locator('[data-act=swap8]').count()===1&&/先到 8 分/.test(await p.locator('.sheet').innerText()));await p.click('[data-act=swap8]');await W(200);
 x=await J("var s=reduce(current().events);JSON.stringify({sw:!!s.sets[5].swapSnap,sc:s.sets[5].score})");ok('U11 換場完成',x.sw&&x.sc.t1===8,x);
 step='第5局完';await playTo('t1');await shot('16a-set5-end');await p.click('[data-act=endset]').catch(()=>{});await W(400);await shot('16-result');
 x=await J("var s=reduce(current().events);JSON.stringify({sc:s.sets[5].score,w:setsWon(s),over:matchOver(s)})");ok('U12 第 5 局 15 分，按結束比賽後 3:2 結束',x.sc.t1===15&&x.w.t1===3&&x.over,x);
 step='結果頁';for(const t of ['res','pen','r6','note']){const q=p.locator(`[data-act=rtab][data-v=${t}]`);if(await q.count()){await q.first().click();await W(120)}}await shot('17-tabs');
 step='紙本';await T("ui.sheet={type:'export'};render();''");await W(250);await shot('18-export');
 ok('U13 存檔分享：整張記錄表可以選、有新版切換',await p.locator('.sheet [data-act=xpitem][data-v=all]:not([disabled])').count()===1&&await p.locator('.sheet [data-act=uvlnew]').count()===2);
 async function pdf(){await T("ui.xpReady=null;xpDo(reduce(current().events),'all','pdf');''");for(let i=0;i<60&&!(await T("!!ui.xpReady"));i++)await W(500);return J("var r=ui.xpReady;r?r.blob.slice(0,5).text().then(function(h){return JSON.stringify({sz:r.blob.size,h:h})}):'null'")}
 x=await pdf();ok('U14 目前版整張 PDF',x&&x.h==='%PDF-',x);
 await p.click('.sheet [data-act=uvlnew][data-v="1"]');await W(200);x=await pdf();ok('U14 新版整張 PDF',x&&x.h==='%PDF-',x);
 fs.writeFileSync(path.join(OUT,'uvl-ui.svg'),await T("xpItemSvg0(reduce(current().events),'all')"));
 x=await J("JSON.stringify({w:uvlWarn,e:uvlErr})");ok('U15 新版畫圖沒有警告、沒有錯誤',x.w.length===0&&!x.e,x);
 }catch(e){console.log('ERR at '+step+': '+e.message.split('\n')[0]);await shot('ERR');fail++}
 errs.forEach(e=>console.log("PAGEERR",e));ok("無頁面錯誤",errs.length===0,errs);
 console.log('ui-bo5-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})();
