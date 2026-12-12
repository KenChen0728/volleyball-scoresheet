// 12/12 ChatGPT 審查 P0-A／P0-B 反例（全部虛構，Firebase 用假的、會記下寫入次數）
// P0-A：匯入後「無法確認有沒有存進去」→ 整頁停止：不能記分、不能操作、不寫存檔、不寫雲端；可以重新載入、下載這一頁的資料
// P0-B：正在建立中（還沒 made）的分享、失敗還沒收掉的分享，那一場也要跳過；預覽後分享狀態變了就作廢
// 另外：預覽後別的分頁把存檔整個刪掉（KEY 變 null）→ 不寫入
// 用法：node import-p0.js <hook.html> <backup.json> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const FAKE=`window.__fbw=0;window.__VB_FB={uid:'fake-uid',
  set:function(){window.__fbw++;return Promise.resolve()},update:function(){window.__fbw++;return Promise.resolve()},remove:function(){window.__fbw++;return Promise.resolve()},
  get:function(){return Promise.resolve(null)},on:function(p,cb){setTimeout(function(){cb(null)},5);return function(){}},onConn:function(cb){setTimeout(function(){cb(true)},5)},
  onDrop:function(){window.__fbw++;return Promise.resolve()},offDrop:function(){return Promise.resolve()},onOffset:function(cb){cb(0)},ts:function(){return Date.now()}};`;
async function open(b,local){const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});await c.route(/^https?:\/\//,r=>r.abort());await c.addInitScript(FAKE);const p=await c.newPage();
  await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload();await p.waitForTimeout(500);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(200);return {c,p,T:s=>p.evaluate(s=>__T(s),s)}}
async function imp(p,obj,name){const f=path.join(OUT,name+'.json');fs.writeFileSync(f,JSON.stringify(obj));await p.setInputFiles('#import-file',f);await p.waitForTimeout(300)}
const one=m=>({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]});
const raw=p=>p.evaluate(K=>localStorage.getItem(K),K);
const txt=async p=>(await p.locator('.impx').count())?(await p.locator('.impx').innerText()):'';
(async()=>{const b=await chromium.launch();
 const base=C(sim);base.events=base.events.slice(0,88);const id=base.id;
 const plus=C(base);plus.events.push({id:'p1',matchId:id,seq:plus.events.length+1,at:new Date(Date.parse(plus.events.at(-1).at)+1000).toISOString(),device:'other',type:'POINT',data:{set:1,team:'t1'}});
 // ---------- P0-A ----------
 for(const mode of ['diff','throw']){
  let {c,p,T}=await open(b,{matches:[],cups:[]});
  await T("fbLoad();''");await p.waitForTimeout(100);
  await imp(p,one(C(base)),'a-'+mode);
  await p.evaluate(([K,mode])=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;let w=false;window.__sw=0;
    Storage.prototype.setItem=function(k,v){if(k===K){w=true;window.__sw++}return s.call(this,k,v)};
    Storage.prototype.getItem=function(k){if(k===K&&w){if(mode==='throw')throw new Error('read');return '{"matches":[]}'}return g.call(this,k)}},[K,mode]);
  await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(250);
  const sw0=await p.evaluate(()=>window.__sw),fw0=await p.evaluate(()=>window.__fbw);
  ok('A-'+mode+' 全頁停止畫面：只有下載和重新載入',await p.locator('.stale [data-act=reload]').count()===1&&await p.locator('.stale [data-act=unsuredl]').count()===1);
  if(mode==='diff')await p.screenshot({path:path.join(OUT,'a-unsure-lock.png')});
  // 想辦法繼續操作：記分、回主畫面、開新比賽、分享
  const n0=await T('db.matches.length'),ev0=await T('db.matches[0]?db.matches[0].events.length:0');
  await T("dispatch('POINT',{set:1,team:'t1'},db.matches[0]);''");
  await p.evaluate(()=>{for(const q of ['[data-act=home]','[data-act=bksel]','[data-act=impcancel]','[data-act=syncstart]','[data-act=shareopen]'])document.querySelectorAll(q).forEach(e=>e.click())});
  await T("share={code:'TESTAA',made:true,mid:db.matches[0]&&db.matches[0].id};syncKick(db.matches[0]);''");
  const wr=await T("(function(){try{fb&&fb.set('m/TESTAA/x',1).catch(function(){})}catch(e){}return 1})()");await p.waitForTimeout(200);
  const r=await T("({view:view,n:db.matches.length,ev:db.matches[0]?db.matches[0].events.length:0})");
  ok('A-'+mode+' 記分不進去、畫面沒有被切走',r.ev===ev0&&r.n===n0&&r.view==='history',r);
  ok('A-'+mode+' 停止後存檔寫入 0 次、雲端寫入 0 次',(await p.evaluate(()=>window.__sw))===sw0&&(await p.evaluate(()=>window.__fbw))===fw0,{sw:await p.evaluate(()=>window.__sw)-sw0,fw:await p.evaluate(()=>window.__fbw)-fw0});
  const dl=await Promise.race([p.waitForEvent('download',{timeout:4000}).then(d=>d.suggestedFilename()).catch(()=>''),p.locator('.stale [data-act=unsuredl]').click().then(()=>new Promise(r=>setTimeout(()=>r(''),4500)))]);
  const last=await T('ui.lastFile&&ui.lastFile.name');ok('A-'+mode+' 可以下載這一頁的資料（有送出下載、檔名對）',!!dl&&/匯入前_存檔狀態不明/.test(last),{dl,last});
  await T("share=null;''");await c.close();
 }
 // 重新載入後解除（從存檔重讀）
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("impUnsure=true;render();''");
  ok('A 重新載入後解除、照存檔重讀',await p.locator('.stale').count()===1&&(await(async()=>{await p.reload();await p.waitForTimeout(400);return !(await T('impUnsure'))&&(await T('db.matches.length'))===1})()));await c.close()}

 // ---------- P0-B ----------
 const cases=[
  ['B1 建立中的分享（made:false、有 mid）：那一場跳過',"share={code:'PENDAA',made:false,mid:'"+id+"'};''",null,r=>r.skip===1&&r.newer===0],
  ['B2 建立失敗還沒收掉（err）：一樣跳過',"share={code:'PENDAB',made:false,mid:'"+id+"',err:'建立連線失敗，請稍後再試'};''",null,r=>r.skip===1&&r.newer===0],
  ['B3 沒有 mid、但正在記這一場：跳過',"share={code:'PENDAC',made:false};db.currentId='"+id+"';''",null,r=>r.skip===1&&r.newer===0],
 ];
 for(const [name,before] of cases){let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T(before);await imp(p,one(C(plus)),'b');
  const r=await T("ui.importPlan?{skip:ui.importPlan.skip.length,newer:ui.importPlan.newer.length}:null");ok(name,r&&cases.find(x=>x[0]===name)[3](r),r);await T("share=null;''");await c.close()}
 const after=[
  ['B4 預覽後才開始建立分享：確認匯入時作廢、不寫入',"share={code:'PENDAD',made:false,mid:'"+id+"'};''"],
  ['B5 預覽後分享完成（made:true）：作廢',"share={code:'PENDAE',made:true,mid:'"+id+"'};''"],
  ['B6 預覽時建立中、之後被取消：作廢（保守）',"share=null;''","share={code:'PENDAF',made:false,mid:'other-match'};''"],
  ['B7 同一場、換了分享代碼：作廢',"share.code='PENDAH';''","share={code:'PENDAG',made:true,mid:'other-match'};''"],
 ];
 for(const [name,mid,pre] of after){let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});if(pre)await T(pre);const r0=await raw(p);await imp(p,one(C(plus)),'b');
  await T(mid);await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(250);
  ok(name,(await txt(p)).includes('剛剛有變動')&&(await raw(p))===r0,await txt(p));await T("share=null;''");await c.close()}

 // ---------- 存檔被別的分頁刪掉 ----------
 {let {c,p,T}=await open(b,{matches:[],cups:[]});await imp(p,one(C(base)),'k');await p.evaluate(K=>localStorage.removeItem(K),K);
  await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(250);
  ok('K 預覽後存檔被刪掉（KEY 變 null）：不寫入、說明別的分頁改過',(await txt(p)).includes('另一個分頁')&&(await raw(p))===null,await txt(p));await c.close()}

 console.log('import-p0',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exitCode=1});
