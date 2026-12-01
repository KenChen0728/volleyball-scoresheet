// 12/1 賽程搶分上限自訂、賽程那一場的視窗、名冊表頭置中
const {chromium}=require('playwright');const fs=require('fs');let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///home/claude/volleyball-scoresheet/beta/index.html',K=process.env.KEY||'nanshe-scoresheet-beta';
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const W=ms=>p.waitForTimeout(ms);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,JSON.parse(fs.readFileSync('/tmp/demo-where.json'))]);await p.reload();await W(800);
const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
await p.click('[data-act=history]');await W(300);await p.locator('[data-act=cupopen]').first().click();await W(400);
const st=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),K);let S=await st();const it0=S.cups[0].sched[0];
await p.locator(`[data-act=scopen][data-id="${it0.id}"]`).first().click().catch(()=>{});await W(300);
let tx=await p.locator('.sheet').innerText();ok('那一場的視窗寫搶分上限',/搶分上限：第 1 局搶 30・第 2 局搶 30・第 3 局搶 20/.test(tx),tx.slice(0,200));ok('說明改成載入名單',/按「載入名單」/.test(tx));
await p.locator(`.sheet [data-act=scedit]`).first().click();await W(300);
ok('有上限：出現三格 30 30 20',await p.inputValue('#sc-cap2')==='20');await p.fill('#sc-cap2','17');await p.screenshot({path:'/tmp/w/cap-edit.png'});
await p.locator('.sheet button.primary').first().click();await W(400);S=await st();ok('改第 3 局 17 存起來',S.cups[0].sched.find(x=>x.id===it0.id).dcap==='30/30/17',S.cups[0].sched.find(x=>x.id===it0.id).dcap);
await p.locator(`[data-act=scopen][data-id="${it0.id}"]`).first().click().catch(()=>{});await W(300);await p.locator(`.sheet [data-act=scedit]`).first().click();await W(300);
await p.click('[data-act=sccap][data-v=""]');await W(200);ok('選無上限：三格收起來',await p.locator('#sc-cap0').count()===0);await p.click('[data-act=sccap][data-v=on]');await W(200);ok('再選有上限：回到原本的數字',await p.inputValue('#sc-cap2')==='17');
await p.click('[data-act=sccap][data-v=""]');await p.locator('.sheet button.primary').first().click();await W(400);S=await st();ok('無上限存起來',!S.cups[0].sched.find(x=>x.id===it0.id).dcap);
await p.locator('[data-act=cuptab]',{hasText:'隊伍'}).click();await W(300);const ct=p.locator('[data-act=cupteam][data-id]');console.log('teams',await ct.count());await ct.first().click({timeout:3000}).catch(e=>console.log(e.message.slice(0,80)));await W(400);await p.screenshot({path:'/tmp/w/cap-team.png'});
const al=await p.evaluate(()=>{const th=document.querySelector('.bktab th:nth-child(2)');return th?getComputedStyle(th).textAlign:'none'});ok('名冊表頭置中',al==='center',al);
ok('沒有畫面錯誤',!errs.length,errs);console.log('t1201-cap',pass,'ok',fail,'fail');await b.close()})().catch(e=>console.log('ERR',e.message.slice(0,300)));
