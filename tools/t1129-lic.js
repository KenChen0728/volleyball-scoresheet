// 11/29 試用授權碼：node tools/t1129-lic.js（需要 /tmp/lic-fix.json；Firebase 用假的）
// 用測試鑰匙 tools/t1129-testkey.json：把測試版和生碼頁複製到 /tmp/lictest，公開鑰匙換成測試的
const {chromium}=require('playwright');const fs=require('fs');const {webcrypto:C}=require('crypto');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
const TK=JSON.parse(fs.readFileSync(__dirname+'/t1129-testkey.json')),TPUB=JSON.stringify({kty:'EC',crv:'P-256',x:TK.x,y:TK.y});
const SRCD=__dirname+'/..';fs.mkdirSync('/tmp/lictest/beta',{recursive:true});fs.mkdirSync('/tmp/lictest/lic',{recursive:true});
// 12/12 起測試版依網址分正式／測試兩把公開鑰匙；file:// 用測試環境那把（第 2 把），授權資料庫用 __VB_LICDB 指到假的 Firebase
const JWK=/\{"kty":"EC","crv":"P-256","x":"[\w-]+","y":"[\w-]+"\}/g;
for(const f of ['beta/index.html','lic/index.html']){let t=fs.readFileSync(SRCD+'/'+f,'utf8');const n=(t.match(JWK)||[]).length,want=f==='lic/index.html'?1:2;if(n!==want)throw new Error('公開鑰匙數量不對 '+f+' '+n);
  let k=0;t=t.replace(JWK,m=>++k===want?TPUB:m);
  if(f==='beta/index.html')t=t.replace('var VB_TESTHOOK=false;','var VB_TESTHOOK=true;'); // 測試副本才打開測試替身
  if(f==='beta/index.html')t=t.replace('<script>','<script>window.__VB_ENVNAME="test";window.__VB_LICDB="https://volleyball-scoresheet-71eb3-default-rtdb.asia-southeast1.firebasedatabase.app";</script><script>');
  fs.writeFileSync('/tmp/lictest/'+f,t)}
const ROOT='file:///tmp/lictest/',APPU=ROOT+'beta/index.html',GENU=ROOT+'lic/index.html',K='nanshe-scoresheet-beta',LK=K+'-lic';
const DBH='https://volleyball-scoresheet-71eb3-default-rtdb.asia-southeast1.firebasedatabase.app';
const fake={lic:{}};let reqs=[];
async function route(ctx){await ctx.route(DBH+'/**',async r=>{const u=new URL(r.request().url()),p=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean),m=r.request().method();reqs.push(m+' '+u.pathname);
  let o=fake;for(let i=0;i<p.length-1;i++){o[p[i]]=o[p[i]]||{};o=o[p[i]]}const last=p[p.length-1];
  if(m==='GET')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o[last]===undefined?null:o[last])});
  let v=JSON.parse(r.request().postData()||'null');const res=x=>x&&x['.sv']?Date.now():(x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([a,b])=>[a,res(b)])):x);v=res(v);
  if(p[1]==='cfg'&&o.cfg&&!(v.t>o.cfg.t))return r.fulfill({status:401,body:'{"error":"Permission denied"}'});
  o[last]=v;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v)})})}
