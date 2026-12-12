// 12/12「私人測試版」標籤：各畫面截圖、版面檢查（全部虛構）
// 用法：node label-shots.js <私人產物 hook> <公開版 hook> <backup.json> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [PRIV,PUB,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const sim=JSON.parse(fs.readFileSync(FIX,'utf8')).matches.find(m=>m.id.startsWith('simsample'));const K='nanshe-scoresheet-beta';
const base=JSON.parse(JSON.stringify(sim));base.events=base.events.slice(0,88);
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const sizes=[[320,568],[390,844],[568,320],[844,390],[768,1024],[1366,768]];
async function page(b,hook,w,h,scheme){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,colorScheme:scheme});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+hook);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[base],cups:[{id:'cupx',name:'模擬盃',teams:[],sched:[]}]}]);await p.reload();await p.waitForTimeout(400);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();await p.waitForTimeout(100);return {c,p,errs,T:s=>p.evaluate(s=>__T(s),s)}}
const check=p=>p.evaluate(()=>{const l=[...document.querySelectorAll('.private-label')].filter(e=>e.getClientRects().length);const vw=innerWidth;
  const out=l.filter(e=>{const r=e.getBoundingClientRect();return r.right>vw+0.5||r.left<-0.5}).length;
  const hit=l.filter(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return t&&t!==e&&!e.contains(t)&&!t.contains(e)&&getComputedStyle(t).pointerEvents!=='none'&&(t.closest('button')||t.matches('input'))}).length;
  return {n:l.length,out,hit,docW:document.documentElement.scrollWidth<=vw+1,tab:l.some(e=>e.tabIndex>=0)}});
