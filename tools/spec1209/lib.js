const {chromium}=require('playwright');const fs=require('fs');
const D=JSON.parse(fs.readFileSync('/tmp/w/d.json','utf8'));
// 未打的場次改到今天，首頁才有「今天的賽程」
const today=new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
D.cups[0].name='示範盃排球賽';D.cups[0].sched.forEach(s=>{if(!s.mid||!D.matches.find(m=>m.id===s.mid))s.date=today});
const OUT={};
async function open(opt={}){const b=await chromium.launch();const c=await b.newContext({viewport:{width:opt.w||390,height:opt.h||844},deviceScaleFactor:2,colorScheme:'dark',hasTouch:true,isMobile:!!opt.mobile});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///tmp/w/hook.html');await p.evaluate(d=>{localStorage.clear();localStorage.setItem('nanshe-scoresheet-beta',JSON.stringify(d))},opt.data||{matches:D.matches,cups:D.cups});await p.reload();await p.waitForTimeout(1000);
const a=p.locator('[data-act=aboutclose]');if(await a.count())await a.first().click().catch(()=>{});await p.waitForTimeout(300);return {b,p}}
async function btns(p){return p.evaluate(()=>{const top=document.querySelector('.sheet')||document;const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 return [...top.querySelectorAll('button,[data-act],input,select')].filter(vis).map(e=>({t:(e.innerText||e.getAttribute('aria-label')||e.placeholder||'').replace(/\s+/g,' ').trim().slice(0,40),a:e.getAttribute('data-act')||e.tagName.toLowerCase(),v:e.getAttribute('data-v')||'',dis:!!e.disabled}))})}
async function shot(p,name,full){await p.waitForTimeout(350);await p.screenshot({path:`/tmp/w/s/${name}.png`,fullPage:!!full});OUT[name]=await btns(p);fs.writeFileSync('/tmp/w/s/btns.json',JSON.stringify(Object.assign(JSON.parse(fs.existsSync('/tmp/w/s/btns.json')?fs.readFileSync('/tmp/w/s/btns.json'):'{}'),OUT),null,1))}
const T=(p,s)=>p.evaluate(s=>__T(s),s);
module.exports={open,shot,btns,T,D,today};
