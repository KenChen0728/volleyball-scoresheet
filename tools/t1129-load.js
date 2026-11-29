// 11/29 名單頁上方載入鈕：node tools/t1129-load.js（DARK=1、VW/VH 可改）；資料 /tmp/rt-empty.json（積分測試盃、名冊清空）
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const d=JSON.parse(fs.readFileSync(process.env.F||'/tmp/rt-empty.json'));const dark=+(process.env.DARK||0),VW=+(process.env.VW||390),VH=+(process.env.VH||844),tag=dark+'-'+VW;
const c=await b.newContext({viewport:{width:VW,height:VH},colorScheme:dark?'dark':'light',hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html';const K='nanshe-scoresheet-beta';
await p.goto(U);await p.evaluate(([K,d])=>localStorage.setItem(K,JSON.stringify({matches:d.matches,cups:d.cups})),[K,d]);await p.reload();await W(900);
const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
const txt=async k=>(await p.locator('#rld-'+k).innerText()).trim();
// A 照賽程開：隊名已帶好
await p.click('[data-act=new]');await W(400);await p.locator('[data-act=scgo]').nth(1).click();await W(700);
const t1=await txt('t1'),t2=await txt('t2');ok('A 兩隊都亮「載入○○名單（8 人）」',/^載入海豚隊名單（8 人）$/.test(t1)&&/^載入飛鷹隊名單（8 人）$/.test(t2),[t1,t2]);
ok('A 下面不再有「載入」',await p.locator('.tool [data-v=import]').count()===0);
await p.screenshot({path:`/tmp/w/ld-A${tag}.png`});
await p.click('#rld-t1 [data-act=ldgo]');await W(400);ok('A 直接到挑球員',await p.locator('.ipkg .ipk').count()===8);
await p.click('[data-act=ipkall]');await p.click('[data-act=ipkok]');await W(500);
ok('A 載入後變「重新載入名單」',(await txt('t1'))==='重新載入名單',await txt('t1'));ok('A 名單 8 人',/8 人/.test(await p.locator('.tool.t1 .count').innerText()));
await p.screenshot({path:`/tmp/w/ld-A2${tag}.png`});
// B 不照賽程開：隊名空著
await p.click('[data-act=home]');await W(500);await p.click('[data-act=new]');await W(400);await p.click('[data-act=newgo]');await W(700);
if(!await p.locator('#rld-t1').count()){await p.locator('[data-act=page][data-v=roster]').first().click();await W(500)}
ok('B 隊名空著：「選隊伍、載入名單」',(await txt('t1'))==='選隊伍、載入名單',await txt('t1'));await p.screenshot({path:`/tmp/w/ld-B${tag}.png`});
// C 打隊名
await p.fill('#n-t1','山貓隊');await p.locator('#n-t1').blur();await W(400);
ok('C 打「山貓隊」→ 亮',/^載入山貓隊名單（8 人）$/.test(await txt('t1')),await txt('t1'));
await p.fill('#n-t2','不存在隊');await p.locator('#n-t2').blur();await W(400);
ok('C 對不上 → 灰色',/找不到「不存在隊」的名單/.test(await txt('t2'))&&await p.locator('#rld-t2 button').isDisabled(),await txt('t2'));
await p.screenshot({path:`/tmp/w/ld-C${tag}.png`});
await p.click('#rld-t1 [data-act=ldgo]');await W(400);ok('C 直接到挑球員（山貓隊）',/山貓隊/.test(await p.locator('.sheet').innerText()));
await p.click('.sheet [data-act=close]');await W(300);
// B2 隊名空著按鈕打開清單
await p.fill('#n-t2','');await p.locator('#n-t2').blur();await W(400);await p.click('#rld-t2 button');await W(400);
ok('B 打開載入清單',await p.locator('.sheet [data-act=import-pick]').count()>0);
await p.locator('.sheet [data-act=import-pick]').first().click();await W(400);ok('B 選了隊伍→挑球員',await p.locator('.ipkg').count()===1);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1129-load',pass,'ok',fail,'fail');await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
