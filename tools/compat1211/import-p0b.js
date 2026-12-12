// 12/12 ChatGPT 審查 #7651935627 的 P0-A2／P0-B2／P0-C 反例（全部虛構；Firebase 用可以「卡住再放行」的假後端）
// 用法：node import-p0b.js <hook.html> <backup.json> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
// 假 Firebase：__hold[方法]=true 時把請求卡住，__go(i, ok, 值) 再放行；記下寫入次數、監聽
const FAKE=`window.__fbw=0;window.__pend=[];window.__hold={};window.__ons=[];window.__fetch=0;
 window.__VB_LICDB='https://lic.fake.test';
 var of=window.fetch;window.fetch=function(u,o){window.__fetch++;return Promise.resolve({ok:false,json:function(){return Promise.resolve(null)}})};
 function req(k,p,v){if(k!=='get')window.__fbw++;if(window.__hold[k])return new Promise(function(res,rej){window.__pend.push({k:k,p:p,res:res,rej:rej})});return Promise.resolve(k==='get'?(window.__val&&window.__val[p]!==undefined?window.__val[p]:null):undefined)}
 window.__go=function(i,good,v){var q=window.__pend[i];if(good)q.res(v);else q.rej(new Error('x'))};
 window.__VB_FB={uid:'me',set:function(p,v){return req('set',p,v)},update:function(p,v){return req('update',p,v)},remove:function(p){return req('remove',p)},get:function(p){return req('get',p)},
  on:function(p,cb,bad){window.__ons.push({p:p,cb:cb});return function(){}},onConn:function(cb){setTimeout(function(){cb(true)},5)},onDrop:function(p){window.__fbw++;return Promise.resolve()},offDrop:function(){return Promise.resolve()},onOffset:function(cb){cb(0)},ts:function(){return 1}};`;
async function open(b,local,url){const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await c.addInitScript(FAKE);const p=await c.newPage();
  await p.goto(url||'file://'+HOOK);if(local){await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload()}await p.waitForTimeout(500);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(150);
  await p.evaluate(K=>{window.__sw=0;const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){window.__sw++;return s.call(this,k,v)}},K);
  return {c,p,T:s=>p.evaluate(s=>__T(s),s)}}
