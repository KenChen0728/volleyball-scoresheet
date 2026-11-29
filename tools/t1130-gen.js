// 11/30 生碼頁：兩台電腦同步發碼清單、備註、續發、被改過不採用、LINE 訊息有「紙本照常填」
// node tools/t1130-gen.js（DARK=1 可選）；用測試鑰匙 tools/t1129-testkey.json，Firebase 用假的
const {chromium}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
const TK=JSON.parse(fs.readFileSync(__dirname+'/t1129-testkey.json')),TPUB=JSON.stringify({kty:'EC',crv:'P-256',x:TK.x,y:TK.y});
fs.mkdirSync('/tmp/lictest/lic',{recursive:true});{let t=fs.readFileSync(__dirname+'/../lic/index.html','utf8');t=t.replace(/\{"kty":"EC","crv":"P-256","x":"[\w-]+","y":"[\w-]+"\}/,TPUB);fs.writeFileSync('/tmp/lictest/lic/index.html',t)}
const GENU='file:///tmp/lictest/lic/index.html',DBH='https://volleyball-scoresheet-71eb3-default-rtdb.asia-southeast1.firebasedatabase.app';
const fake={lic:{}};let puts=0;
async function route(ctx){await ctx.route(DBH+'/**',async r=>{const u=new URL(r.request().url()),p=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean),m=r.request().method();
  let o=fake;for(let i=0;i<p.length-1;i++){o[p[i]]=o[p[i]]||{};o=o[p[i]]}const last=p[p.length-1];
  if(m==='GET')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o[last]===undefined?null:o[last])});
  let v=JSON.parse(r.request().postData()||'null');const res=x=>x&&x['.sv']?Date.now():(x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([a,b])=>[a,res(b)])):x);v=res(v);
  if((p[1]==='cfg'||p[1]==='iss')&&o[p[1]]&&!(v.t>o[p[1]].t))return r.fulfill({status:401,body:'{"error":"Permission denied"}'});
  if(p[1]==='iss')puts++;o[last]=v;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(v)})})}