const b64u=u=>Buffer.from(u).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function signCode(p){const k=await C.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:TK.x,y:TK.y,d:TK.d},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);const body=Buffer.from(JSON.stringify(p));return 'VB1.'+b64u(body)+'.'+b64u(new Uint8Array(await C.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,body)))}
const day=n=>new Date(Date.now()+8*3600e3+n*864e5).toISOString().slice(0,10);
(async()=>{const b=await chromium.launch();const dark=+(process.env.DARK||0);const fix=JSON.parse(fs.readFileSync('/tmp/lic-fix.json'));
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:dark?'dark':'light',permissions:['clipboard-read','clipboard-write']});await route(ctx);
const errs=[];const W=(p,ms)=>p.waitForTimeout(ms);
// ---- 生碼頁
const g=await ctx.newPage();g.on('pageerror',e=>errs.push('gen:'+e.message));g.on('dialog',d=>d.accept());
await g.goto(GENU);await W(g,300);await g.screenshot({path:`/tmp/w/lic-gen0-${dark}.png`});
ok('生碼頁：沒鑰匙只顯示匯入',await g.locator('#swsec').isHidden());
await g.fill('#kt','{"kty":"EC","crv":"P-256","x":"AAAA","y":"BBBB","d":"CCCC"}');await g.click('[data-a=keyin]');await W(g,300);
ok('生碼頁：別組鑰匙會被擋',/不是同一組/.test(await g.locator('#msg').innerText()));
await g.fill('#kt',JSON.stringify({what:'備份檔格式',key:{x:TK.x,y:TK.y,d:TK.d},issued:[]}));await g.click('[data-a=keyin]');await W(g,600);
ok('生碼頁：鑰匙匯入',/已匯入/.test(await g.locator('#keysec').innerText()));
const tg=async t=>{await g.click(`[data-a=tab][data-t=${t}]`);await W(g,200)};
ok('鑰匙匯入後有分頁、先到產生',await g.locator('#tabs').isVisible()&&await g.locator('#gensec').isVisible());await tg('set');
ok('生碼頁：開關預設關',/關/.test(await g.locator('#swsec b').innerText()));
await g.click('[data-a=sw]');await W(g,600);ok('生碼頁：打開開關',/開/.test(await g.locator('#swsec b').innerText())&&!!fake.lic.cfg);
ok('上方顯示總開關：開',/總開關：開/.test(await g.locator('#swchip').innerText()));await tg('gen');await g.fill('#gn','範例盃');await g.fill('#ge',day(7));await g.click('[data-a=gen]');await W(g,500);
ok('產生後跳出授權碼視窗',await g.locator('#modal').isVisible());const line=await g.locator('#modal #lineText').innerText();const code=(line.match(/VB1\.[\w.-]+/)||[''])[0];const link=(line.match(/https:\S+lic=\S+/)||[''])[0];
ok('生碼頁：產生碼和連結',code.length>100&&/beta\/\?lic=/.test(link),line.slice(0,120));
ok('LINE 訊息先寫貼碼、連結第二',line.indexOf('「關於」')>0&&line.indexOf('「關於」')<line.indexOf('https://'),line);await g.screenshot({path:`/tmp/w/lic-gen1-${dark}.png`});await g.click('[data-a=mclose]');await W(g,200);ok('關閉視窗',await g.locator('#modal').isHidden());
await tg('list');await g.click('[data-a=again]');await W(g,200);ok('「授權碼」按鈕開視窗',await g.locator('#modal').isVisible()&&/範例盃/.test(await g.locator('#mbox').innerText()));await g.keyboard.press('Escape');await W(g,200);await g.screenshot({path:`/tmp/w/lic-gen3-${dark}.png`});
// ---- App
const p=await ctx.newPage();p.on('pageerror',e=>errs.push('app:'+e.message));
const open=async id=>{await p.evaluate(([K,id])=>{const d=JSON.parse(localStorage.getItem(K));d.currentId=id;localStorage.setItem(K,JSON.stringify(d));sessionStorage.setItem(K+'-tab',id);Storage.prototype.setItem=function(){}},[K,id]);await p.reload();await W(p,900);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  const r=p.locator('[data-act=open][data-id='+id+']');if(await r.count()){await r.first().click();await W(p,500)}
  const lu=p.locator('[data-act=page][data-v=lineup]');if(await lu.count()&&!(await p.locator('[data-act=start]').count())){await lu.first().click();await W(p,300)}};
