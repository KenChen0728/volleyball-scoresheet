// 12/12 整合版匯入：實際點畫面的流程測試（全部虛構）
// 用法：node import-flow.js <hook.html> <backup.json> <輸出資料夾>
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
async function open(b,local,ctxOpt){const c=await b.newContext(Object.assign({viewport:{width:390,height:844},deviceScaleFactor:2,acceptDownloads:true},ctxOpt||{}));await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload();await p.waitForTimeout(700);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(300);return {c,p,errs,T:s=>p.evaluate(s=>__T(s),s)}}
async function imp(p,obj,name){const f=path.join(OUT,name+'.json');fs.writeFileSync(f,JSON.stringify(obj));await p.setInputFiles('#import-file',f);await p.waitForTimeout(400)}
const one=m=>({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]});
// 比較頁直接有這個選項就按；沒有就照 v0.8d 先選整場（保留手機／改用備份），再在下一頁選補不補齊
async function choose(p,v,shot){await p.locator('.impx [data-act=impview]').first().click();await p.waitForTimeout(200);if(shot)await p.screenshot({path:path.join(OUT,shot+'-compare.png')});
  const d=p.locator('.impx [data-act=impch][data-v='+v+']');if(await d.count()){await d.click();await p.waitForTimeout(200);return}
  await p.locator('.impx [data-act='+(v==='fill'||v==='keep'?'impkeepopt':'impbackopt')+']').click();await p.waitForTimeout(200);
  const d2=p.locator('.impx [data-act=impch][data-v='+v+']');if(await d2.count()){await d2.click();await p.waitForTimeout(200)}}
