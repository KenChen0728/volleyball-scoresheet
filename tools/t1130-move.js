// 11/30 第一天的結果搬到另一台平板：A 台資料夾「存成檔案」（全部勾）→ B 台「賽事與紀錄」→「匯入」
// node tools/t1130-move.js；資料：/tmp/nanshe-sim-demo.json（A：預賽全打完）、/tmp/nanshe-demo.json（B：只有匯入檔）
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html',K=process.env.KEY||'nanshe-scoresheet-beta';const errs=[];
const dev=async(f,vw,vh)=>{const c=await b.newContext({viewport:{width:vw,height:vh},acceptDownloads:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,JSON.parse(fs.readFileSync(f))]);await p.reload();await p.waitForTimeout(900);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();return p};
const W=(p,ms)=>p.waitForTimeout(ms);const cup=async p=>{const h=p.locator('[data-act=history]');if(await h.count())await h.first().click();await W(p,400);await p.locator('[data-act=cupopen]').first().click();await W(p,500)};
const rankF=async p=>{await p.locator('[data-act=cuptab]',{hasText:'積分'}).click();await W(p,300);const f=p.locator('button',{hasText:'女子組'}).first();if(await f.count())await f.click();await W(p,300)};
// A 台：第一天打完，抽籤
const A=await dev('/tmp/nanshe-sim-demo.json',390,844);await cup(A);await rankF(A);
await A.locator('[data-act=rkdraw]').first().click();await W(A,300);await A.locator('[data-act=rkdpick]',{hasText:'藍鵲隊'}).click();await A.locator('[data-act=rkdpick]',{hasText:'黃鸝隊'}).click();await A.click('[data-act=rkdsave]');await W(A,400);
await A.click('[data-act=cupsave]');await W(A,300);await A.screenshot({path:'/tmp/w/move-1-save.png'});
const sel=await A.locator('[data-act=cupsvtog]').evaluateAll(x=>x.map(e=>e.textContent.trim()+':'+e.getAttribute('aria-pressed')));
ok('A：存成檔案預設全部勾（隊伍、賽程、裁判、比賽紀錄）',sel.filter(s=>/true/.test(s)).length>=3&&sel.some(s=>/比賽紀錄.*true/.test(s)),sel);
const [dl]=await Promise.all([A.waitForEvent('download'),A.click('[data-act=cupsvgo]')]);const path='/tmp/move-day1.json';await dl.saveAs(path);
await W(A,300);const sm=await A.locator('body').innerText();const J=JSON.parse(fs.readFileSync(path));ok('檔案有 13 場比賽紀錄、資料夾；檔名「範例盃_資料夾_日期.json」',J.matches.length===13&&J.cups.length===1&&/範例盃_資料夾_\d{4}-\d\d-\d\d\.json/.test(sm),[J.matches.length,sm.slice(0,300)]);await A.screenshot({path:'/tmp/w/move-1b-saved.png'});
// B 台（平板）：只有匯入檔
const B=await dev('/tmp/nanshe-demo.json',1024,768);await B.click('[data-act=history]');await W(B,400);await B.setInputFiles('#import-file',path);await W(B,500);
await B.screenshot({path:'/tmp/w/move-2-plan.png'});const plan=await B.locator('.sheet').innerText();ok('B：匯入前先列出會改什麼',/13/.test(plan),plan.slice(0,300));
await B.locator('.sheet [data-act=impgo]').first().click();await W(B,700);await B.screenshot({path:'/tmp/w/move-3-done.png'});
const S=await B.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);ok('B：13 場進來、還是一個資料夾',S.matches.length===13&&S.cups.length===1,[S.matches.length,S.cups.length]);
await cup(B);await rankF(B);const rt=await B.locator('main').innerText();ok('B：女子 A 組名次和抽籤結果帶過來（不用再抽）',/藍鵲隊[\s\S]{0,40}晉級/.test(rt)&&!/2–3\s*抽籤/.test(rt),rt.slice(0,500));await B.screenshot({path:'/tmp/w/move-4-rank.png'});
await B.locator('[data-act=cuptab]',{hasText:'賽程'}).click();await W(B,300);const sc=await B.locator('main').innerText();ok('B：12/6 複賽已經帶出隊名',/黑鳶隊[\s\S]{0,30}灰鶴隊/.test(sc)&&/白鷺隊[\s\S]{0,30}藍鵲隊/.test(sc));
// 再匯入一次同一個檔：不會重複
await B.locator('[data-act=history],[data-act=home]').first().click();await W(B,300);const hh=B.locator('[data-act=history]');if(await hh.count())await hh.first().click();await W(B,400);await B.setInputFiles('#import-file',path);await W(B,500);const ig=B.locator('.sheet [data-act=impgo]');if(await ig.count()){await ig.first().click();await W(B,600)}
const S2=await B.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);ok('同一個檔再匯入一次：不會變兩份',S2.matches.length===13&&S2.cups.length===1,[S2.matches.length,S2.cups.length]);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1130-move',pass,'ok',fail,'fail');await b.close()})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
