// 11/29 匯入後馬上補空名冊（不用重開）、別台補過帶 bookSig 的比賽也要補：node tools/t1129-import.js [網址]
// 資料 /tmp/imp-sig.json（積分測試盃、名冊清空、每場比賽都帶別台的 bookSig）
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html';const K=process.env.KEY||'nanshe-scoresheet-beta';const F='/tmp/imp-sig.json';
const books=p=>p.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K)||'{}');return ((d.cups||[])[0]||{teams:[]}).teams.filter(t=>!t.del&&(t.team.players||[]).length).length},K);
// 1 匯入
let c=await b.newContext({viewport:{width:390,height:844}});let p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
await p.goto(U);await p.evaluate(()=>localStorage.clear());await p.reload();await W(800);
const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
await p.click('[data-act=history]');await W(500);await p.setInputFiles('#import-file',F);await W(400);
ok('匯入計畫出現',await p.locator('.sheet [data-act=impgo]').count()>0);await p.locator('.sheet [data-act=impgo]').first().click();await W(500);
const n1=await books(p);ok('匯入完（沒重開）空名冊就補好',n1>=10,n1);
await p.click('.barback');await W(400);await p.click('[data-act=new]');await W(400);await p.locator('[data-act=scgo]').nth(1).click();await W(700);
const t=(await p.locator('#rld-t1').innerText()).trim();ok('新比賽載入鈕馬上亮',/^載入.+名單（\d+ 人）$/.test(t),t);await c.close();
// 2 打開程式：比賽帶別台 bookSig、這台名冊空的
c=await b.newContext({viewport:{width:390,height:844}});p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
const d=JSON.parse(fs.readFileSync(F));await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,d]);await p.reload();await p.waitForTimeout(900);
const n2=await books(p);ok('打開程式：帶別台 bookSig 的也會補',n2>=10,n2);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1129-import',pass,'ok',fail,'fail');await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
