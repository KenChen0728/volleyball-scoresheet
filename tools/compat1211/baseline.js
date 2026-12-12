// 12/11 舊資料相容基準：用「現在的測試版」把舊比賽、舊備份讀進來、重播、畫紙本，存成基準檔。
// 之後介面重整或接上 V7 紀錄表時，同一份 fixture 跑出來的結果要和基準一樣（不一樣就要說明原因）。
// 用法（在 repo 根目錄）：
//   node tools/compat1211/mk-fixture.js /tmp/compat/backup.json
//   python3 tools/mkhook.py beta/index.html /tmp/compat/hook.html
//   node tools/compat1211/baseline.js /tmp/compat/hook.html /tmp/compat/backup.json /tmp/compat/out
// 三條讀取路徑要得到一樣的結果：A 資料本來就在這台（localStorage）、B 從「賽事與紀錄」匯入整份備份、C 匯入單場檔案
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const K='nanshe-scoresheet-beta',sha=s=>crypto.createHash('sha256').update(s).digest('hex');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x).slice(0,300)))};
const fix=JSON.parse(fs.readFileSync(FIX,'utf8'));
// 每場：算不算得出來、局分、勝隊、紙本 SVG（去掉列印時間那一行）
const SNAP=`(function(){var o={};db.matches.forEach(function(m){var s=safeReduce(m),r={events:m.events.length,cup:m.cup||'',ok:!!s};
  if(s){var s2=reduce(JSON.parse(JSON.stringify(m.events)));r.deterministic=JSON.stringify(s2.sets)===JSON.stringify(s.sets);
    r.sets=[1,2,3].map(function(n){var q=s.sets[n];return q.started?q.score.t1+':'+q.score.t2:''});var w=setsWon(s);r.won=w.t1+':'+w.t2;r.over=matchOver(s);
    r.names=[s.teams.t1.name,s.teams.t2.name];r.amends=s.amends.length;r.sanctions=s.sanctions.map(function(x){return x.kind+x.who});
    var svg=ctSvg(s).replace(/<text[^>]*>排球電子記錄表 © [^<]*<\\/text>/,'');r.svg=svg;}
  o[m.id]=r});
 var c=db.cups.map(function(c){return {id:c.id,name:c.name,teams:liveTeams(c).length,sched:liveSched(c).length,linked:liveSched(c).filter(function(x){return schedMatch(x)}).length,nos:schedNos(c)}});
 return {matches:o,cups:c}})()`;
async function page(b){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(900);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();await p.waitForTimeout(200);return {c,p,errs}}
async function importFile(p,file){await p.click('[data-act=history]');await p.waitForTimeout(500);await p.setInputFiles('#import-file',file);await p.waitForTimeout(500);
  const g=p.locator('.sheet [data-act=impgo], .impx [data-act=impgo]');if(await g.count()){await g.first().click();await p.waitForTimeout(700)}}
(async()=>{const b=await chromium.launch();
  // A：資料本來就在這台
  let {c,p,errs}=await page(b);await p.evaluate(([K,d])=>localStorage.setItem(K,JSON.stringify(d)),[K,fix]);await p.reload();await p.waitForTimeout(1200);
  const A=await p.evaluate(s=>__T(s),SNAP);
  // 首頁、賽事與紀錄、資料夾各頁打得開
  await p.screenshot({path:OUT+'/A-home.png',fullPage:true});
  await p.click('[data-act=history]');await p.waitForTimeout(500);await p.screenshot({path:OUT+'/A-history.png',fullPage:true});
  const errsA=errs.slice();await c.close();
  // B：從賽事與紀錄匯入整份備份
  ({c,p,errs}=await page(b));await importFile(p,FIX);const B=await p.evaluate(s=>__T(s),SNAP);const errsB=errs.slice();await c.close();
  // C：匯入單場檔案（sim.json 的格式 {match:...}）
  const one=path.join(OUT,'one-match.json');fs.writeFileSync(one,JSON.stringify({match:fix.matches.find(m=>m.id==='compatsan')}));
  ({c,p,errs}=await page(b));await importFile(p,one);const C=await p.evaluate(s=>__T(s),SNAP);const errsC=errs.slice();await c.close();
  // 檢查
  const ids=fix.matches.map(m=>m.id);
  ok('A 全部比賽都讀得到',ids.every(id=>A.matches[id]),ids.filter(id=>!A.matches[id]));
  ok('A 全部算得出來（沒有異常資料）',ids.every(id=>A.matches[id]&&A.matches[id].ok),ids.filter(id=>!(A.matches[id]||{}).ok));
  ok('A 同一份事件重播兩次結果一樣',ids.every(id=>A.matches[id].deterministic));
  ok('A 資料夾、場次對應都在',A.cups.length===fix.cups.length&&A.cups[0].sched===fix.cups[0].sched.filter(x=>!x.del).length,A.cups);
  ok('B 匯入後場數一樣',Object.keys(B.matches).length===ids.length,Object.keys(B.matches).length);
  const same=(X,id)=>X.matches[id]&&['events','cup','sets','won','amends','svg'].every(k=>JSON.stringify(X.matches[id][k])===JSON.stringify(A.matches[id][k]));
  ok('B 每場事件數、資料夾、局分、更正、紙本 SVG 都和 A 一樣',ids.every(id=>same(B,id)),ids.filter(id=>!same(B,id)));
  ok('B 賽程編號一樣',JSON.stringify(B.cups.map(x=>x.nos))===JSON.stringify(A.cups.map(x=>x.nos)));
  ok('C 單場匯入紙本和 A 一樣',same(C,'compatsan'),C.matches.compatsan&&Object.keys(C.matches));
  ok('UNDO 版紙本和原本一樣',A.matches.compatundo.svg===A.matches[fix.matches.find(m=>m.id.startsWith('simsample')).id].svg);
  const base=fix.matches.find(m=>m.id.startsWith('simsample')).id;
  ok('AMEND 刪除再補記：局分和原本一樣',JSON.stringify(A.matches.compatamend.sets)===JSON.stringify(A.matches[base].sets));
  ok('判罰更正後是 2 號警告',JSON.stringify(A.matches.compatsan.sanctions)==='["W2"]',A.matches.compatsan.sanctions);
  ok('沒有畫面錯誤',!errsA.length&&!errsB.length&&!errsC.length,[errsA,errsB,errsC]);
  // 存基準：紙本 SVG 存檔＋SHA256
  const gold={build:await (async()=>'beta')(),matches:{}};
  for(const id of ids){const r=A.matches[id];fs.writeFileSync(path.join(OUT,id+'.svg'),r.svg||'');gold.matches[id]={events:r.events,cup:r.cup,sets:r.sets,won:r.won,amends:r.amends,sanctions:r.sanctions,svgSha256:r.svg?sha(r.svg):null}}
  gold.cups=A.cups;fs.writeFileSync(path.join(OUT,'golden.json'),JSON.stringify(gold,null,1));
  console.log('compat1211',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exitCode=1});
