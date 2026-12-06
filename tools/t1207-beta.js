// 12/7 測試版（v165 起）：開局確認寫先發球的人、判罰另一隊不要太淡。node tools/t1207-beta.js [網址]（VW/VH、DARK 可改）
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
const tmp=path.join(os.tmpdir(),'rank-1207b.json');execFileSync('node',[path.join(__dirname,'mk-ranktest.js'),tmp]);
const D=JSON.parse(fs.readFileSync(tmp,'utf8'));const full=D.matches.find(m=>m.events.filter(e=>e.type==='SET_ENDED').length===3);
const iStart=full.events.findIndex(e=>e.type==='SET_STARTED');const m0={...full,events:full.events.slice(0,iStart)};
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///tmp/claude-0/s/645157880588/scratchpad/beta-hook.html',K=process.env.KEY||'nanshe-scoresheet-beta';
const dark=+(process.env.DARK||0),VW=+(process.env.VW||390),VH=+(process.env.VH||844),tag=dark+'-'+VW;
const c=await b.newContext({viewport:{width:VW,height:VH},colorScheme:dark?'dark':'light',hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[m0],currentId:m0.id}]);await p.reload();await W(900);
const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
const r=p.locator('.rmain');if(await r.count()){await r.first().click();await W(700)}
const h=p.locator('button',{hasText:'橫的也要記錄'});if(await h.count()){await h.first().click();await W(400)}
const st=p.locator('[data-act=start]');if(!await st.count()){await p.locator('[data-act=page][data-v=lineup]').first().click().catch(()=>{});await W(500)}
await p.locator('[data-act=start]').first().click();await W(500);
const sv=await p.evaluate(()=>__T('(function(){var s=reduce(current().events),c=s.sets[1];return c.lineups[c.serve][0]})()'));
const t=await p.locator('.sheet .cfr').innerText();ok('開局確認寫先發球的人',new RegExp('先發球\\s*'+sv+'\\s*號').test(t),t);
ok('灰字只剩一句',/照第一裁判決定的時間填。/.test(await p.locator('.sheet').innerText())&&!/往後算/.test(await p.locator('.sheet').innerText()));
await p.screenshot({path:`/tmp/w/b-cs-${tag}.png`});
const btn=await p.evaluate(()=>{var x=document.querySelector('[data-act=cs-yes]').getBoundingClientRect();return x.bottom<=innerHeight});ok('確認鈕在畫面裡',btn);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1207-beta',tag,pass,'ok',fail,'fail');await b.close()})().catch(e=>{console.log('ERR',e.message.slice(0,300));process.exit(1)});