const store=()=>p.evaluate(([K,LK])=>({d:JSON.parse(localStorage.getItem(K)),l:JSON.parse(localStorage.getItem(LK)||'{}')}),[K,LK]);
await p.goto(APPU);await p.evaluate(([K,f])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(f))},[K,fix]);await p.reload();await W(p,1200);
let S=await store();ok('App：讀到總開關（簽章對）',S.l.cfg&&S.l.cfg.on===true,S.l);
ok('主畫面寫「正式記錄需要授權碼」',/正式記錄需要授權碼/.test(await p.locator('.lichome').innerText().catch(()=>'')));await p.screenshot({path:`/tmp/w/lic-home0-${dark}.png`});
// 1 試用模式：主畫面、名單不能改、開始要碼（沒有「練習」）
ok('試用模式主畫面：輸入授權碼、試玩範例、觀看、賽事與紀錄（唯讀）',await p.locator('.hero [data-act=licopen].herocta').count()===1&&!(await p.locator('.hero [data-act=new]').count())&&await p.locator('.hero [data-act=sample]').count()===1&&await p.locator('.hero [data-act=watchopen]').count()===1&&/只能看/.test(await p.locator('.hero [data-act=history]').innerText()));
await p.screenshot({path:`/tmp/w/lic-trial-${dark}.png`});
await open('licm0');ok('看到開始鈕',await p.locator('[data-act=start]').count()>0);
await p.locator('[data-act=page][data-v=roster]').first().click();await W(p,400);
ok('試用模式：沒開始的比賽隊名不能改、沒有載入鈕',await p.locator('#n-t1').isDisabled()&&!(await p.locator('#rld-t1 button').count()));
await p.click('[data-act=rm]').catch(()=>{});
await p.locator('[data-act=page][data-v=lineup]').first().click();await W(p,400);await p.click('[data-act=start]');await W(p,400);
ok('沒碼：跳授權碼畫面，沒有「當作練習記錄」',/正式記錄需要授權碼/.test(await p.locator('.sheet').innerText().catch(()=>''))&&!(await p.locator('[data-act=licprac]').count()));await p.screenshot({path:`/tmp/w/lic-sheet-${dark}.png`});
await p.click('.sheet [data-act=close]');await W(p,200);
// 2 輸入碼
await open('licm1');await p.click('[data-act=start]');await W(p,400);await p.fill('#lic-in','  '+code.slice(0,60)+'\n'+code.slice(60)+' ');await p.click('[data-act=licgo]');await W(p,800);
ok('貼上有換行的碼也可以 → 開始確認',await p.locator('[data-act=cs-yes]').count()>0,await p.locator('#licmsg').innerText().catch(()=>''));
S=await store();let m1=S.d.matches.find(m=>m.id==='licm1');ok('正式：m.lic 有碼編號和名稱',m1.lic&&m1.lic.n==='範例盃'&&/^[a-z0-9]{8}$/.test(m1.lic.i),m1.lic);
ok('授權另外存（KEY-lic）',S.l.code&&S.l.code.startsWith('VB1.')&&!JSON.stringify(S.d).includes('VB1.'));
await W(p,300);const uid=m1.lic.i;ok('有網路：回報裝置使用',fake.lic.u&&fake.lic.u[uid]&&Object.keys(fake.lic.u[uid]).length===1,fake.lic.u);
const dv1=fake.lic.u[uid]&&Object.values(fake.lic.u[uid])[0];ok('回報有裝置標籤、伺服器時間',dv1&&typeof dv1.t==='number'&&/^電腦・Chrome・網頁・測試版$/.test(dv1.k),dv1);
await p.click('[data-act=cs-no]').catch(()=>{});
// 3 有碼：直接開始確認
await open('licm2');await p.click('[data-act=start]');await W(p,400);ok('有效碼：不跳授權碼，直接開始確認',await p.locator('[data-act=cs-yes]').count()>0&&!(await p.locator('#lic-in').count()));
const t3=p.locator('#cs-time');if(await t3.count()&&!(await t3.inputValue()))await t3.fill('09:00');await p.click('[data-act=cs-yes]');await W(p,400);
S=await store();ok('有效碼：開始時記下 m.lic',!!(S.d.matches.find(m=>m.id==='licm2').lic||{}).i);
// 主畫面、關於
const home=async()=>{await p.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K));d.currentId=null;localStorage.setItem(K,JSON.stringify(d));sessionStorage.setItem(K+'-tab','');Storage.prototype.setItem=function(){}},K);await p.reload();await W(p,900)};
await home();ok('主畫面：授權：範例盃・可以用到',/授權：範例盃・可以用到/.test(await p.locator('.lichome').innerText()));await p.screenshot({path:`/tmp/w/lic-home1-${dark}.png`});
await p.click('[data-act=about]');await W(p,400);const ab=await p.locator('.sheet.about').innerText();
ok('關於：使用範圍、授權碼、使用回報、分享',/使用範圍/.test(ab)&&/範例盃/.test(ab)&&/使用回報/.test(ab)&&/分享這個程式/.test(ab)&&await p.locator('.appqr svg').count()===1,ab.slice(0,200));
await p.click('[data-act=appcopy]');await W(p,300);const clip=await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>'');ok('複製網址加 openExternalBrowser',/openExternalBrowser=1/.test(clip),clip);
await p.locator('.sheet.about').evaluate(e=>e.scrollTop=e.scrollHeight*0.35);await p.screenshot({path:`/tmp/w/lic-about-${dark}.png`});
await p.click('.sheet.about [data-act=aboutclose]');await W(p,200);
// 4 停用
await g.bringToFront();await g.click('[data-a=refresh]');await W(g,500);ok('生碼頁：看到 1 台',/1 台/.test(await g.locator('#listsec').innerText()));
await g.click('[data-a=devs]');await W(g,300);ok('生碼頁：裝置明細有標籤',/電腦・Chrome・網頁・測試版/.test(await g.locator('.dvrow').innerText()));
await g.click('[data-a=dvoff]');await W(g,600);ok('生碼頁：刪除這台（停用＋從清單消失）',!(await g.locator('.dvrow').count())&&/0 台/.test(await g.locator('#listsec').innerText())&&fake.lic.cfg&&true,await g.locator('#listsec').innerText());await g.screenshot({path:`/tmp/w/lic-gen2-${dark}.png`,fullPage:true});
await p.bringToFront();await open('licm3');await p.click('[data-act=start]');await W(p,400);ok('刪除這台後：App 寫這台已停用',/這台已停用/.test(await p.locator('.sheet').innerText().catch(()=>'')));await p.click('.sheet [data-act=close]');await W(p,200);
await g.bringToFront();await g.click('[data-a=del]');await W(g,600);ok('生碼頁：刪除後清單消失',!/範例盃/.test(await g.locator('#listsec').innerText()));
const tid=await g.evaluate(()=>{st.issued.push({i:'old00001',n:'x',e:'2020-01-01'});const r=tidy({rev:['old00001','keep0001'],rx:{},dv:['old00001/aaaaaaaaaaaa','keep0001/bbbbbbbbbbbb','live0001/cccccccccccc']});st.issued.pop();return r});
ok('停用名單：過期的自動清掉、刪掉的碼不留單台停用',JSON.stringify(tid.rev)==='["keep0001"]'&&JSON.stringify(tid.dv)==='["live0001/cccccccccccc"]',tid);
await p.bringToFront();await open('licm3');await p.click('[data-act=start]');await W(p,400);ok('刪除後：跳授權碼、寫已停用',/（範例盃）已停用/.test(await p.locator('.sheet').innerText().catch(()=>'')));await p.click('.sheet [data-act=close]');await W(p,200);
// 試用模式（碼被刪掉）：打到一半的可以繼續、賽事與紀錄唯讀、範例固定
await open('licm2');const ev0=(await store()).d.matches.find(m=>m.id==='licm2').events.length;
const pt=p.locator('[data-act=serve],[data-act=point]').first();if(await pt.count()){await pt.click();await W(p,300)}
ok('試用模式：打到一半的比賽可以繼續記',(await store()).d.matches.find(m=>m.id==='licm2').events.length>ev0);
await home();ok('碼被刪：主畫面回試用模式',await p.locator('.hero [data-act=licopen].herocta').count()===1&&/試用模式/.test(await p.locator('.lichome').innerText()));
await p.click('.hero [data-act=history]');await W(p,500);ok('賽事與紀錄：顯示唯讀提示',await p.locator('.licro').count()===1);await p.screenshot({path:`/tmp/w/lic-hist-${dark}.png`});
const co=p.locator('[data-act=cupopen]').first();if(await co.count()){await co.click();await W(p,500);ok('資料夾：顯示唯讀提示',await p.locator('.licro').count()===1);
  const mo=p.locator('[data-act=cupmore]').first();if(await mo.count()){await mo.click();await W(p,300);ok('資料夾：改名、刪除被擋',/試用模式/.test(await p.locator('.toast,[role=status]').allInnerTexts().then(a=>a.join(' ')))&&!(await p.locator('[data-act=cuprename]').count()))}}