async function imp(p,obj,name){const f=path.join(OUT,name+'.json');fs.writeFileSync(f,JSON.stringify(obj));await p.setInputFiles('#import-file',f);await p.waitForTimeout(300)}
const one=m=>({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]});
const raw=p=>p.evaluate(K=>localStorage.getItem(K),K);
const txt=async p=>(await p.locator('.impx').count())?(await p.locator('.impx').innerText()):'';
let B;(async()=>{const b=B=await chromium.launch();
 const base=C(sim);base.events=base.events.slice(0,88);const id=base.id;
 const other=C(base);other.id='other-m';other.events.forEach(e=>e.matchId='other-m');
 const plus=C(base);plus.events.push({id:'p1',matchId:id,seq:plus.events.length+1,at:new Date(Date.parse(plus.events.at(-1).at)+1000).toISOString(),device:'other',type:'POINT',data:{set:1,team:'t1'}});
 const lock=async(T)=>{await T("impUnsure=true;render();''")};
 const snapOf=async(T)=>await T("JSON.stringify({n:db.matches.length,ids:db.matches.map(function(m){return m.id+':'+m.events.length}),cur:db.currentId||null,view:view,share:share?{code:share.code,made:!!share.made,mid:share.mid||null,lost:!!share.lost,take:!!share.take}:null,busy:!!sy.busy})");

 // ---------- P0-A2 ----------
 // 1 授權同步：停止後不讀不寫（對照：沒停止時會呼叫）
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});
  await T("licInfo={i:'abcdefgh',n:'測試',e:0};lic.dev='abcdefghijkm';''");const f0=await p.evaluate(()=>window.__fetch);
  await T("licSync();''");const f1=await p.evaluate(()=>window.__fetch);
  await lock(T);await T("licSync();licApply('X',{i:'abcdefgh',n:'測試',e:0});''");await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForTimeout(100);
  const f2=await p.evaluate(()=>window.__fetch),sw=await p.evaluate(()=>window.__sw);
  ok('A2-1 授權同步：沒停止時會讀寫（對照）；停止後 licSync／online／licApply 讀寫都是 0、存檔 0',f1-f0>=1&&f2===f1&&sw===0,{f0,f1,f2,sw});await c.close()}
 // 2 接手：請求送出後才停止，回來時不能改比賽、主控、畫面
 {let {c,p,T}=await open(b,{matches:[],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("wt={code:'ABCDEF',state:'ok',list:"+JSON.stringify(base.events)+"};__hold.update=true;view='watch';takeGo();''");
  const s0=await snapOf(T);await lock(T);await p.evaluate(()=>window.__go(window.__pend.length-1,true));await p.waitForTimeout(150);
  const s1=await snapOf(T);ok('A2-2 接手的請求在停止後才成功：比賽、主控、目前場次、畫面都不變，存檔 0',s0===s1&&await p.evaluate(()=>window.__sw)===0,{s0,s1});await c.close()}
 // 3 收回記錄：同上
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'ABCDEF',made:true,lost:true,mid:'"+id+"'};var xx={};__hold.update=true;syncReclaimDo(xx,db.matches[0],"+JSON.stringify(plus.events)+",false,1);''");
  const s0=await snapOf(T);await lock(T);await p.evaluate(()=>window.__go(window.__pend.length-1,true));await p.waitForTimeout(150);
  ok('A2-3 收回記錄的請求在停止後才成功：事件數、lost 都不變',s0===await snapOf(T),{s0,s1:await snapOf(T)});await c.close()}
 // 4 開始分享：停止後成功或失敗都不改 share、不重試
 for(const good of [true,false]){let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("__hold.get=true;syncStart(null);''");await p.waitForTimeout(100);
  const s0=await snapOf(T),n0=await p.evaluate(()=>window.__pend.length);await lock(T);await p.evaluate(g=>window.__go(window.__pend.length-1,g),good);await p.waitForTimeout(200);
  ok('A2-4 開始分享'+(good?'成功':'失敗')+'在停止後才回來：share 不變、不重試',s0===await snapOf(T)&&(await p.evaluate(()=>window.__pend.length))===n0,{s0,s1:await snapOf(T)});await c.close()}
 // 5 監聽：停止後雲端的變化不再觸發（例如被接手）
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'ABCDEF',made:true,mid:'"+id+"'};sy.conn=true;syncOwner();''");const s0=await snapOf(T);await lock(T);
  await p.evaluate(()=>window.__ons.forEach(o=>{try{o.cb('someone-else')}catch(e){}}));await p.waitForTimeout(100);
  ok('A2-5 監聽在停止後不觸發（不會變成被接手）',s0===await snapOf(T),{s0,s1:await snapOf(T)});await c.close()}
 // 6 停止畫面：只有停止畫面，連觀看畫面也一樣；Esc、返回、Tab 都不會離開
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await lock(T);await T("view='watch';wt={code:'ABCDEF',state:'load'};render();''");
  ok('A2-6 停止後只畫停止畫面（觀看畫面也不畫）',await p.evaluate(()=>document.getElementById('app').children.length===1&&!!document.querySelector('#app>.unsure')));
  await p.keyboard.press('Escape');let inside=true;for(let i=0;i<6;i++){await p.keyboard.press('Tab');inside=inside&&await p.evaluate(()=>!!document.activeElement.closest('.unsure'))}
  await p.goBack().catch(()=>{});await p.waitForTimeout(200);
  ok('A2-6 Esc、Tab、返回都留在停止畫面',inside&&await p.locator('#app>.unsure').count()===1);await p.screenshot({path:path.join(OUT,'a2-stop.png')});await c.close()}
 // 7 下載的是匯入前那份（之後記憶體被改也不影響）
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await imp(p,one(C(other)),'a7');
  await p.evaluate(K=>{const g=Storage.prototype.getItem;let w=false;const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===K)w=true;return s.call(this,k,v)};Storage.prototype.getItem=function(k){if(k===K&&w)throw new Error('read');return g.call(this,k)}},K);
  await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(200);await T("db.matches=[];''");
  const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#app>.unsure [data-act=unsuredl]').click()]);const got=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
  ok('A2-7 下載內容＝匯入前那份（逐字相同的比賽資料）',got.app==='volleyball-scoresheet'&&JSON.stringify(got.matches)===JSON.stringify([base]),got.matches&&got.matches.map(m=>m.id));await c.close()}

 // ---------- P0-B2 ----------
 {let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);
  await T("share={code:'ABCDEF',made:true,mid:'other-m',day:syncDay()};sy.conn=true;sy.pushed=5;__hold.get=true;syncPush(db.matches.filter(function(m){return m.id==='"+id+"'})[0]);''");
  const st=await T("({busy:sy.busy,pend:sy.pendMid,newL:impLocked('"+id+"'),oldL:impLocked('other-m')})");
  ok('B2-1 切換分享場次中：新舊兩場都鎖',st.busy&&st.pend===id&&st.newL&&st.oldL,st);
  await imp(p,one(C(plus)),'b21');ok('B2-1 切換中選匯入：直接說明要等完成，不開預覽',!(await p.locator('.impx').count())&&(await p.locator('#import-msg').innerText()).includes('連線正在傳送'),await p.locator('#import-msg').innerText());
  await p.evaluate(()=>window.__go(window.__pend.length-1,false));await p.waitForTimeout(100);
  ok('B2-2 切換失敗後解除 pendMid',await T("!sy.busy&&!sy.pendMid"));await c.close()}
 {let {c,p,T}=await open(b,{matches:[C(base),C(other)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(50);const r0=await raw(p);
  await imp(p,one(C(plus)),'b23');
  await T("share={code:'ABCDEF',made:true,mid:'other-m',day:syncDay()};sy.conn=true;sy.pushed=5;__hold.get=true;syncPush(db.matches.filter(function(m){return m.id==='"+id+"'})[0]);''");
  await p.locator('.impx [data-act=impgo]').click();await p.waitForTimeout(200);
  ok('B2-3 預覽後才開始切換：確認匯入時拒絕、存檔不變',/連線正在傳送|剛剛有變動/.test(await txt(p))&&(await raw(p))===r0,await txt(p));await c.close()}

 // ---------- P0-C：兩個真的分頁，另一頁刪掉存檔 ----------
 const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(fs.readFileSync(HOOK))}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
 const URL0='http://127.0.0.1:'+srv.address().port+'/beta/';
 for(const how of ['removeItem','clear']){
  const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await c.addInitScript(FAKE);
  const pa=await c.newPage();await pa.goto(URL0);await pa.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[C(base)],cups:[]}]);await pa.reload();await pa.waitForTimeout(500);
  const ab=pa.locator('.sheet.about [data-act=aboutclose]');if(await ab.count())await ab.first().click();await pa.click('[data-act=history]');await pa.waitForTimeout(150);
  await imp(pa,one(C(other)),'c-'+how);
  const pb=await c.newPage();await pb.goto(URL0);await pb.waitForTimeout(300);await pb.evaluate(([K,how])=>how==='clear'?localStorage.clear():localStorage.removeItem(K),[K,how]);await pa.waitForTimeout(300);
  const stale=await pa.evaluate(()=>__T('staleTab'));
  await pa.locator('.impx [data-act=impgo]').click({timeout:3000}).catch(()=>{});await pa.waitForTimeout(200);
  await pa.evaluate(()=>__T("save();''"));
  ok('C-'+how+' 另一頁刪掉存檔：這頁停用、匯入不寫入、之後存檔也不把舊資料寫回去',stale&&(await pa.evaluate(K=>localStorage.getItem(K),K))===null,{stale,raw:await pa.evaluate(K=>localStorage.getItem(K),K)});
  await c.close()}
 {const c=await b.newContext();await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());await c.addInitScript(FAKE);const pa=await c.newPage();await pa.goto(URL0);await pa.evaluate(()=>localStorage.clear());await pa.reload();await pa.waitForTimeout(400);
  await pa.evaluate(()=>__T("var m=createMatch(defaultInfo());save();''"));
  ok('C-first 本來沒有存檔：第一次存檔照常',!!(await pa.evaluate(K=>localStorage.getItem(K),K))&&!(await pa.evaluate(()=>__T('staleTab'))));await c.close()}
 srv.close();
 console.log('import-p0b',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exitCode=1;if(B)B.close();process.exit(1)});