(async()=>{const b=await chromium.launch();
 // 先在頁面裡做出「完整版」和「接手版」
 let {c,p,T}=await open(b,{matches:[],cups:[]});
 const made=await T(`(function(base){var C=function(x){return JSON.parse(JSON.stringify(x))};var rich=C(base),ss=rich.events.map(function(e){return e.type}).indexOf('SET_STARTED'),s0=reduce(base.events);
   function mk(id,type,data){return {id:id,matchId:rich.id,seq:0,at:rich.events[1].at,device:'scorer-table',type:type,data:data}}
   rich.events.splice(ss,0,mk('f-n1','PLAYER_NAME_SET',{team:'t1',no:s0.teams.t1.players[0].no,name:'王小明'}),mk('f-st','STAFF_SET',{team:'t1',field:'coach',value:'林教練'}),mk('f-rf','INFO_SET',{field:'ref1',value:'李裁判'}),mk('f-rm','INFO_SET',{field:'remarks',value:'測試記事'}));
   rich.events.forEach(function(e,i){e.seq=i+1});
   var clean=C(rich);clean.events=clean.events.map(function(e,i){var y=JSON.parse(syncClean(e));y.seq=i+1;y.matchId=rich.id;return y});
   var pt={id:'f-plus',matchId:rich.id,seq:0,at:rich.events[rich.events.length-1].at,device:'other',type:'POINT',data:{set:reduce(rich.events).setNo,team:'t1'}};
   var cleanPlus=C(clean);cleanPlus.events.push(C(pt));var richPlus=C(rich);richPlus.events.push(C(pt));
   return {rich:rich,clean:clean,cleanPlus:cleanPlus,richPlus:richPlus,svgRich:ctSvg(reduce(rich.events)),svgRichPlus:ctSvg(reduce(richPlus.events))}})(${JSON.stringify(sim)})`);
 await c.close();
 const strip=s=>s.replace(/<text[^>]*>排球電子記錄表 © [^<]*<\/text>/,'');
 // F1 分岔：改用備份檔，要先存下這台的（電腦走下載）
 const loc=C(sim);loc.events.push({id:'local-only',matchId:sim.id,seq:999,at:loc.events.at(-1).at,device:'scorer-table',type:'TIMEOUT',data:{set:1,team:'t2'}});
 const inc=C(sim);inc.events.push({id:'file-a',matchId:sim.id,seq:999,at:inc.events.at(-1).at,device:'other',type:'POINT',data:{set:1,team:'t1'}});
 ({c,p,T}=await open(b,{matches:[loc],cups:[]}));await imp(p,one(inc),'f1');
 ok('F1 分岔列在「要你決定」',(await p.locator('.impx').innerText()).includes('可檢查差異'));
 await choose(p,'replace','f1');
 ok('F1 存好之前「確定」不能按',await p.locator('.impx [data-act=impconf]').isDisabled());
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.impx [data-act=impbk]').click()]);const dp=await dl.path();const saved=JSON.parse(fs.readFileSync(dp,'utf8'));await p.waitForTimeout(200);
 ok('F1 存下來的是這台原本那場（舊版備份格式）',saved.app==='volleyball-scoresheet'&&saved.version===1&&saved.match&&saved.match.events.some(e=>e.id==='local-only'),Object.keys(saved));
 ok('F1 存下來的檔案舊版驗證會過',await T('validMatch('+JSON.stringify(saved.match)+')'));
 ok('F1 只送出、沒勾方框，還是不能按',await p.locator('.impx [data-act=impconf]').isDisabled());
 await p.screenshot({path:path.join(OUT,'f1-step.png')});
 await p.locator('.impx input[data-act=impbkok]').click();await p.waitForTimeout(150);
 await p.locator('.impx [data-act=impconf]').click();await p.waitForTimeout(150);
 ok('F1 回到清單，選擇變成改用備份檔',(await p.locator('.impx').innerText()).includes('已選改用備份'));
 await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(300);
 let r=await T("({ev:db.matches[0].events.map(function(e){return e.id}),msg:ui.importMsg})");
 ok('F1 匯入後換成備份檔版本',!r.ev.includes('local-only')&&r.ev.includes('file-a')&&/更新 1 場/.test(r.msg),r);await c.close();
 // F2 接手版較新但缺姓名：改用備份檔＋補齊
 ({c,p,T}=await open(b,{matches:[made.rich],cups:[]}));await imp(p,one(made.cleanPlus),'f2');
 await choose(p,'replacefill','f2');const stepTxt=await p.locator('.impx').innerText();
 ok('F2 補齊清單列出姓名、教練、裁判、記事',['王小明','林教練','李裁判','測試記事'].every(x=>stepTxt.includes(x)),stepTxt.slice(0,300));
 await p.screenshot({path:path.join(OUT,'f2-step.png')});
 await Promise.all([p.waitForEvent('download'),p.locator('.impx [data-act=impbk]').click()]);await p.waitForTimeout(150);
 await p.locator('.impx input[data-act=impbkok]').click();await p.locator('.impx [data-act=impconf]').click();await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(300);
 r=await T("(function(){var m=db.matches[0];return {ids:m.events.map(function(e){return e.id}).join(','),svg:ctSvg(reduce(m.events))}})()");
 ok('F2 進度用備份（多 1 分）、順序和備份相同',r.ids===made.cleanPlus.events.map(e=>e.id).join(','));
 ok('F2 紙本和「有姓名＋多 1 分」逐字相同',strip(r.svg)===strip(made.svgRichPlus));await c.close();
 // F3 進度相同、這台少姓名：補齊這台
 ({c,p,T}=await open(b,{matches:[made.clean],cups:[]}));await imp(p,one(made.rich),'f3');
 await choose(p,'fill','f3');await Promise.all([p.waitForEvent('download'),p.locator('.impx [data-act=impbk]').click()]);await p.waitForTimeout(150);
 await p.locator('.impx input[data-act=impbkok]').click();await p.locator('.impx [data-act=impconf]').click();await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(300);
 r=await T("(function(){var m=db.matches[0];return {ids:m.events.map(function(e){return e.id+'|'+e.at}).join(','),svg:ctSvg(reduce(m.events))}})()");
 ok('F3 事件順序、時間都沒變',r.ids===made.clean.events.map(e=>e.id+'|'+e.at).join(','));
 ok('F3 紙本和完整版逐字相同',strip(r.svg)===strip(made.svgRich));await c.close();
 // F4 iPhone 分享被取消：不能換
 ({c,p,T}=await open(b,{matches:[loc],cups:[]},{userAgent:devices['iPhone 13'].userAgent}));
 await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=()=>Promise.reject(Object.assign(new Error('x'),{name:'AbortError'}))});
 await imp(p,one(inc),'f4');await choose(p,'replace');await p.locator('.impx [data-act=impbk]').click();await p.waitForTimeout(300);
 ok('F4 取消分享：顯示未完成備份、方框不能勾、不能按確定',(await p.locator('.impx').innerText()).includes('未完成備份')&&await p.locator('.impx input[data-act=impbkok]').isDisabled()&&await p.locator('.impx [data-act=impconf]').isDisabled());
 await p.screenshot({path:path.join(OUT,'f4-cancel.png')});await c.close();
 // F5 正在連線傳送的比賽：跳過
 ({c,p,T}=await open(b,{matches:[C(sim)],cups:[]}));await T("share={code:'TEST',made:true,mid:"+JSON.stringify(sim.id)+"};''");
 const more=C(sim);more.events.push({id:'x9',matchId:sim.id,seq:999,at:more.events.at(-1).at,device:'o',type:'POINT',data:{set:1,team:'t1'}});
 await imp(p,one(more),'f5');r=await T("ui.importPlan?{skip:ui.importPlan.skip.length,newer:ui.importPlan.newer.length}:null");
 ok('F5 連線傳送中的比賽跳過，不更新',r&&r.skip===1&&r.newer===0,r);await T("share=null;''");await c.close();
 // F6 另一分頁寫過：不能匯入
 ({c,p,T}=await open(b,{matches:[],cups:[]}));await T("staleTab=true;''");await imp(p,one(C(sim)),'f6');
 ok('F6 另一分頁寫過：直接說明不能匯入',(await p.locator('#import-msg').innerText()).includes('另一個分頁'));await c.close();
 // F7 場上隊長：上一場指定的不帶到下一場
 ({c,p,T}=await open(b,{matches:[],cups:[]}));
 const cap=await T(`(function(sim){var s0=reduce(sim.events),t=s0.teams.t1,cap=t.captain,lu=s0.sets[1].lineups.t1,x=t.players.map(function(p){return p.no}).filter(function(n){return n!==cap&&lu.indexOf(n)>=0})[0];
   var ev=sim.events.concat([{id:'gc1',matchId:sim.id,seq:9999,at:sim.events[sim.events.length-1].at,device:'d',type:'GAME_CAPTAIN_SET',data:{set:1,team:'t1',no:x}}]);var tA=reduce(ev).teams.t1;
   var snap=bookSnap(Object.assign({},tA,{players:tA.entry||tA.players}));var tb=JSON.parse(JSON.stringify(snap));tb.captain=cap;var lineB=lu.filter(function(n){return n!==cap}).concat([t.players.map(function(p){return p.no}).filter(function(n){return lu.indexOf(n)<0})[0]]);
   return {carried:snap.capOrder||null,acting:actingCap({cur:{t1:lineB},lineups:{t1:lineB},gameCaptain:{t1:null}},tb,'t1')}})(${JSON.stringify(sim)})`);
 ok('F7 下一場不會自動圈上一場的場上隊長（要重新問）',cap.carried===null&&cap.acting===null,cap);await c.close();
 console.log('import-flow',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exitCode=1});
