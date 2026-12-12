// 12/13 第四批：賽前 v0.9（ChatGPT dc45265）。每一頁的按鈕、欄位和原頁逐一比對；建議步驟、開局確認 I–VI、XP_ON、開賽後不出現、退回原頁、尺寸與捲動
// 用法：node pf-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [PRIV,PUB,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const draft=C(sim);draft.id='pf-draft';
draft.events=draft.events.slice(0,draft.events.findIndex(e=>e.type==='SET_STARTED')).map(e=>Object.assign({},e,{matchId:'pf-draft'}));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
async function open(b,file,vp,dark){const c=await b.newContext({viewport:vp||{width:390,height:844},colorScheme:dark?'dark':'light'});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[draft],cups:[]}]);await p.reload();await W(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  const T=s=>p.evaluate(s=>__T(s),s);await T("db.currentId='pf-draft';view='setup';ui.page='info';render();''");await W(300);return {c,p,errs,T}}
const ctl=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel)].flatMap(r=>[...r.querySelectorAll('[data-act],input,select,textarea,[id]')]).filter(e=>!e.closest('svg')).map(e=>[e.tagName,e.getAttribute('data-act')||'',e.getAttribute('data-v')||'',e.getAttribute('data-page')||'',e.getAttribute('data-field')||'',e.id||'',e.disabled?'x':'',e.getAttribute('aria-disabled')||''].join('|')).sort(),sel);
(async()=>{const b=await chromium.launch();let {c,p,errs,T}=await open(b,PRIV);
 const pages=['info','refs','roster','toss','lineup'];
 for(const [i,pg] of pages.entries()){
  await T(`homeKit=true;ui.page='${pg}';render();''`);await W(250);
  const nw=await ctl(p,'main.page,nav.nav'),st=await p.locator('main.page .vbp-stage').innerText().catch(()=>'');
  await p.screenshot({path:path.join(OUT,'P-'+pg+'.png')});
  await T(`homeKit=false;render();''`);await W(250);const od=await ctl(p,'main.page,nav.nav');
  ok(`P1 「${pg}」頁：按鈕、欄位、ID、停用狀態和原頁一模一樣（${od.length} 個）`,JSON.stringify(nw)===JSON.stringify(od)&&od.length>0,{n:[nw.length,od.length],d:nw.filter(x=>!od.includes(x)).concat(od.filter(x=>!nw.includes(x))).slice(0,8)});
  ok(`P1 「${pg}」頁：上方標示「建議步驟 ${i+1} / 6」`,new RegExp('建議步驟 '+(i+1)+' / 6').test(st),st);
  await T(`homeKit=true;render();''`)}
 ok('P2 步驟列加上新樣式，原本的步驟按鈕都在',await p.locator('nav.nav.vbp-nav').count()===1);
 // 開局確認
 const lk=await T("var s=reduce(current().events),c=s.sets[1];JSON.stringify({left:c.left,serve:c.serve,locked:c.locked,l:c.lineups})").then(JSON.parse);
 await T("ui.page='lineup';ui.cs=true;render();''");await W(300);
 const cells=await p.locator('.sheet .vbp-confirm .vbp-positions>div').count();
 ok('P3 開局確認：多了兩隊 I–VI 核對（12 格）',cells===12,[cells,lk]);
 const shown=await p.locator('.sheet .vbp-confirm .vbp-positions b').evaluateAll(x=>x.map(e=>Number(e.textContent)));
 ok('P3 核對的背號就是陣容（A 隊＝第 1 局左邊）',JSON.stringify(shown)===JSON.stringify(lk.l[lk.left].concat(lk.l[lk.left==='t1'?'t2':'t1'])),[shown,lk]);
 const nwc=await ctl(p,'.sheet');await p.screenshot({path:path.join(OUT,'P-confirm.png')});
 await T("homeKit=false;render();''");await W(200);const odc=await ctl(p,'.sheet');
 ok('P3 開局確認的時間、延後原因、返回、確認按鈕和原本一模一樣',JSON.stringify(nwc)===JSON.stringify(odc)&&odc.some(x=>x.includes('cs-yes'))&&odc.some(x=>x.includes('cs-time')),{n:[nwc.length,odc.length]});
 await T("homeKit=true;render();''");await W(200);
 // XP_ON 關
 await T("XP_ON=false;ui.cs=false;ui.page='roster';render();''");await W(200);
 ok('P4 XP_ON 關：沒有裁判步驟，名單是「建議步驟 2 / 5」',/建議步驟 2 \/ 5/.test(await p.locator('main.page .vbp-stage').innerText().catch(()=>'')));
 await T("XP_ON=true;render();''");
 // 開局後不出現
 await T("ui.page='lineup';ui.cs=true;render();''");await W(200);
 const t0=await p.locator('#cs-time').inputValue().catch(()=>'');
 await p.locator('.sheet [data-act=cs-yes]').click();await W(500);
 const st1=await T("reduce(current().events).sets[1].started");
 ok('P5 原本的「確認開始」照常開出第 1 局（這台沒有其他進行中的比賽）',st1===true,[st1,t0,await T('JSON.stringify(ui.toast)')]);
 await T("render();''");await W(200);
 ok('P5 開賽後不再出現賽前標示',await p.locator('.vbp-stage,.vbp-confirm,.vbp-nav').count()===0);
 ok('P1–P5 無頁面錯誤',errs.length===0,errs);await c.close();
 // 退回原頁
 ({c,p,errs,T}=await open(b,PRIV));
 await T("window.VBUIPreflight={renderPage:function(){throw new Error('測試錯誤')},renderNav:function(){throw new Error('測試錯誤')},renderConfirmation:function(){throw new Error('測試錯誤')}};pfErr='';ui.page='roster';render();''");await W(200);
 ok('P6 元件出錯：用原本的頁面，畫面照常',await p.locator('.vbp-stage').count()===0&&await p.locator('main.page').count()===1&&/測試錯誤/.test(await T('pfErr')));
 await c.close();
 ({c,p,errs,T}=await open(b,PUB));await T("ui.page='roster';render();''");await W(200);
 ok('P7 公開版沒有賽前新標示',await p.locator('.vbp-stage,.vbp-nav').count()===0);await c.close();
 // 尺寸、開局確認捲動
 for(const [tag,vp,dark] of [['320',{width:320,height:568},false],['390d',{width:390,height:844},true],['844x390',{width:844,height:390},false],['768',{width:768,height:1024},false],['1366',{width:1366,height:768},false]]){
  ({c,p,errs,T}=await open(b,PRIV,vp,dark));
  await T("ui.page='lineup';ui.cs=true;render();''");await W(300);
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  const yes=p.locator('.sheet [data-act=cs-yes]');await yes.scrollIntoViewIfNeeded();
  const vis=await yes.isVisible()&&await yes.evaluate(e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.top>=0});
  await p.screenshot({path:path.join(OUT,'S-confirm-'+tag+'.png')});
  ok('尺寸 '+tag+'：開局確認沒有左右溢出，捲得到「確認開始」，無錯誤',ov<=0&&vis&&errs.length===0,[ov,vis,errs]);await c.close()}
 console.log('pf-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
