// 12/13 第三批：資料夾頁新外框（ChatGPT 258d05f renderLegacyFolder）。每個分頁的按鈕和原頁逐一比對；返回、存成檔案、裁判分頁開關、退回原頁、尺寸
// 用法：node mg-folder-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [PRIV,PUB,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
async function open(b,file,vp,dark){const c=await b.newContext({viewport:vp||{width:390,height:844},colorScheme:dark?'dark':'light'});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,fix]);await p.reload();await W(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  const T=s=>p.evaluate(s=>__T(s),s);await T("view='history';render();''");await W(300);return {c,p,errs,T}}
// 一個分頁裡所有按鈕／欄位的動作（不含頁首和分頁列），用來和原頁比對
const acts=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel)].flatMap(r=>[...r.querySelectorAll('[data-act],input,select')].map(e=>(e.getAttribute('data-act')||e.tagName)+':'+(e.getAttribute('data-v')||e.getAttribute('data-id')||'')+(e.disabled?':x':''))).sort(),sel);
(async()=>{const b=await chromium.launch();let {c,p,errs,T}=await open(b,PRIV);
 await p.locator('.vb-management [data-act=cupopen]').first().click();await W(400);
 ok('F1 私人版資料夾頁是新外框',await T('view')==='cup'&&await p.locator('#app>.vb-management').count()===1&&await T('mgFoldErr')==='',await T('mgFoldErr'));
 const tabs=await p.locator('.vb-management [data-act=cuptab]').evaluateAll(x=>x.map(e=>e.getAttribute('data-v')));
 ok('F1 分頁：賽程、積分、隊伍、裁判（XP_ON 開）',JSON.stringify(tabs)===JSON.stringify(['sched','rank','teams','refs']),tabs);
 for(const t of ['sched','rank','teams','refs']){
  await T(`cupView.tab='${t}';homeKit=true;render();''`);await W(250);
  const slot={sched:'legacy-sched',rank:'legacy-rank',teams:'legacy-teams',refs:'legacy-refs'}[t];
  const nw=await acts(p,`[data-vbui-slot=${slot}],[data-vbui-slot=folder-tools]`);
  const cur=await p.locator('.vb-management [data-act=cuptab][aria-current=page]').getAttribute('data-v');
  await p.screenshot({path:path.join(OUT,'F-'+t+'.png'),fullPage:true});
  await T(`homeKit=false;render();''`);await W(250);
  const od=await acts(p,'main.page .cupgrp');
  ok(`F2 「${t}」分頁：所有按鈕和原頁一模一樣（${od.length} 個）`,JSON.stringify(nw)===JSON.stringify(od)&&od.length>0,{nw:nw.slice(0,20),od:od.slice(0,20),n:[nw.length,od.length]});
  ok(`F2 「${t}」分頁標示在正確的分頁`,cur===t,cur);
  await T(`homeKit=true;render();''`);await W(150)}
 // 分頁切換用原本的 cuptab
 await T("cupView.tab='sched';render();''");await W(200);await p.click('.vb-management [data-act=cuptab][data-v=teams]');await W(250);
 ok('F3 按「隊伍」分頁：切過去',await T('cupView.tab')==='teams'&&await p.locator('[data-vbui-slot=legacy-teams]').count()===1);
 // 存成檔案、更多
 await p.click('[data-vbui-slot=folder-tools] [data-act=cupsave]');await W(250);ok('F4 「存成檔案」照原本開視窗',await T('ui.cupSheet&&ui.cupSheet.type')!==null&&await p.locator('.sheet').count()>=1,await T('JSON.stringify(ui.cupSheet)'));
 await T("ui.cupSheet=null;render();''");
 // 返回：從賽事與紀錄來的回賽事與紀錄
 await p.click('.vb-management .vb-head [data-act=history]');await W(300);ok('F5 從「賽事與紀錄」進來，返回回到「賽事與紀錄」',await T('view')==='history');
 // 從首頁來的回首頁
 await T(`cupView={id:db.cups[0].id,div:CUP_DIVS[0],grp:'',from:'home',tab:'sched'};view='cup';render();''`);await W(300);
 await p.click('.vb-management .vb-head [data-act=home]');await W(300);ok('F5 從首頁進來，返回回到首頁',await T('view')==='home');
 // 裁判分頁關掉
 await T(`XP_ON=false;cupView={id:db.cups[0].id,div:CUP_DIVS[0],grp:'',from:'',tab:'refs'};view='cup';render();''`);await W(300);
 const t2=await p.locator('.vb-management [data-act=cuptab]').evaluateAll(x=>x.map(e=>e.getAttribute('data-v')));
 ok('F6 XP_ON 關：沒有裁判分頁，原本選裁判的改回賽程',!t2.includes('refs')&&await T('cupView.tab')==='sched',[t2,await T('cupView.tab')]);
 await T("XP_ON=true;render();''");
 ok('F1–F6 無頁面錯誤',errs.length===0,errs);
 // 退回原頁
 await T(`cupView={id:db.cups[0].id,div:CUP_DIVS[0],grp:'',from:'',tab:'sched'};var o=window.VBUIManagement;window.VBUIManagement=Object.assign({},o,{renderLegacyFolder:function(){return '<div class="vbui"><div data-vbui-slot="alerts"></div></div>'}});mgFoldErr='';view='cup';render();''`);await W(250);
 ok('F7 新外框少了插槽：退回原本的資料夾頁',await p.locator('.vb-management').count()===0&&await p.locator('main.page .cuptabs').count()===1&&/插槽/.test(await T('mgFoldErr')),await T('mgFoldErr'));
 await T(`window.VBUIManagement=Object.assign({},window.VBUIManagement,{renderLegacyFolder:function(){throw new Error('測試錯誤')}});mgFoldErr='';render();''`);await W(250);
 ok('F7 新外框出錯：退回原本的資料夾頁',await p.locator('main.page .cuptabs').count()===1&&/測試錯誤/.test(await T('mgFoldErr')));
 await c.close();
 ({c,p,errs,T}=await open(b,PUB));await T(`cupView={id:db.cups[0].id,div:CUP_DIVS[0],grp:'',from:'',tab:'sched'};view='cup';render();''`);await W(250);
 ok('F8 公開版仍是原本的資料夾頁',await p.locator('.vb-management').count()===0&&await p.locator('main.page .cuptabs').count()===1);await c.close();
 for(const [tag,vp,dark] of [['320',{width:320,height:568},false],['390d',{width:390,height:844},true],['768',{width:768,height:1024},false],['1366',{width:1366,height:768},false]]){
  ({c,p,errs,T}=await open(b,PRIV,vp,dark));
  for(const t of ['sched','rank','teams']){await T(`cupView={id:db.cups[0].id,div:CUP_DIVS[0],grp:'',from:'',tab:'${t}'};view='cup';render();''`);await W(250);
   const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   const bgok=await p.evaluate(()=>{const e=document.querySelector('#app>.vbui');return !!e&&e.getBoundingClientRect().height>=document.documentElement.scrollHeight-2});
   ok('尺寸 '+tag+' '+t+'：新外框背景撐滿整頁（不會捲到一半斷掉）',bgok);
   if(t==='sched')await p.screenshot({path:path.join(OUT,'S-'+tag+'.png')});
   ok('尺寸 '+tag+' '+t+'：沒有左右溢出、無錯誤',ov<=0&&errs.length===0,[ov,errs])}
  await c.close()}
 console.log('mg-folder-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
