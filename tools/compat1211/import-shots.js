// 匯入畫面截圖：直式、橫式、320×568、568×320、深色
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
// 用法：node import-shots.js <hook.html> <backup.json> <outdir>
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const sim=JSON.parse(fs.readFileSync(FIX,'utf8')).matches[0];const K='nanshe-scoresheet-beta';const C=x=>JSON.parse(JSON.stringify(x));
(async()=>{const b=await chromium.launch();
 const sizes=[['portrait',390,844,'light'],['landscape',844,390,'light'],['small',320,568,'light'],['smallland',568,320,'light'],['dark',390,844,'dark']];
 for(const [nm,w,h,sch] of sizes){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,colorScheme:sch,acceptDownloads:true});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);
  // 這台：sim 前段＋多兩分；備份：sim 全部（分岔）
  const loc=C(sim);loc.events=loc.events.slice(0,loc.events.length-3);
  for(const i of [1,2])loc.events.push({id:'l'+i,matchId:sim.id,seq:9000+i,at:loc.events.at(-1).at,device:'a',type:'POINT',data:{set:1,team:'t2'}});
  await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[loc],cups:[]}]);await p.reload();await p.waitForTimeout(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(300);
  const f=path.join(OUT,'in.json');const add=C(sim);add.id='m-add';add.events.forEach(e=>e.matchId='m-add');
  fs.writeFileSync(f,JSON.stringify({app:'volleyball-scoresheet',version:1,matches:[sim,add],cups:[]}));
  await p.setInputFiles('#import-file',f);await p.waitForTimeout(400);
  await p.screenshot({path:path.join(OUT,nm+'-1list.png')});
  await p.locator('.impx [data-act=impview]').first().click();await p.waitForTimeout(200);
  await p.screenshot({path:path.join(OUT,nm+'-2compare.png')});
  await p.locator('.impx [data-act=impch][data-v=replace]').click();await p.waitForTimeout(200);
  await p.screenshot({path:path.join(OUT,nm+'-3confirm.png')});
  await Promise.all([p.waitForEvent('download'),p.locator('.impx [data-act=impbk]').click()]);await p.waitForTimeout(200);
  await p.locator('.impx input[data-act=impbkok]').click();await p.waitForTimeout(150);
  await p.screenshot({path:path.join(OUT,nm+'-4ready.png')});
  const ov=await p.evaluate(()=>{const d=document.querySelector('.impx');const r=d.getBoundingClientRect();const bar=d.querySelector('.b8bar').getBoundingClientRect();
    const wide=[...d.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='auto').length;
    return {fits:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,barVisible:bar.bottom<=innerHeight,hOverflow:wide,docW:document.documentElement.scrollWidth<=innerWidth}});
  console.log(nm,JSON.stringify(ov),errs.length?'ERRS '+errs.join('|'):'');
  await c.close()}
 await b.close()})();
