const L=require('/tmp/w/lib.js');
const step=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const D=L.D;const full=D.matches.find(m=>m.events.filter(e=>e.type==='SET_ENDED').length===3);
const ty=full.events.map(e=>e.type);const iE1=ty.indexOf('SET_ENDED');
const cut=(i)=>({...JSON.parse(JSON.stringify(full)),id:'demo1',events:full.events.slice(0,i).map(e=>({...e,matchId:'demo1'}))});
(async()=>{
let {b,p}=await L.open({w:844,h:390,mobile:true,data:{matches:[cut(iE1-12)],cups:D.cups,currentId:'demo1'}});
const c=(s,i=0)=>p.locator(s).nth(i).click({timeout:4000}).then(()=>p.waitForTimeout(500)).catch(e=>{throw new Error(s+' #'+i)});const esc=()=>p.keyboard.press('Escape').then(()=>p.waitForTimeout(350));const S=n=>L.shot(p,n);
await step('land',async()=>{const r=p.locator('.rmain');if(await r.count())await c('.rmain');await S('l01-land-sheet');
 const h=p.locator('button',{hasText:'橫的也要記錄'});if(await h.count()){await h.first().click();await p.waitForTimeout(500)}
 await S('l02-land-play');await c('[data-act=serve]');await S('l03-land-live');await c('[data-act=point]',0);
 await c('[data-act=subopen]');await S('l04-land-sub');await c('[data-act=subcancel]');
 await c('[data-act=sheet][data-v=more]');await S('l05-land-more');await esc();
 await p.evaluate(()=>__T("ui.notice='綠繡眼隊 第 5 次替補';render()"));await S('l06-land-notice');await c('[data-act=nclose]')});
await b.close();
({b,p}=await L.open());
await step('sel',async()=>{await c('[data-act=history]');await c('[data-act=bksel]');await c('[data-act=open]',0).catch(()=>{});await c('[data-act=open]',1).catch(()=>{});await S('p33b-history-select')});
await b.close();
})();