await home();await p.click('.hero [data-act=sample]');await W(p,600);const rp=p.locator('[data-act=page][data-v=roster]');if(await rp.count()){await rp.first().click();await W(p,300)}
ok('試玩範例比賽：隊名固定',await p.locator('#n-t1').isDisabled()&&/範例/.test(await p.locator('#n-t1').inputValue()));
// 5 被亂改的設定不採用
fake.lic.cfg={d:'eyJvbiI6ZmFsc2V9',s:'AAAA',t:Date.now()+1};await p.reload();await W(p,900);S=await store();ok('雲端設定簽章不對：不採用',S.l.cfg.on===true&&S.l.cfg.rev.length===1);
// 6 過期碼、調回日期
const exp=await signCode({i:'expd0001',n:'過期盃',e:day(-1)});await p.bringToFront();
await p.evaluate(([LK,c])=>{const l=JSON.parse(localStorage.getItem(LK));l.code=c;localStorage.setItem(LK,JSON.stringify(l))},[LK,exp]);await open('licm3');await p.click('[data-act=start]');await W(p,400);
ok('過期碼：跳授權碼、寫已過期',/已過期/.test(await p.locator('.sheet').innerText().catch(()=>'')));await p.click('.sheet [data-act=close]');
const tom=await signCode({i:'tmrw0001',n:'明天盃',e:day(1)});
await p.evaluate(([LK,c])=>{const l=JSON.parse(localStorage.getItem(LK));l.code=c;l.seen=Date.now()+3*864e5;localStorage.setItem(LK,JSON.stringify(l))},[LK,tom]);
await ctx.setOffline(true);await open('licm3');await p.click('[data-act=start]');await W(p,400);ok('手機日期調回（記得看過更晚）：算過期',/已過期/.test(await p.locator('.sheet').innerText().catch(()=>'')));await p.click('.sheet [data-act=close]');
await ctx.setOffline(false);await p.reload();await W(p,1200);S=await store();ok('連網拿到伺服器時間：卡在未來的修正回來',S.l.seen<Date.now()+864e5,S.l.seen-Date.now());
// 7 連結帶碼
await home();await p.goto(APPU+'?lic='+encodeURIComponent(code)+'&openExternalBrowser=1');await W(p,1200);S=await store();
ok('連結帶碼：存起來、網址清掉',S.l.code===code&&!/lic=/.test(p.url()),p.url());
ok('連結開的網頁：提醒主畫面 App 要另外貼',await p.locator('.liclink').count()===1);ok('卡片寫連結那組碼（不被舊碼蓋掉）',/範例盃/.test(await p.locator('.liclink').innerText()));await p.click('[data-act=liccopy]');await W(p,300);
ok('複製授權碼',(await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>''))===code);await p.screenshot({path:`/tmp/w/lic-link-${dark}.png`});
// 8 關掉總開關 → 不用碼
await g.bringToFront();await tg('set');await g.click('[data-a=sw]');await W(g,600);await p.bringToFront();
await p.evaluate(LK=>{const l=JSON.parse(localStorage.getItem(LK));delete l.code;localStorage.setItem(LK,JSON.stringify(l))},LK);await open('licm3');await p.click('[data-act=start]');await W(p,400);
ok('總開關關掉：不用碼，直接開始確認',await p.locator('[data-act=cs-yes]').count()>0&&!(await p.locator('#lic-in').count()));
const t8=p.locator('#cs-time');if(await t8.count()&&!(await t8.inputValue()))await t8.fill('09:00');await p.click('[data-act=cs-yes]');await W(p,400);S=await store();ok('總開關關：比賽不多 m.lic',!S.d.matches.find(m=>m.id==='licm3').lic);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1129-lic',pass,'ok',fail,'fail');await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,400)));
