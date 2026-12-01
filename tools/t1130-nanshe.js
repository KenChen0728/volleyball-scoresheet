// 11/30 南社盃：匯入檔匯得進去、隊伍名冊、賽程、女子 A 組對角同分要抽籤、抽完複賽帶隊名、從賽程開賽帶 deuce 上限
// node tools/t1130-nanshe.js（需要 /home/claude/out/南社盃賽程.json、/tmp/nanshe-sim.json；截圖用虛構名字的 /tmp/nanshe-*-demo.json）
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html',K=process.env.KEY||'nanshe-scoresheet-beta';const dark=+(process.env.DARK||0),tag=dark;
const c=await b.newContext({viewport:{width:390,height:844},colorScheme:dark?'dark':'light'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
const acts=()=>p.evaluate(()=>[...document.querySelectorAll('[data-act]')].map(e=>e.getAttribute('data-act')+':'+(e.innerText||'').slice(0,8).replace(/\n/g,' ')).join(' | '));
const st=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);
const fresh=async(data)=>{await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();if(d)localStorage.setItem(K,JSON.stringify(d))},[K,data]);await p.reload();await W(900);const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click()};
// 1 真的匯入檔：從「賽事與紀錄 → 匯入」
await fresh(null);await p.click('[data-act=history]');await W(400);await p.setInputFiles('#import-file',process.env.REAL||'/tmp/nanshe-real.json');await W(1200);
await p.locator('.sheet [data-act=impgo]').first().click();await W(600);
let S=await st();const cup=S.cups&&S.cups[0];ok('匯入：一個資料夾、11 隊、17 場',cup&&cup.teams.length===11&&cup.sched.length===17,cup&&[cup.teams.length,cup.sched.length]);
ok('名冊人數 134',cup&&cup.teams.reduce((a,t)=>a+t.team.players.length,0)===134);
// 2 模擬：預賽打完
await fresh(JSON.parse(fs.readFileSync(process.env.SIM||'/tmp/nanshe-sim-demo.json')));
await p.click('[data-act=history]');await W(400);await p.locator('[data-act=cupopen]').first().click();await W(500);
const tab=async t=>{const x=p.locator('[data-act=cuptab]',{hasText:t}).first();if(await x.count()){await x.click();await W(400)}};
await tab('積分');const wbtn=p.locator('[data-act=rkdiv][data-v=女子組],[data-v=女子組]').first();if(await wbtn.count()){await wbtn.click();await W(300)}
let txt=await p.locator('main').innerText();ok('女子 A 組：對角兩隊同分要抽籤',/抽籤/.test(txt),txt.slice(0,300));await p.screenshot({path:`/tmp/w/ns-rank-${tag}.png`,fullPage:true});
await p.locator('[data-act=rkdraw]').first().click();await W(300);await p.locator('[data-act=rkdpick]',{hasText:'藍鵲隊'}).click();await W(150);await p.locator('[data-act=rkdpick]',{hasText:'黃鸝隊'}).click();await W(150);await p.click('[data-act=rkdsave]');await W(400);
txt=await p.locator('main').innerText();ok('抽籤後：藍鵲隊第 2 名晉級',/藍鵲隊[\s\S]{0,40}晉級/.test(txt),txt.slice(0,400));
await tab('賽程');await W(300);txt=await p.locator('main').innerText();
ok('複賽帶出隊名：黑鳶隊 vs 灰鶴隊、白鷺隊 vs 藍鵲隊',/黑鳶隊[\s\S]{0,30}灰鶴隊/.test(txt)&&/白鷺隊[\s\S]{0,30}藍鵲隊/.test(txt),txt.slice(-700));
await p.screenshot({path:`/tmp/w/ns-sched-${tag}.png`,fullPage:true});
// 從賽程開始半決賽一：帶 deuce 上限
const row=p.locator('.scrow',{hasText:'黑鳶隊'}).filter({hasText:'複賽'}).first();await row.click();await W(400);
const go=p.locator('[data-act=scgo]').first();ok('半決賽可以從賽程開始',await go.count()>0,await acts());if(await go.count()){await go.click();await W(600)}
S=await st();let sm=S.matches.find(m=>m.events[0].data.info&&/複賽|^$/.test('')&&m.events[0].data.info.c1);
const semi=S.matches.find(m=>{const i=m.events[0].data.info;return i.time==='10:00'&&i.date==='2026-12-06'});
console.log('SEMIS',S.matches.filter(m=>{const i=m.events[0].data.info;return i.date==='2026-12-06'}).map(m=>m.id+' '+m.events.map(e=>e.type+(e.data&&e.data.field?':'+e.data.field+'='+e.data.value:'')).join(',')+' cur='+(S.currentId===m.id)));ok('半決賽帶 deuce 上限 30/30/20',semi&&semi.events[0].data.info.c1===30&&semi.events[0].data.info.c2===30&&semi.events[0].data.info.c3===20,semi&&semi.events[0].data.info);
await p.locator('[data-act=page][data-v=info]').first().click().catch(()=>{});await W(300);
const pts=await p.locator('.ptsum').innerText().catch(()=>'');ok('比賽資料顯示上限',/30/.test(pts),pts);await p.screenshot({path:`/tmp/w/ns-info-${tag}.png`});
console.log('errs',errs);await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
