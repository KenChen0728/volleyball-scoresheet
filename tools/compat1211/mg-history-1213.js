// 12/13 第二批：「賽事與紀錄」新外框（ChatGPT 管理元件 72a9d7d，legacyRecords）。照 MANAGEMENT-INTEGRATION.md 驗證：選擇、備份、匯入、刪除、最近刪除、資料夾、返回、單一工作階段、退回原頁
// 用法：node mg-history-1213.js <私人 hook> <公開 hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [PRIV,PUB,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
async function open(b,file,data,vp,dark){const c=await b.newContext({viewport:vp||{width:390,height:844},colorScheme:dark?'dark':'light',acceptDownloads:true});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,data]);await p.reload();await W(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  const T=s=>p.evaluate(s=>__T(s),s);await T("view='history';render();''");await W(300);return {c,p,errs,T}}
(async()=>{const b=await chromium.launch();let c,p,errs,T;
 ({c,p,errs,T}=await open(b,PRIV,fix));
 const M=p.locator('#app>.vb-management');
 ok('M1 私人版「賽事與紀錄」是新外框',await M.count()===1&&await T('mgErr')==='',await T('mgErr'));
 const nf=await p.locator('.vb-management [data-act=cupopen]:not([disabled])').count();
 ok('M1 舊資料多場未完成時，資料夾照樣打得開（不會被全部停用）',nf===fix.cups.length,[nf,fix.cups.length]);
 ok('M1 「新增資料夾」可以按',await p.locator('.vb-management [data-act=cupcreate]:not([disabled])').count()===1);
 const live=await p.locator('[data-vbui-slot=records] .rrow [data-act=open]').count(),done=await p.locator('[data-vbui-slot=records] .hrow[data-act=open]').count();
 const g=await T("var g=splitMatches();JSON.stringify({l:g.live.length,d:g.done.length})").then(JSON.parse);
 ok('M1 未完成、打完的比賽全部列出（沿用原本的列）',live===g.l&&done===g.d,[live,done,g]);
 ok('M1 備份、匯入、最近刪除都在',await p.locator('[data-vbui-slot=backup] #import-file').count()===1&&await p.locator('[data-vbui-slot=backup] [data-act=bksel]').count()===1&&await p.locator('[data-vbui-slot=trash]').count()===1);
 ok('M1 有私人測試版標籤',await p.locator('.vb-management .private-label').count()===1);
 await p.screenshot({path:path.join(OUT,'M1-history.png'),fullPage:true});
 // M2 選擇 → 原本的整頁勾選；取消回新外框
 await p.locator('[data-vbui-slot=records] [data-act=bksel]').first().click();await W(300);
 ok('M2 按「選擇」：用原本的勾選頁（備份、移動、印紙本、刪除）',await p.locator('.bkpick').count()===1&&await M.count()===0);
 await p.locator('.bkone').first().click();await W(200);
 ok('M2 勾一場後「備份」可以按',await p.locator('.selbar [data-act=bkgo]:not([disabled])').count()===1);
 await p.click('[data-act=bkcancel]');await W(300);ok('M2 取消：回到新外框',await M.count()===1);
 // M3 匯入
 const f=path.join(OUT,'fx.json');fs.writeFileSync(f,JSON.stringify(fix));
 await p.setInputFiles('#import-file',f);await W(800);
 const im=await p.locator('.impx').count()+await p.evaluate(()=>(document.getElementById('import-msg')||{}).textContent||'').then(t=>t.length?1:0);
 ok('M3 新外框裡的匯入照常（出現匯入清單或訊息）',im>=1);
 const cl=p.locator('.impx [data-act=impcancel],.impx [data-act=impclose]');if(await cl.count()){await cl.first().click();await W(300)}
 await T("importPlan=null;ui.importMsg='';render();''").catch(()=>{});await W(200);
 // M4 刪除未完成 → 最近刪除 → 救回
 const n0=await T('db.matches.length');
 await p.locator('[data-vbui-slot=records] [data-act=del-ask]').first().click();await W(200);
 await p.locator('[data-vbui-slot=records] [data-act=del-yes]').first().click();await W(400);
 ok('M4 刪除未完成的比賽：移到最近刪除',await T('db.matches.length')===n0-1&&await T('(db.trash||[]).length')>=1);
 ok('M4 最近刪除在新外框裡看得到',/最近刪除/.test(await p.locator('[data-vbui-slot=trash]').innerText()));
 const tb=p.locator('[data-vbui-slot=trash] [data-act=trashback]');if(await tb.count()){await tb.first().click();await W(400)}
 ok('M4 救回來',await T('db.matches.length')===n0);
 // M6 資料夾 → 原本的資料夾頁 → 返回
 await p.locator('.vb-management [data-act=cupopen]').first().click();await W(400);
 ok('M6 打開資料夾：進資料夾頁（12/13 第三批起也是新外框，分頁內容仍是原本的）',await T('view')==='cup');
 const bk=p.locator('.vb-head [data-act=history], .bar .barback').first();await bk.click();await W(400);
 ok('M6 從資料夾返回「賽事與紀錄」',await T('view')==='history'&&await M.count()===1,await T('view'));
 // M7 新增資料夾
 await p.click('.vb-management [data-act=cupcreate]');await W(300);
 ok('M7 新增資料夾：原本的命名視窗',await p.locator('.sheet').count()>=1&&await T("ui.cupSheet&&ui.cupSheet.type")==='name');
 await T("ui.cupSheet=null;render();''");
 // M11 返回主畫面
 await p.click('.vb-management .vb-head [data-act=home]');await W(300);ok('M11 返回鍵回主畫面',await T('view')==='home');
 await T("view='history';render();''");await W(200);
 // M10 存檔不明
 await T("impUnsure=true;render();''");await W(200);ok('M10 存檔狀態不明：停止畫面',await p.locator('.unsure').count()===1&&await M.count()===0);
 ok('M1–M11 無頁面錯誤',errs.length===0,errs);await c.close();
 // M5 一場進行中：資料夾、紀錄照常；首頁仍是續記卡
 ({c,p,errs,T}=await open(b,PRIV,{matches:[C(sim)],cups:fix.cups}));
 ok('M5 一場進行中：資料夾打得開、未完成列在上面',await p.locator('.vb-management [data-act=cupopen]:not([disabled])').count()===fix.cups.length&&await p.locator('[data-vbui-slot=records] .rrow').count()===1);
 ok('M5 無頁面錯誤',errs.length===0,errs);await c.close();
 // M8 元件出錯：退回原頁；M12 少插槽也退回
 ({c,p,errs,T}=await open(b,PRIV,fix));
 await T("window.VBUIManagement={project:function(){return {}},renderManagement:function(){return '<div class=\"vbui\">沒有插槽</div>'}};mgErr='';render();''");await W(200);
 ok('M12 新外框少了必要插槽：退回原本的頁面',await p.locator('.vb-management').count()===0&&await p.locator('main.page #import-file').count()===1&&/缺插槽/.test(await T('mgErr')),await T('mgErr'));
 await T("window.VBUIManagement={project:function(){throw new Error('測試錯誤')}};mgErr='';render();''");await W(200);
 ok('M8 新外框出錯：退回原本的頁面',await p.locator('main.page #import-file').count()===1&&/測試錯誤/.test(await T('mgErr')));
 await c.close();
 // M9 公開版
 ({c,p,errs,T}=await open(b,PUB,fix));
 ok('M9 公開版仍是原本的「賽事與紀錄」',await p.locator('.vb-management').count()===0&&await p.locator('main.page #import-file').count()===1);await c.close();
 // 尺寸
 for(const [tag,vp,dark] of [['320',{width:320,height:568},false],['390d',{width:390,height:844},true],['768',{width:768,height:1024},false],['1366',{width:1366,height:768},false]]){
  ({c,p,errs,T}=await open(b,PRIV,fix,vp,dark));
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  ok('尺寸 '+tag+'：沒有左右溢出、無錯誤',ov<=0&&errs.length===0,[ov,errs]);await p.screenshot({path:path.join(OUT,'S-'+tag+'.png')});await c.close()}
 console.log('mg-history-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
