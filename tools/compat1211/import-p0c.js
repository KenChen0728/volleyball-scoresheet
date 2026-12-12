// 12/12 ChatGPT 審查 #7652696826 的 A2-3／A2-4／B2-3／B2-4 時序反例，加上測試替身在正式檔案裡關閉（全部虛構）
// 用法：node import-p0c.js <hook.html> <原始 beta/index.html（沒加測試入口）> <backup.json> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,RAW,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const FAKE=`window.__fbw=0;window.__pend=[];window.__hold={};window.__ons=[];window.__upd=[];
 window.__VB_LICDB='https://lic.fake.test';
 window.__fq=[];window.fetch=function(u,o){return new Promise(function(res){window.__fq.push({u:u,m:(o&&o.method)||'GET',res:res})})};
 function req(k,p,v){if(k!=='get'){window.__fbw++;window.__upd.push(k+' '+p)}if(window.__hold[k])return new Promise(function(res,rej){window.__pend.push({k:k,p:p,res:res,rej:rej})});return Promise.resolve(k==='get'?null:undefined)}
 window.__go=function(i,good,v){var q=window.__pend[i];if(good)q.res(v);else q.rej(new Error('x'))};
 window.__VB_FB={uid:'me',set:function(p,v){return req('set',p,v)},update:function(p,v){return req('update',p,v)},remove:function(p){return req('remove',p)},get:function(p){return req('get',p)},
  on:function(p,cb){window.__ons.push({p:p,cb:cb});return function(){}},onConn:function(cb){window.__conn=(window.__conn||0)+1;setTimeout(function(){cb(true)},5)},onDrop:function(){window.__fbw++;return Promise.resolve()},offDrop:function(){return Promise.resolve()},onOffset:function(cb){cb(0)},ts:function(){return 1}};`;
async function open(b,local,opt){opt=opt||{};const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());if(!opt.nofake)await c.addInitScript(FAKE);if(opt.init)await c.addInitScript(opt.init);const p=await c.newPage();
  await p.goto('file://'+(opt.file||HOOK));if(local){await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload()}await p.waitForTimeout(500);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  if(!opt.stay){await p.click('[data-act=history]');await p.waitForTimeout(150)}
  await p.evaluate(()=>{window.__sw=0;const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){window.__sw++;return s.call(this,k,v)}});
  return {c,p,T:s=>p.evaluate(s=>__T(s),s)}}
const one=m=>({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]});
(async()=>{const b=await chromium.launch();
 const base=C(sim);base.events=base.events.slice(0,88);const id=base.id;
 const other=C(base);other.id='other-m';other.events.forEach(e=>e.matchId='other-m');
 const lock=T=>T("impUnsure=true;render();''");

 // ---------- A2-3：授權同步的回應在停止後才回來 ----------
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});
  await T("lic.cfg={on:false,rev:[],dv:[],at:1};lic.seen=0;licInfo={i:'abcdefgh',n:'測試',e:0};lic.dev='abcdefghijkm';licCheck=function(){return Promise.resolve({at:2,on:true,rev:[],dv:[]})};''");
  await p.evaluate(()=>window.__fq=[]);await T("licSync();''");const nq=await p.evaluate(()=>window.__fq.length);
  await lock(T);await p.evaluate(()=>{window.__fq.forEach(q=>q.res({ok:true,json:()=>Promise.resolve(q.m==='PUT'?{t:123}:{d:'x',s:'y'})}))});await p.waitForTimeout(200);
  const st=await T("({at:lic.cfg.at,on:lic.cfg.on,seen:lic.seen})");
  ok('A2-3 授權同步送出兩個請求後才停止：回來的總開關、伺服器時間都不採用，存檔 0',nq===2&&st.at===1&&st.on===false&&st.seen===0&&await p.evaluate(()=>window.__sw)===0,{nq,st,sw:await p.evaluate(()=>window.__sw)});
  await T("licApply('VB1.x.y',{i:'zzzzzzzz',n:'另一個',e:0});''");ok('A2-3 停止後 licApply 不改授權碼',(await T("licInfo.i"))==='abcdefgh');await c.close()}
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});
  await T("lic.code='VB1.a.b';licInfo=null;licVerify=function(){return new Promise(function(r){window.__lv=r})};licInit();''");await lock(T);
  await p.evaluate(()=>window.__lv({i:'abcdefgh',n:'測試',e:0}));await p.waitForTimeout(150);
  ok('A2-3 授權碼驗簽在停止後才完成：不採用',(await T("licInfo"))===null&&await p.evaluate(()=>window.__sw)===0);await c.close()}

 // ---------- A2-4：Firebase 還在載入或登入時停止 ----------
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("fbLoad();impUnsure=true;''");await p.waitForTimeout(150);
  ok('A2-4 假後端：fbLoad 後立刻停止，不設定 fb、不註冊連線監聽',(await T("fb===null"))&&!(await p.evaluate(()=>window.__conn)));await c.close()}
 {// 真的 SDK 路徑：載入外部模組（用假的模組），登入卡住時停止
  const STUB={'firebase-app.js':'export function initializeApp(c){window.__init=(window.__init||0)+1;return {}}',
   'firebase-auth.js':'export function getAuth(){return {}};export function signInAnonymously(){return new Promise(function(r){window.__sa=r})}',
   'firebase-database.js':'export function getDatabase(){return {}};export function ref(d,p){return {p}};export function onValue(r,cb){window.__ov=(window.__ov||0)+1;return function(){}};export function set(){return Promise.resolve()};export function update(){return Promise.resolve()};export function remove(){return Promise.resolve()};export function get(){return Promise.resolve({val:()=>null})};export function onDisconnect(){return {update:()=>Promise.resolve(),cancel:()=>Promise.resolve()}};export function serverTimestamp(){return 0}'};
  const c=await b.newContext();await c.route('**/*',r=>{const u=r.request().url(),m=u.match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z]+\.js)$/);if(m&&STUB[m[1]])return r.fulfill({status:200,contentType:'text/javascript',body:STUB[m[1]]});if(u.startsWith('file:'))return r.continue();return r.abort()});
  await c.addInitScript("window.__VB_ENVNAME='test';");const p=await c.newPage();await p.goto('file://'+HOOK);await p.waitForTimeout(400);const T=s=>p.evaluate(s=>__T(s),s);
  await T("fbLoad();''");for(let i=0;i<30&&!(await p.evaluate(()=>!!window.__sa));i++)await p.waitForTimeout(100);
  const inited=await p.evaluate(()=>window.__init||0);await T("impUnsure=true;''");await p.evaluate(()=>window.__sa({user:{uid:'u1'}}));await p.waitForTimeout(200);
  ok('A2-4 真 SDK 路徑：登入途中停止，登入回來後不設定 fb、不開任何監聽',inited===1&&(await T("fb===null"))&&!(await p.evaluate(()=>window.__ov)),{inited,ov:await p.evaluate(()=>window.__ov)});await c.close()}
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("imeOn=true;impUnsure=true;render();''");
  ok('A2-4 打字中（中文輸入法）也立刻畫停止畫面',await p.locator('#app>.unsure').count()===1);await c.close()}

 // ---------- B2-3：首頁「收回記錄」進行中，關掉視窗也還鎖著 ----------
 {let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]},{stay:true});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'ABCDEF',made:true,lost:true,mid:'"+id+"',day:syncDay()};sy.conn=true;ui.shareAsk={};__hold.get=true;syncReclaim(ui.shareAsk);''");
  const g1=await T("impGuard()");await T("ui.shareAsk=null;ui.sheet=null;view='history';render();''");await p.waitForTimeout(100);
  const g2=await T("impGuard()");const f=path.join(OUT,'b23.json');fs.writeFileSync(f,JSON.stringify(one(C(other))));await p.setInputFiles('#import-file',f);await p.waitForTimeout(250);
  ok('B2-3 首頁收回中：守門擋住；關掉視窗回到歷史頁也還擋著，匯入只顯示說明',/連線正在/.test(g1)&&/連線正在/.test(g2)&&!(await p.locator('.impx').count()),{g1,g2});
  await p.evaluate(()=>window.__go(window.__pend.length-1,false));await p.waitForTimeout(100);
  ok('B2-3 收回結束（失敗）後才解除',(await T("impGuard()"))===''&&(await T("Object.keys(sy.ops).length"))===0);await c.close()}
 {let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("wt={code:'ABCDEF',state:'ok',list:"+JSON.stringify(other.events)+"};__hold.update=true;takeGo();wt=null;''");
  ok('B2-3 接手中（觀看畫面已離開）：那一場鎖住、不能匯入',(await T("impLocked('other-m')"))&&/連線正在/.test(await T("impGuard()")));await c.close()}

 // ---------- B2-4：切換場次中停止分享、換代碼、ABA ----------
 for(const [name,change] of [['停止分享後開新代碼',"syncStop();share={code:'OTHER',made:true,mid:'other-m',day:syncDay()};"],['同一個代碼換成新的分享（ABA）',"share={code:'OLDAAA',made:true,mid:'other-m',day:syncDay()};"],['被接手（lost）',"share.lost=true;"]]){
  let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'OLDAAA',made:true,mid:'other-m',day:syncDay()};sy.conn=true;sy.pushed=5;__hold.get=true;syncPush(db.matches.filter(function(m){return m.id==='"+id+"'})[0]);''");
  await T(change+"''");const u0=await p.evaluate(()=>window.__upd.slice());const s0=await T("JSON.stringify(share)");
  await p.evaluate(()=>window.__go(0,true,null));await p.waitForTimeout(150);
  const u1=await p.evaluate(()=>window.__upd.slice()),s1=await T("JSON.stringify(share)");
  ok('B2-4 切換中'+name+'：舊的結果不寫雲端、不改現在的分享、解除鎖',JSON.stringify(u0)===JSON.stringify(u1)&&s0===s1&&(await T("!sy.busy&&!sy.pendMid&&Object.keys(sy.ops).length===0")),{u0,u1,s0,s1});await c.close()}
 {// 對照：沒有變動時，切換照常完成
  let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'OLDAAA',made:true,mid:'other-m',day:syncDay()};sy.conn=true;sy.pushed=5;__hold.get=true;syncPush(db.matches.filter(function(m){return m.id==='"+id+"'})[0]);''");
  await p.evaluate(()=>window.__go(0,true,null));await p.waitForTimeout(150);
  ok('B2-4 對照：沒有變動時切換照常完成（share.mid 換成新場）',(await T("share.mid"))===id&&(await p.evaluate(()=>window.__upd.some(x=>x==='update m/OLDAAA'))));await c.close()}

 // ---------- 測試替身：一般檔案（沒經過 mkhook）完全不理會 ----------
 {const c=await b.newContext();await c.route(/^https?:\/\//,r=>r.abort());await c.addInitScript(FAKE+"window.__VB_ENVNAME='test';");const p=await c.newPage();await p.goto('file://'+RAW);await p.waitForTimeout(500);
  const ab=p.locator('.sheet.about [data-act=aboutclose]');if(await ab.count())await ab.first().click();
  await p.locator('[data-act=shareopen]').first().click();await p.waitForTimeout(200);const st=p.locator('.sheet [data-act=syncstart]');if(await st.count())await st.first().click();await p.waitForTimeout(400);
  const txt=await p.locator('body').innerText();
  ok('H 一般檔案：注入的假 Firebase、指定環境都不理會（假後端寫入 0、顯示沒有設定連線）',(await p.evaluate(()=>window.__fbw))===0&&/沒有設定連線/.test(txt),{fbw:await p.evaluate(()=>window.__fbw),t:txt.slice(0,200)});
  ok('H 一般檔案沒有 __T 測試入口',await p.evaluate(()=>typeof window.__T)==='undefined');await c.close()}

 console.log('import-p0c',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