(async()=>{const b=await chromium.launch();
 for(const [w,h] of sizes)for(const sch of ['light','dark']){
  const {c,p,errs,T}=await page(b,PRIV,w,h,sch);const tag=w+'x'+h+'-'+sch;
  let r=await check(p);ok(tag+' 主畫面有標籤、沒有超出、沒有橫向捲動',r.n>=1&&!r.out&&r.docW&&!r.tab,r);
  if(w===390||w===844||w===320||w===568)await p.screenshot({path:path.join(OUT,tag+'-home.png')});
  await p.click('[data-act=history]');await p.waitForTimeout(200);r=await check(p);ok(tag+' 賽事與紀錄有標籤',r.n>=1&&!r.out&&r.docW,r);
  if(w===390&&sch==='light')await p.screenshot({path:path.join(OUT,tag+'-history.png')});
  // 比賽中：標籤在上方次行，比分中線不動
  await T("db.currentId='"+base.id+"';view='setup';ui.page='play';render();''");await p.waitForTimeout(250);
  r=await check(p);const mid=await p.evaluate(()=>{const big=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&!e.closest('.bar')&&/^\d+$/.test(e.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)>=40&&e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top)]});const tm=[...document.querySelectorAll('.bar *')].filter(e=>/開始/.test(e.textContent)&&e.children.length<3).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.right)});const h1=document.querySelector('.bar h1'),hr=h1&&h1.getBoundingClientRect(),cen=h1&&h1.classList.contains('barmid')?Math.round(hr.left+hr.width/2):null;return {big,tm:tm.slice(0,1),cen,vw:innerWidth}});
  const where=await p.evaluate(()=>[...document.querySelectorAll('.private-label')].filter(e=>e.getClientRects().length).map(e=>e.classList.contains('pl-mid')?'mid':e.classList.contains('pl-bar')?'bar':'other'));
  ok(tag+' 比賽畫面有一個標籤（寬：上方；窄：比分中央發球指示下方）、沒有蓋到按鈕',where.length===1&&where[0]===(w>=700?'bar':'mid')&&!r.out&&!r.hit,{where,r});
  if(sch==='light'&&(w===390||w===844||w===320||w===568))await p.screenshot({path:path.join(OUT,tag+'-play.png')});
  fs.appendFileSync(path.join(OUT,'barmid.txt'),'priv '+tag+' '+JSON.stringify(mid)+'\n');
  ok(tag+' 沒有畫面錯誤',!errs.length,errs);await c.close();
 }
 // 公開版：同一個比賽畫面的標題中線，和私人版比
 for(const [w,h] of sizes){const {c,p,T}=await page(b,PUB,w,h,'light');
  ok(w+'x'+h+' 公開版沒有標籤',(await check(p)).n===0);
  await T("db.currentId='"+base.id+"';view='setup';ui.page='play';render();''");await p.waitForTimeout(250);
  const mid=await p.evaluate(()=>{const big=[...document.querySelectorAll('body *')].filter(e=>e.children.length===0&&!e.closest('.bar')&&/^\d+$/.test(e.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)>=40&&e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top)]});const tm=[...document.querySelectorAll('.bar *')].filter(e=>/開始/.test(e.textContent)&&e.children.length<3).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.right)});const h1=document.querySelector('.bar h1'),hr=h1&&h1.getBoundingClientRect(),cen=h1&&h1.classList.contains('barmid')?Math.round(hr.left+hr.width/2):null;return {big,tm:tm.slice(0,1),cen,vw:innerWidth}});
  const pm=fs.readFileSync(path.join(OUT,'barmid.txt'),'utf8').split('\n').find(l=>l.startsWith('priv '+w+'x'+h+'-light '));const pc=pm&&JSON.parse(pm.split(' ').slice(2).join(' '));
  ok(w+'x'+h+' 大比分、球場位置、上方時間和公開版一樣，置中標題中線差 ≤1px',mid&&pc&&JSON.stringify(mid.big)===JSON.stringify(pc.big)&&JSON.stringify(mid.tm)===JSON.stringify(pc.tm)&&(mid.cen==null||Math.abs(mid.cen-pc.cen)<=1)&&mid.big.length>=2,{pub:mid,priv:pc});
  await c.close()}
 // 觀看：窄的時候在中央發球指示下方，比分位置和公開版一樣
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390]]){const res=[];for(const hook of [PRIV,PUB]){const {c,p,T}=await page(b,hook,w,h,'light');
   await T("var ws=reduce(db.matches[0].events);wt={code:'ABCDEF',state:'ok',s:ws,list:db.matches[0].events,on:true,u:Date.now()};view='watch';render();''");await p.waitForTimeout(250);
   res.push(await p.evaluate(()=>({labels:[...document.querySelectorAll('.private-label')].filter(e=>e.getClientRects().length).map(e=>e.className),
     sc:[...document.querySelectorAll('.wsc b')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width)]}),docW:document.documentElement.scrollWidth<=innerWidth+1})));
   if(hook===PRIV)await p.screenshot({path:path.join(OUT,w+'x'+h+'-watch.png')});await c.close()}
  const [pv,pb]=res;ok(w+'x'+h+' 觀看：私人版有一個標籤、公開版沒有、兩邊大比分位置一樣（中央發球指示可在容器內移動）、沒有橫向捲動',pv.labels.length===1&&pb.labels.length===0&&JSON.stringify([pv.sc[0],pv.sc[2]])===JSON.stringify([pb.sc[0],pb.sc[2]])&&pv.docW,{pv,pb})}
 // 其他畫面：關於、分享、匯入、觀看
 {const {c,p,T}=await page(b,PRIV,390,844,'light');
  await T("ui.about='about';render();''");await p.waitForTimeout(150);const ab=await p.locator('.sheet.about').innerText();
  ok('關於：版本列寫「私人測試版 · 版本號」（不重複「測試版」）、標題是私人測試版',/私人測試版 · \d{4}\.\d{2}\.\d{2}\.\d+/.test(ab)&&!/私人測試版 · 測試版/.test(ab)&&ab.includes('排球電子記錄表｜私人測試版'),ab.slice(0,300));
  await p.screenshot({path:path.join(OUT,'390-about.png')});
  await T("ui.about='intro';render();''");await p.waitForTimeout(150);ok('首次說明多一句「僅供測試，請勿記錄正式比賽。」',(await p.locator('.sheet.about').innerText()).includes('僅供測試，請勿記錄正式比賽。'));
  await T("ui.about=null;render();''");
  ok('觀看畫面上方有標籤',await T("watchHtml().indexOf('private-label')>=0"));
  ok('分享視窗（還沒分享、分享中）說明只連測試資料庫',await T("(function(){var a=syncSheetHtml({},false);share={code:'TESTAA',made:true};var b=syncSheetHtml({},false);share=null;return /只連測試資料庫/.test(a)&&/只連測試資料庫/.test(b)})()"));
  await p.click('[data-act=history]');await p.waitForTimeout(150);
  const f=path.join(OUT,'in.json');const m2=JSON.parse(JSON.stringify(base));m2.id='m-add2';m2.events.forEach(e=>e.matchId='m-add2');fs.writeFileSync(f,JSON.stringify({app:'volleyball-scoresheet',version:1,matches:[m2],cups:[]}));
  await p.setInputFiles('#import-file',f);await p.waitForTimeout(300);
  ok('匯入視窗標題旁有標籤（只有一個）',await p.locator('.impx .private-label').count()===1);
  await p.screenshot({path:path.join(OUT,'390-import.png')});await c.close()}
 console.log('label-shots',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exitCode=1});
