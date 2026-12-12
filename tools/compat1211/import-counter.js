// 12/12 匯入反例測試（ChatGPT 審查 #7649608609 的 P0/P1）：全部虛構資料
// 用法：node import-counter.js <hook.html> <backup.json> <輸出資料夾>
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const t0=Date.now();const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+'['+((Date.now()-t0)/1000|0)+'s] '+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
async function open(b,local,ctxOpt){const c=await b.newContext(Object.assign({viewport:{width:390,height:844},deviceScaleFactor:1,acceptDownloads:true},ctxOpt||{}));await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload();await p.waitForTimeout(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(250);return {c,p,T:s=>p.evaluate(s=>__T(s),s)}}
async function imp(p,obj,name){const f=path.join(OUT,name+'.json');fs.writeFileSync(f,JSON.stringify(obj));await p.setInputFiles('#import-file',f);await p.waitForTimeout(350)}
const one=m=>({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]});
const raw=p=>p.evaluate(K=>localStorage.getItem(K),K);
const txt=async p=>(await p.locator('.impx').count())?(await p.locator('.impx').innerText()):'';
const click=async(p,sel)=>{await p.locator('.impx '+sel).first().click();await p.waitForTimeout(180)};
async function backupAndConfirm(p){await Promise.all([p.waitForEvent('download'),click(p,'[data-act=impbk]')]);await p.waitForTimeout(150);await click(p,'input[data-act=impbkok]');await click(p,'[data-act=impconf]')}
const shot=(p,n)=>p.screenshot({path:path.join(OUT,n+'.png')});
(async()=>{const b=await chromium.launch();
 // 虛構比賽：第 1 局打到一半（11:5），再做「有姓名」「連線清掉姓名」兩種版本
 let {c,p,T}=await open(b,{matches:[],cups:[]});
 const F=await T(`(function(base){var C=function(x){return JSON.parse(JSON.stringify(x))};var mid=C(base);mid.events=mid.events.slice(0,88);
   var rich=C(mid),ss=rich.events.map(function(e){return e.type}).indexOf('SET_STARTED'),s0=reduce(mid.events);
   function mk(id,type,data){return {id:id,matchId:rich.id,seq:0,at:rich.events[1].at,device:'scorer-table',type:type,data:data}}
   rich.events.splice(ss,0,mk('f-n1','PLAYER_NAME_SET',{team:'t1',no:s0.teams.t1.players[0].no,name:'王小明'}),mk('f-st','STAFF_SET',{team:'t1',field:'coach',value:'林教練'}),mk('f-rf','INFO_SET',{field:'ref1',value:'李裁判'}));
   rich.events.forEach(function(e,i){e.seq=i+1});
   var clean=C(rich);clean.events=clean.events.map(function(e,i){var y=JSON.parse(syncClean(e));y.seq=i+1;y.matchId=rich.id;return y});
   return {rich:rich,clean:clean,setNo:s0.setNo}})(${JSON.stringify(sim)})`);
 await c.close();
 const pt=(m,id,team,dev)=>{const x=C(m);x.events.push({id,matchId:x.id,seq:x.events.length+1,at:new Date(Date.parse(x.events.at(-1).at)+1000).toISOString(),device:dev||'other',type:'POINT',data:{set:F.setNo,team}});return x};
 const rich=F.rich,clean=F.clean;

 // C1 0 項：相同的檔案 → 只有「關閉（不變更）」，存檔一個字都不動，也沒有呼叫寫入
 ({c,p,T}=await open(b,{matches:[C(rich)],cups:[]}));
 await p.evaluate(K=>{window.__w=0;const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K)window.__w++;return o.call(this,k,v)}},K);
 let r0=await raw(p);await imp(p,one(C(rich)),'c1');
 ok('C1 0 項只有「關閉（不變更）」，沒有確認匯入鍵',(await txt(p)).includes('關閉（不變更）')&&!(await p.locator('.impx [data-act=impgo]').count()),await txt(p));
 ok('C1 相同的比賽列在「不會變動」',(await txt(p)).includes('相同 1 場'));
 await shot(p,'c1-zero');await click(p,'[data-act=impcancel]');
 ok('C1 關閉後存檔逐字不變、沒有寫入',(await raw(p))===r0&&(await p.evaluate(()=>window.__w))===0,await p.evaluate(()=>window.__w));
 await c.close();
 // C1b 只有較舊的 → 0 項，較舊和相同分開計數
 ({c,p,T}=await open(b,{matches:[pt(rich,'p1','t1')],cups:[]}));await imp(p,one(C(rich)),'c1b');
 ok('C1b 較舊分開計數、0 項',(await txt(p)).includes('備份較舊 1 場')&&(await txt(p)).includes('關閉（不變更）'),await txt(p));await c.close();

 // C2 空間滿：寫不進去 → 讀回還是原本的 → 說「沒有存進去」，只能關閉、重新選檔
 ({c,p,T}=await open(b,{matches:[],cups:[]}));r0=await raw(p);await imp(p,one(C(rich)),'c2');
 await p.evaluate(K=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K){const e=new Error('full');e.name='QuotaExceededError';throw e}return o.call(this,k,v)}},K);
 await click(p,'[data-act=impgo]');await shot(p,'c2-quota');
 let t2=await txt(p),st=await T('({n:db.matches.length,mo:memoryOnly,sf:saveFull,un:impUnsure})');
 ok('C2 空間滿：說沒有存進去、沒有重試鍵',t2.includes('沒有存進去')&&!(await p.locator('.impx [data-act=impgo]').count()),t2);
 ok('C2 存檔逐字不變、記憶體回到原本、不誤設停止存檔',(await raw(p))===r0&&st.n===0&&!st.mo&&!st.un,st);await c.close();

 // C3 寫入成功但讀回不同 → 無法確認，停止寫入，也不把舊資料蓋回去
 ({c,p,T}=await open(b,{matches:[],cups:[]}));await imp(p,one(C(rich)),'c3');
 await p.evaluate(K=>{const g=Storage.prototype.getItem;let w=false;const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K)w=true;return s.call(this,k,v)};Storage.prototype.getItem=function(k){if(k===K&&w)return '{"matches":[]}';return g.call(this,k)}},K);
 await click(p,'[data-act=impgo]');await shot(p,'c3-unsure');
 const real3=await p.evaluate(K=>Object.getOwnPropertyDescriptor(Storage.prototype,'getItem')&&localStorage[K],K);
 ok('C3 讀回不同：全頁停止畫面寫「無法確認」',(await p.locator('.stale').innerText()).includes('無法確認'));
 ok('C3 停止寫入（impUnsure），存檔留著剛寫的內容、沒有被盲目改回',await T('impUnsure')&&JSON.parse(real3).matches.length===1,real3&&real3.length);
 await T("save();''");ok('C3 之後 save() 不再寫入',JSON.parse(await p.evaluate(K=>localStorage[K],K)).matches.length===1);
 ok('C3 匯入停用並說明',(await T('impGuard()')).includes('無法確認'));await c.close();
 // C4 寫入後讀取丟例外 → 無法確認
 ({c,p,T}=await open(b,{matches:[],cups:[]}));await imp(p,one(C(rich)),'c4');
 await p.evaluate(K=>{const g=Storage.prototype.getItem;let w=false;const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K)w=true;return s.call(this,k,v)};Storage.prototype.getItem=function(k){if(k===K&&w)throw new Error('read');return g.call(this,k)}},K);
 await click(p,'[data-act=impgo]');ok('C4 讀回例外：無法確認、停止寫入',(await p.locator('.stale').innerText()).includes('無法確認')&&await T('impUnsure'));await c.close();

 // C5 預覽後別的分頁寫入 → 不寫入，別的分頁的內容留著
 ({c,p,T}=await open(b,{matches:[],cups:[]}));await imp(p,one(C(rich)),'c5');
 const other=JSON.stringify({matches:[C(clean)],cups:[],trash:[]});await p.evaluate(([K,v])=>localStorage.setItem(K,v),[K,other]);
 await click(p,'[data-act=impgo]');ok('C5 別的分頁改過：說明沒有匯入，存檔是別的分頁的內容',(await txt(p)).includes('另一個分頁')&&(await raw(p))===other,await txt(p));await c.close();

 // C6 備份勾好後、按確認前這台取得主控（開始連線傳送這場）→ 確認作廢
 const phoneS=pt(rich,'ph1','t2','scorer-table'),fileS=pt(rich,'fi1','t1');
 ({c,p,T}=await open(b,{matches:[C(phoneS)],cups:[]}));r0=await raw(p);await imp(p,one(C(fileS)),'c6');
 await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');
 await Promise.all([p.waitForEvent('download'),click(p,'[data-act=impbk]')]);await p.waitForTimeout(150);await click(p,'input[data-act=impbkok]');
 await T("share={code:'TEST',made:true,mid:"+JSON.stringify(rich.id)+"};''");await click(p,'[data-act=impconf]');
 ok('C6 確認前取得主控：整份預覽作廢、要重新選檔',(await txt(p)).includes('剛剛有變動')&&!(await p.locator('.impx [data-act=impgo]').count()),await txt(p));
 ok('C6 存檔逐字不變',(await raw(p))===r0);await T("share=null;''");await c.close();
 // C7 已選好、按「確認匯入」前取得主控 → 不寫入
 ({c,p,T}=await open(b,{matches:[C(phoneS)],cups:[]}));r0=await raw(p);await imp(p,one(C(fileS)),'c7');
 await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');await backupAndConfirm(p);
 await T("share={code:'TEST',made:true,mid:"+JSON.stringify(rich.id)+"};''");await click(p,'[data-act=impgo]');
 ok('C7 確認匯入前取得主控：不寫入',(await txt(p)).includes('剛剛有變動')&&(await raw(p))===r0,await txt(p));await T("share=null;''");await c.close();
 // C8 同筆數、同最後一筆的內容改變（舊 impSig 看不出來）→ 作廢
 ({c,p,T}=await open(b,{matches:[C(phoneS)],cups:[]}));await imp(p,one(C(fileS)),'c8');
 await T("(function(){var e=db.matches[0].events.filter(function(x){return x.id==='f-n1'})[0];e.data.name='王小華';save()})();''");
 await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');await backupAndConfirm(p);
 ok('C8 同筆數內容改變也會發現',(await txt(p)).includes('剛剛有變動'),await txt(p));
 ok('C8 這台改過的姓名留著',(await T("db.matches[0].events.filter(function(x){return x.id==='f-n1'})[0].data.name"))==='王小華');await c.close();

 // C9 兩次存備份：第一次較晚回來的結果不算（iPhone 分享）
 ({c,p,T}=await open(b,{matches:[C(phoneS)],cups:[]},{userAgent:devices['iPhone 13'].userAgent}));
 await p.evaluate(()=>{let n=0;navigator.canShare=()=>true;navigator.share=()=>{n++;return n===1?new Promise(r=>setTimeout(()=>r(),700)):Promise.reject(Object.assign(new Error('x'),{name:'AbortError'}))}});
 await imp(p,one(C(fileS)),'c9');await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');
 await click(p,'[data-act=impbk]');await click(p,'[data-act=impbk]');await p.waitForTimeout(900);
 ok('C9 第二次取消為準：第一次晚到的「成功」不讓方框可勾',(await txt(p)).includes('未完成備份')&&await p.locator('.impx input[data-act=impbkok]').isDisabled()&&await p.locator('.impx [data-act=impconf]').isDisabled());await c.close();

 // C10 兩邊都有值但不同：列出「手機：X／備份：Y」，不自動挑；保留手機 → 0 項
 const nm=C(rich);nm.events.find(e=>e.id==='f-n1').data.name='王大明';
 ({c,p,T}=await open(b,{matches:[C(rich)],cups:[]}));r0=await raw(p);await imp(p,one(nm),'c10');await click(p,'[data-act=impview]');await shot(p,'c10-different');
 ok('C10 非空差異列出兩邊的值',(await txt(p)).includes('兩邊都有值但不同')&&(await txt(p)).includes('手機：王小明／備份：王大明'),await txt(p));
 await click(p,'[data-act=impkeepopt]');ok('C10 保留手機後回清單，0 項',(await txt(p)).includes('關閉（不變更）'),await txt(p));
 await click(p,'[data-act=impcancel]');ok('C10 存檔不變',(await raw(p))===r0);await c.close();

 // C11 套用時資料檢查失敗（補齊後進度不一致）→ 沒寫入
 ({c,p,T}=await open(b,{matches:[C(clean)],cups:[]}));r0=await raw(p);await imp(p,one(C(rich)),'c11');
 await T("ui.importPlan.choice[ui.importPlan.ask[0].id]='fill';impFill=function(){throw new Error('x')};render();''");await click(p,'[data-act=impgo]');
 ok('C11 檢查沒通過：說明沒有匯入、存檔不變',(await txt(p)).includes('檢查沒通過')&&(await raw(p))===r0,await txt(p));await c.close();

 // C12 最近刪除：計數、預設不復原、復原只用刪除前版本
 const tr=Object.assign(C(rich),{deletedAt:new Date().toISOString()});const tf=pt(pt(rich,'t1x','t1'),'t2x','t2');
 ({c,p,T}=await open(b,{matches:[],cups:[],trash:[tr]}));await imp(p,one(tf),'c12');
 ok('C12 最近刪除預設留著、0 項',(await txt(p)).includes('預設留在最近刪除')&&(await txt(p)).includes('關閉（不變更）'),await txt(p));
 await click(p,'[data-act=imptrv]');await shot(p,'c12-trash');let t12=await txt(p);
 ok('C12 顯示刪除前／備份／共同筆數與不會加入的筆數',t12.includes('刪除前 '+rich.events.length+' 筆｜備份 '+tf.events.length+' 筆｜共同 '+rich.events.length+' 筆')&&t12.includes('2 筆不會加入'),t12);
 await click(p,'[data-act=imptrset][data-v="1"]');await click(p,'[data-act=impgo]');
 let r12=await T("({n:db.matches.length,ev:db.matches[0]&&db.matches[0].events.length,tr:db.trash.length})");
 ok('C12 確認復原：只復原刪除前的版本',r12.n===1&&r12.ev===rich.events.length&&r12.tr===0,r12);await c.close();

 // C13 分歧後超過 30 筆：先顯示 30 筆，可以展開全部
 let big=C(rich);for(let i=0;i<35;i++)big=pt(big,'bg'+i,i%2?'t1':'t2');
 ({c,p,T}=await open(b,{matches:[pt(rich,'lo1','t1','scorer-table')],cups:[]}));await imp(p,one(big),'c13');await click(p,'[data-act=impview]');
 const n30=await p.locator('.impx .b8cols section:nth-child(2) .b8diff li').count();
 ok('C13 先顯示 30 筆，有「顯示其餘 5 筆」',n30===30&&(await txt(p)).includes('顯示其餘 5 筆'),n30);
 await click(p,'[data-act=impmore][data-v$="|file"]');ok('C13 展開後 35 筆都在',(await p.locator('.impx .b8cols section:nth-child(2) .b8diff li').count())===35);await shot(p,'c13-more');await c.close();

 // C14 鍵盤：Esc 退一層不提交、Tab 不跑出對話框、背後不能操作、點背景不關
 ({c,p,T}=await open(b,{matches:[C(phoneS)],cups:[]}));r0=await raw(p);await imp(p,one(C(fileS)),'c14');
 await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');
 await p.keyboard.press('Escape');await p.waitForTimeout(150);ok('C14 Esc：確認頁退回比較頁',(await txt(p)).includes('比賽紀錄有分歧'),await txt(p));
 let inside=true;for(let i=0;i<25;i++){await p.keyboard.press('Tab');inside=inside&&await p.evaluate(()=>!!document.activeElement.closest('.impx'))}
 ok('C14 Tab 一直在對話框裡',inside);
 ok('C14 背後的畫面設成不能操作（inert）',await p.evaluate(()=>[...document.getElementById('app').children].filter(e=>!e.matches('.impx,.impx-scrim')).every(e=>e.inert)));
 await p.mouse.click(5,5);await p.waitForTimeout(150);ok('C14 點背景不關閉、不提交',(await txt(p)).includes('比賽紀錄有分歧'));
 await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.keyboard.press('Escape');await p.waitForTimeout(150);
 ok('C14 Esc 一路退到關閉，存檔不變',!(await p.locator('.impx').count())&&(await raw(p))===r0);
 ok('C14 關閉後焦點回到匯入',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='import-file'));await c.close();

 // E2 手機是連線接手版、檔案是原版（相同）→ 可以補齊手機資料
 ({c,p,T}=await open(b,{matches:[C(clean)],cups:[]}));await imp(p,one(C(rich)),'e2');await click(p,'[data-act=impview]');await shot(p,'e2-compare');
 ok('E2 標題「可以補齊手機資料」、有標題列返回',(await txt(p)).includes('可以補齊手機資料')&&await p.locator('.impx .impx-back').count()===1);
 await click(p,'[data-act=impch][data-v=fill]');await shot(p,'e2-step');ok('E2 確認頁有刻意清除提示',(await txt(p)).includes('刻意清除'));
 await backupAndConfirm(p);await click(p,'[data-act=impgo]');
 ok('E2 補齊後姓名回來、筆數不變',(await T("db.matches[0].events.filter(function(x){return x.id==='f-n1'})[0].data.name"))==='王小明'&&(await T('db.matches[0].events.length'))===clean.events.length);await c.close();
 // E3 手機原版、檔案是接手版多一分 → 三個選項，建議改用備份＋補齊
 ({c,p,T}=await open(b,{matches:[C(rich)],cups:[]}));await imp(p,one(pt(clean,'x1','t1')),'e3');await click(p,'[data-act=impview]');await shot(p,'e3-compare');
 const bar3=await p.locator('.impx .b8bar button').allInnerTexts();
 ok('E3 底欄照 v0.8d 三個選項，返回在標題列',bar3.join('|')==='保留手機上的|改用備份檔＋補齊資料（建議）|只改用備份檔'&&await p.locator('.impx .impx-back').count()===1,bar3);
 await click(p,'[data-act=impch][data-v=replacefill]');await shot(p,'e3-step');await backupAndConfirm(p);await click(p,'[data-act=impgo]');
 ok('E3 進度用備份（多 1 分）、姓名保留',(await T("db.matches[0].events.length"))===clean.events.length+1&&(await T("db.matches[0].events.filter(function(x){return x.id==='f-n1'})[0].data.name"))==='王小明');await c.close();
 // E3b 保留手機 → 沒有可補的 → 直接回清單
 ({c,p,T}=await open(b,{matches:[C(rich)],cups:[]}));await imp(p,one(pt(clean,'x1','t1')),'e3b');await click(p,'[data-act=impview]');await click(p,'[data-act=impkeepopt]');
 ok('E3b 保留手機上的：回清單、預設保留',(await txt(p)).includes('預設保留手機'),await txt(p));await c.close();
 // E4 手機是接手版、檔案是原版多一分 → 改用備份檔（含名單資料），確認頁列出備份已有的名單資料
 ({c,p,T}=await open(b,{matches:[C(clean)],cups:[]}));await imp(p,one(pt(rich,'x2','t1')),'e4');await click(p,'[data-act=impview]');await shot(p,'e4-compare');
 ok('E4 主鍵「改用備份檔（含名單資料）」',(await p.locator('.impx .b8bar .main').innerText())==='改用備份檔（含名單資料）');
 await click(p,'[data-act=impbackopt]');await shot(p,'e4-step');const t4=await txt(p);
 ok('E4 確認頁列出備份已有、手機空白的欄位＋刻意清除提示',t4.includes('備份版本已有的名單資料')&&t4.includes('王小明')&&t4.includes('刻意清除'),t4);
 await backupAndConfirm(p);await click(p,'[data-act=impgo]');ok('E4 改用備份：多 1 分、有姓名',(await T('db.matches[0].events.length'))===rich.events.length+1);await c.close();
 // E6 手機上真的清掉姓名、檔案有 → 相同＋可補；保留就不補
 const cl=C(rich);cl.events.find(e=>e.id==='f-n1').data.name='';
 ({c,p,T}=await open(b,{matches:[cl],cups:[]}));r0=await raw(p);await imp(p,one(C(rich)),'e6');await click(p,'[data-act=impview]');await shot(p,'e6-compare');
 await click(p,'[data-act=impch][data-v=keep]');await click(p,'[data-act=impcancel]');ok('E6 保留手機：清掉的姓名不會被補回、存檔不變',(await raw(p))===r0);await c.close();
 // S1 真分歧＋兩方向都可補：改用備份 → 下一頁選「只改用／改用＋補齊」；保留手機 → 下一頁選「不補齊／補齊」
 ({c,p,T}=await open(b,{matches:[pt(clean,'ph2','t2','scorer-table')],cups:[]}));await imp(p,one(pt(rich,'fi2','t1')),'s1');await click(p,'[data-act=impview]');await shot(p,'s1-compare');
 ok('S1 分歧底欄：返回清單／改用備份檔的版本／保留手機上的（建議）',(await p.locator('.impx .b8bar button').allInnerTexts()).join('|')==='返回清單|改用備份檔的版本|保留手機上的（建議）');
 await click(p,'[data-act=impkeepopt]');await shot(p,'s1-keepopt');ok('S1 保留手機：下一頁「不補齊，保留手機」是主鍵',(await p.locator('.impx .b8bar .main').innerText())==='不補齊，保留手機');
 await click(p,'[data-act=impoptback]');await click(p,'[data-act=impbackopt]');ok('S1 改用備份：手機沒有可補給備份的 → 直接到確認頁',(await txt(p)).includes('再次確認'),await txt(p));await c.close();
 ({c,p,T}=await open(b,{matches:[pt(rich,'ph3','t2','scorer-table')],cups:[]}));await imp(p,one(pt(clean,'fi3','t1')),'s2');await click(p,'[data-act=impview]');await click(p,'[data-act=impbackopt]');await shot(p,'s2-backopt');
 ok('S2 改用備份：下一頁「改用備份檔＋補齊資料」是主鍵、「只改用備份檔」紅字',(await p.locator('.impx .b8bar .main').innerText())==='改用備份檔＋補齊資料'&&(await p.locator('.impx .b8bar .b8danger').innerText())==='只改用備份檔');await c.close();

 // N 名冊同人數同姓名、只有備註不同：兩邊都列出備註；特殊字元有跳脫；兩方向都可補時的說明
 ({c,p,T}=await open(b,{matches:[],cups:[]}));
 const bk=await T("impList([{label:'範例藍隊・名冊',base:[{no:1,name:'王小明',note:'A'},{no:2,name:'<b>x</b>'}],other:[{no:1,name:'王小明',note:'B'},{no:2,name:'<b>x</b>'}],mode:'different'}],true)");
 ok('N 名冊只有備註不同：兩邊的備註都看得到、特殊字元有跳脫',bk.includes('備註：A')&&bk.includes('備註：B')&&bk.includes('&lt;b&gt;')&&!bk.includes('<b>x'),bk.slice(0,300));
 const pv=await T("impPrivacy({localLoss:true,fileLoss:true},{phone:[1,2],file:[3]})");
 ok('N 兩方向都有可補：說明寫「兩個版本合計有 3 個空白欄位可選擇補齊」',pv.includes('兩個版本合計有 3 個空白欄位可選擇補齊'),pv);await c.close();
 console.log('import-counter',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exitCode=1});
