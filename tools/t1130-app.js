// 11/30 南社盃前的 App 修改：挑自由球員、備註、24 小時時間鍵、經過、載入鈕一次就好、積分表表頭、報表印備註
// node tools/t1130-app.js（DARK=1、VW/VH 可改）；資料 /tmp/rt-note.json、/tmp/old-elapsed.json、/tmp/nanshe-note.json
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html',K=process.env.KEY||'nanshe-scoresheet-beta';const dark=+(process.env.DARK||0),VW=+(process.env.VW||390),VH=+(process.env.VH||844),tag=dark+'-'+VW;
const c=await b.newContext({viewport:{width:VW,height:VH},colorScheme:dark?'dark':'light'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
const st=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);
const fresh=async f=>{await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,JSON.parse(fs.readFileSync(f))]);await p.reload();await W(900);const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click()};
const cur=async()=>{const S=await st();const id=S.currentId||sessionStorage;return S.matches.find(m=>m.id===S.currentId)||S.matches[0]};
// 1 挑球員：一般＋自由
await fresh('/tmp/rt-note.json');await p.click('[data-act=new]');await W(400);await p.locator('[data-act=scgo]').nth(1).click();await W(700);
await p.click('#rld-t1 [data-act=ldgo]');await W(400);ok('挑球員：有「一般球員｜自由球員」切換',await p.locator('.ipkmode [data-act=ipkmode]').count()===2);
const nos=await p.evaluate(()=>[...document.querySelectorAll('.ipk')].map(e=>e.getAttribute('data-no')));
for(const n of nos.slice(0,4))await p.click(`.ipk[data-no="${n}"]`);
await p.click('[data-act=ipkmode][data-v=lib]');await W(100);for(const n of nos.slice(4,7))await p.click(`.ipk[data-no="${n}"]`);await W(200);
ok('自由球員最多 2 位（第 3 位跳提示）',await p.locator('.ipk.lib').count()===2,await p.locator('.ipk.lib').count());
const okt=await p.locator('[data-act=ipkok]').innerText();ok('確定鈕寫 4 人＋自由 2',/4 人＋自由 2/.test(okt),okt);await p.screenshot({path:`/tmp/w/a-pick-${tag}.png`});
await p.click('[data-act=ipkok]');await W(500);
let S=await st(),m=S.matches.find(x=>x.events.some(e=>e.type==='TEAM_IMPORTED'));
const libs=m.events.filter(e=>e.type==='LIBERO_SET'&&e.data.on).map(e=>e.data.no);ok('放進名單：2 位自由球員',libs.length===2,libs);
const nt=m.events.filter(e=>e.type==='PLAYER_NOTE_SET');ok('名冊有備註的球員帶過來（體保）',nt.some(e=>e.data.note==='體保'),nt.map(e=>e.data));
ok('名單畫面看得到備註',await p.locator('input.pnote').evaluateAll(a=>a.some(e=>e.value==='體保')));
await p.screenshot({path:`/tmp/w/a-roster-${tag}.png`});
// 2 自己打備註
const ed=p.locator('#rld-t1').locator('xpath=..').locator('input.pnote:not([disabled])');const pn=p.locator('input.pnote:not([disabled])').nth(1);
await pn.fill('體保');await pn.blur();await W(300);S=await st();m=S.matches.find(x=>x.id===m.id);ok('自己打備註存起來',m.events.filter(e=>e.type==='PLAYER_NOTE_SET').length>=2);
// 3 時間鍵
await p.locator('[data-act=page][data-v=info]').first().click();await W(300);await p.click('#i-time');await W(200);
ok('時間：自己的數字鍵',await p.locator('[data-act=itk]').count()===10);for(const d of '0400')await p.click(`[data-act=itk][data-v="${d}"]`);await p.click('[data-act=itok]');await W(200);
ok('04:00 問是不是凌晨',/是凌晨嗎/.test(await p.locator('.sheet').innerText()));await p.screenshot({path:`/tmp/w/a-time-${tag}.png`});
await p.click('.sheet [data-act=itpm]');await W(300);S=await st();m=S.matches.find(x=>x.id===m.id);let tv=m.events.filter(e=>e.type==='INFO_SET'&&e.data.field==='time').pop();ok('一鍵改成下午 16:00',tv&&tv.data.value==='16:00',tv&&tv.data);
await p.click('#i-time');for(const d of '0530')await p.click(`[data-act=itk][data-v="${d}"]`);await p.click('[data-act=itok]');await p.click('[data-act=itam]');await W(300);
ok('選「是凌晨」：欄位下面還是提醒',await p.locator('.earlyw').count()===1);await p.screenshot({path:`/tmp/w/a-time2-${tag}.png`});
await p.click('.earlyw [data-act=itpm]');await W(300);S=await st();m=S.matches.find(x=>x.id===m.id);tv=m.events.filter(e=>e.type==='INFO_SET'&&e.data.field==='time').pop();ok('欄位下面一鍵改成 17:30',tv.data.value==='17:30',tv.data);
await p.click('#i-time');for(const d of '1')await p.click(`[data-act=itk][data-v="${d}"]`);await p.click('[data-act=itok]');await W(200);ok('沒打滿四位：提示',/還差/.test(await p.locator('.sheet').innerText()));await p.click('.sheet [data-act=close]');
// 4 載入鈕：打隊名直接點，一次就好
await p.click('[data-act=home]').catch(()=>{});await W(300);
await p.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K));d.currentId=null;localStorage.setItem(K,JSON.stringify(d));sessionStorage.setItem(K+'-tab','');Storage.prototype.setItem=function(){}},K);await p.reload();await W(800);
await p.click('[data-act=new]');await W(400);const ng=p.locator('[data-act=newgo]');if(await ng.count())await ng.first().click();await W(600);
await p.locator('[data-act=page][data-v=roster]').first().click().catch(()=>{});await W(400);await p.fill('#n-t1','山貓隊',{timeout:5000});await p.click('#rld-t1 button');await W(400);ok('打完隊名直接點載入：一次就開挑球員',await p.locator('.ipkg').count()===1,await p.locator('.sheet').innerText().catch(()=>''));
// 5 經過
await fresh('/tmp/old-elapsed.json');const ro=p.locator('[data-act=open]:visible').first();if(!(await p.locator('.bartime').count())&&await ro.count()){await ro.click({timeout:5000}).catch(()=>{});await W(500)}
const el=await p.locator('.bartime').innerText().catch(()=>'');ok('好幾天前開的局：經過顯示「—」',/經過\s*—/.test(el),el);
// 6 積分表表頭、報表印備註
await fresh('/tmp/nanshe-note.json');await p.click('[data-act=history]');await W(400);await p.locator('[data-act=cupopen]').first().click();await W(400);
await p.locator('[data-act=cuptab]',{hasText:'積分'}).click();await W(300);const th=await p.locator('.rktable thead').first().innerText();ok('積分表兩層表頭：局數、得失分',/局數/.test(th)&&/得失分/.test(th)&&/勝:敗/.test(th),th);
await p.screenshot({path:`/tmp/w/a-rank-${tag}.png`});
await p.goto(U);await W(700);await p.click('[data-act=history]');await W(400);const hr=p.locator('[data-id=sim00001]').first();if(await hr.count()){await hr.click();await W(600)}
const rv=p.locator('[data-act=rpprint],[data-act=sheetopen]').first();
const body=await p.locator('body').innerText();let found=/（體保）/.test(body);
if(!found){const so=p.locator('[data-act=rtab],[data-act=page][data-v=report]').first();}
ok('記錄表印「（體保）」',found,body.slice(0,200));
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1130-app',pass,'ok',fail,'fail');await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
