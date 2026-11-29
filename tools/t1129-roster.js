const {chromium}=require('playwright');const fs=require('fs');const ok=(n,c,x)=>console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));
(async()=>{const b=await chromium.launch();const d=JSON.parse(fs.readFileSync('/tmp/rt-empty.json'));const dark=+(process.env.DARK||0);
const c=await b.newContext({viewport:{width:390,height:844},colorScheme:dark?'dark':'light'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
const U='file:///home/claude/volleyball-scoresheet/beta/index.html';const K='nanshe-scoresheet-beta';
await p.goto(U);await p.evaluate(([K,d])=>localStorage.setItem(K,JSON.stringify({matches:d.matches,cups:d.cups})),[K,d]);await p.reload();await W(900);
const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
// 2：還沒打開任何打完的比賽，載入應該已經列上一場（不是 0 人）
await p.click('[data-act=new]');await W(400);await p.locator('[data-act=scgo]').nth(1).click();await W(600);
await p.click('[data-act=sheet][data-v=import][data-team=t1]');await W(400);
const items=await p.evaluate(()=>[...document.querySelectorAll('.sheet [data-act=import-pick],.sheet [data-act=import-yes]')].map(e=>e.innerText.replace(/\n/g,' ')));console.log(JSON.stringify(items.slice(0,4)));await p.screenshot({path:`/tmp/w/ipk-list${dark}.png`});
ok('載入不再是 0 人',items.length&&!items.some(t=>/^\S+ 0 人/.test(t)),items);
await p.locator('.sheet [data-act=import-pick]').first().click();await W(400);await p.screenshot({path:`/tmp/w/ipk-pick${dark}.png`});
ok('出現挑球員',await p.locator('.ipkg .ipk').count()>0);
const nos=await p.evaluate(()=>[...document.querySelectorAll('.ipk b')].map(e=>e.textContent));
for(const n of nos.slice(0,6))await p.click(`.ipk[data-no="${n}"]`);await W(100);
await p.fill('#ipk-add','99');await p.click('[data-act=ipkadd]');await W(200);await p.screenshot({path:`/tmp/w/ipk-pick2${dark}.png`});
const btn=await p.locator('[data-act=ipkok]').innerText();ok('確定 7 人',/7 人/.test(btn),btn);
await p.click('[data-act=ipkok]');await W(400);
const rost=await p.evaluate(()=>[...document.querySelectorAll('[data-act=slot][data-team=t1][data-kind=reg] b')].map(e=>e.textContent).filter(Boolean));ok('名單有 7 人含 99',rost.length===7&&rost.includes('99'),rost);
await p.screenshot({path:`/tmp/w/ipk-roster${dark}.png`});
// 1：重開程式後，空名冊的隊伍自動有背號
await p.goto(U);await W(900);
const st=await p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);const filled=st.cups[0].teams.filter(t=>(t.team.players||[]).length).map(t=>t.team.name+':'+t.team.players.length+(t.auto?'(自動)':''));
ok('空名冊的隊伍自動有背號',filled.length>=10,filled);
// 4：名冊表格
await p.locator('[data-act=cupopen]').nth(2).click();await W(600);
await p.locator('[data-act=cupteam][data-id]').first().click();await W(500);
ok('名冊表格',await p.locator('.bktab table tr').count()>1);await p.screenshot({path:`/tmp/w/ipk-book${dark}.png`});
console.log('errs',errs.length,errs.slice(0,2));await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