const day=n=>new Date(Date.now()+8*3600e3+n*864e5).toISOString().slice(0,10);
(async()=>{const b=await chromium.launch();const dark=+(process.env.DARK||0);const errs=[];
const mk=async()=>{const c=await b.newContext({viewport:{width:390,height:844},colorScheme:dark?'dark':'light',permissions:['clipboard-read','clipboard-write']});await route(c);const g=await c.newPage();g.on('pageerror',e=>errs.push(e.message));g.on('dialog',d=>d.accept());
  await g.goto(GENU);await g.waitForTimeout(300);await g.fill('#kt',JSON.stringify({key:{x:TK.x,y:TK.y,d:TK.d}}));await g.click('[data-a=keyin]');await g.waitForTimeout(900);return g};
const W=(g,ms)=>g.waitForTimeout(ms);const tg=async(g,t)=>{await g.click(`[data-a=tab][data-t=${t}]`);await W(g,200)};
const gen=async(g,n)=>{await tg(g,'gen');await g.fill('#gn',n);await g.fill('#ge',day(7));await g.click('[data-a=gen]');await W(g,700);const t=await g.locator('#lineText').innerText();await g.click('[data-a=mclose]');await W(g,200);return t};
// 電腦 A：發兩組
const A=await mk();const line=await gen(A,'白鷺隊記錄台');await gen(A,'範例盃');
ok('LINE 訊息最後寫「紙本記錄表照常填寫，電子版是輔助」',/※ 紙本記錄表照常填寫，電子版是輔助。$/.test(line.trim()),line.slice(-60));
ok('雲端有加密的清單（看不到名稱和碼）',!!(fake.lic.iss&&fake.lic.iss.c)&&!/白鷺|VB1/.test(JSON.stringify(fake.lic.iss)),fake.lic.iss);
await tg(A,'list');ok('A：清單寫已同步',/清單已同步/.test(await A.locator('#listsec').innerText()));
// 電腦 B：匯入同一把鑰匙，清單自動帶過來
const B=await mk();await tg(B,'list');let tb=await B.locator('#listsec').innerText();
ok('B：匯入鑰匙後看到 A 發的兩組',/白鷺隊記錄台/.test(tb)&&/範例盃/.test(tb),tb.slice(0,200));
// B 寫備註、B 再發一組
await B.locator('[data-a=again]').last().click();await W(B,300);await B.fill('#mnote','學妹的平板');await B.click('[data-a=notesave]');await W(B,700);await B.screenshot({path:`/tmp/w/gen-modal-${dark}.png`});await B.click('[data-a=mclose]');
await gen(B,'黑鳶隊');await tg(B,'list');await B.screenshot({path:`/tmp/w/gen-list-${dark}.png`,fullPage:true});
ok('B：清單顯示備註',/學妹的平板/.test(await B.locator('#listsec').innerText()));
// A 重新整理：合併
await tg(A,'list');await A.click('[data-a=refresh]');await W(A,900);let ta=await A.locator('#listsec').innerText();
ok('A：重新整理後有 B 寫的備註和 B 發的碼',/學妹的平板/.test(ta)&&/黑鳶隊/.test(ta),ta.slice(0,300));
// A 續發「白鷺隊記錄台」
const st=g=>g.evaluate(()=>JSON.parse(localStorage.getItem('vb-lic-issuer')));let S=await st(A);const old=S.issued.find(x=>x.n==='白鷺隊記錄台');
await A.locator(`[data-a=again][data-i="${old.i}"]`).click();await W(A,300);await A.click('[data-a=renew]');await W(A,200);await A.screenshot({path:`/tmp/w/gen-renew-${dark}.png`});
await A.fill('#re',day(30));await A.click('[data-a=renewgo]');await W(A,1200);
S=await st(A);const nw=S.issued.filter(x=>x.n==='白鷺隊記錄台');
ok('續發：只剩一組新的，到期日改了、記得續發自哪一組',nw.length===1&&nw[0].i!==old.i&&nw[0].e===day(30)&&nw[0].re===old.i,nw);
ok('續發：新碼的視窗跳出來',await A.locator('#modal').isVisible()&&(await A.locator('#lineText').innerText()).includes(nw[0].code));
const cfgD=JSON.parse(Buffer.from(fake.lic.cfg.d.replace(/-/g,'+').replace(/_/g,'/'),'base64').toString());
ok('續發：舊碼進停用名單',cfgD.rev.includes(old.i),cfgD);await A.click('[data-a=mclose]');
// A 刪除「範例盃」
S=await st(A);const ex=S.issued.find(x=>x.n==='範例盃');await A.locator(`[data-a=del][data-i="${ex.i}"]`).click();await W(A,1000);
// B 重新整理：舊的白鷺、範例盃都不見
await B.click('[data-a=refresh]');await W(B,900);tb=await B.locator('#listsec').innerText();S=await st(B);
ok('B：續發、刪除同步過來（舊碼、刪掉的不會跑回來）',S.issued.length===2&&!S.issued.some(x=>x.i===old.i||x.i===ex.i)&&/續發/.test(tb),S.issued.map(x=>x.n));
// 被改過：雲端換成亂碼 → 不採用、蓋回去
const before=puts;fake.lic.iss={c:'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',t:Date.now()};
await A.click('[data-a=refresh]');await W(A,900);ta=await A.locator('#listsec').innerText();S=await st(A);
ok('被改過：A 不採用、清單還在、顯示提醒',S.issued.length===2&&/可能被別人改過/.test(ta),ta.slice(-200));
ok('被改過：A 用自己的清單蓋回去',puts>before&&fake.lic.iss.c.length>100);
// 規則沒換（寫入被擋）：顯示要換規則，清單照樣在
await route(await A.context());await A.context().unroute(DBH+'/**');await A.context().route(DBH+'/**',r=>r.request().method()==='GET'?r.fulfill({status:200,contentType:'application/json',body:'null'}):r.fulfill({status:401,body:'{}'}));
await A.click('[data-a=refresh]');await W(A,900);ta=await A.locator('#listsec').innerText();
ok('規則還沒換：提示要換 Firebase 規則、紀錄還在',/規則要換成 11\/30 的新版/.test(ta)&&/白鷺隊記錄台/.test(ta),ta.slice(-200));await A.screenshot({path:`/tmp/w/gen-norule-${dark}.png`,fullPage:true});
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1130-gen',pass,'ok',fail,'fail');await b.close()})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
