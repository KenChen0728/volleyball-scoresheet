// 匯入畫面截圖：手機直／橫、小手機直／橫、平板、電腦，淺色和深色（全部虛構）
// 用法：node import-shots.js <hook.html> <backup.json> <輸出資料夾>
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const sim=JSON.parse(fs.readFileSync(FIX,'utf8')).matches.find(m=>m.id.startsWith('simsample'));const K='nanshe-scoresheet-beta';const C=x=>JSON.parse(JSON.stringify(x));
const sizes=[['portrait',390,844,'light'],['portrait-dark',390,844,'dark'],['landscape',844,390,'light'],['landscape-dark',844,390,'dark'],['small',320,568,'light'],['smallland',568,320,'light'],['smallland-dark',568,320,'dark'],['tablet',768,1024,'light'],['desktop',1366,768,'light']];
(async()=>{const b=await chromium.launch();
 for(const [nm,w,h,sch] of sizes){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,colorScheme:sch,acceptDownloads:true});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);await p.waitForTimeout(400);
  // 第 1 局打到一半的虛構比賽；手機版有姓名，備份是連線接手版（沒姓名）又多記 1 分 → E3
  const F=await p.evaluate(s=>__T(`(function(base){var C=function(x){return JSON.parse(JSON.stringify(x))};var m=C(base);m.events=m.events.slice(0,88);var s0=reduce(m.events),ss=m.events.map(function(e){return e.type}).indexOf('SET_STARTED');
    m.events.splice(ss,0,{id:'f-n1',matchId:m.id,seq:0,at:m.events[1].at,device:'scorer-table',type:'PLAYER_NAME_SET',data:{team:'t1',no:s0.teams.t1.players[0].no,name:'王小明'}},{id:'f-st',matchId:m.id,seq:0,at:m.events[1].at,device:'scorer-table',type:'STAFF_SET',data:{team:'t1',field:'coach',value:'林教練'}});
    m.events.forEach(function(e,i){e.seq=i+1});var cl=C(m);cl.events=cl.events.map(function(e,i){var y=JSON.parse(syncClean(e));y.seq=i+1;y.matchId=m.id;return y});return {rich:m,clean:cl,setNo:s0.setNo}})(${s})`),JSON.stringify(sim));
  const file=C(F.clean);file.events.push({id:'x1',matchId:file.id,seq:file.events.length+1,at:new Date(Date.parse(file.events.at(-1).at)+1000).toISOString(),device:'other',type:'POINT',data:{set:F.setNo,team:'t1'}});
  const add=C(F.rich);add.id='m-add';add.events.forEach(e=>e.matchId='m-add');
  await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[F.rich],cups:[]}]);await p.reload();await p.waitForTimeout(500);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  await p.click('[data-act=history]');await p.waitForTimeout(250);
  const f=path.join(OUT,'in.json');fs.writeFileSync(f,JSON.stringify({app:'volleyball-scoresheet',version:1,matches:[file,add],cups:[]}));
  await p.setInputFiles('#import-file',f);await p.waitForTimeout(350);
  await p.screenshot({path:path.join(OUT,nm+'-1list.png')});
  await p.locator('.impx [data-act=impview]').first().click();await p.waitForTimeout(200);
  await p.screenshot({path:path.join(OUT,nm+'-2compare.png')});
  await p.locator('.impx [data-act=impch][data-v=replacefill]').click();await p.waitForTimeout(200);
  await p.screenshot({path:path.join(OUT,nm+'-3confirm.png')});
  await Promise.all([p.waitForEvent('download'),p.locator('.impx [data-act=impbk]').click()]);await p.waitForTimeout(200);
  await p.locator('.impx input[data-act=impbkok]').click();await p.waitForTimeout(150);
  await p.screenshot({path:path.join(OUT,nm+'-4ready.png')});
  const ov=await p.evaluate(()=>{const d=document.querySelector('.impx');const r=d.getBoundingClientRect();const bar=d.querySelector('.b8bar').getBoundingClientRect();
    const wide=[...d.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='auto'&&getComputedStyle(e).overflowY!=='auto').length;
    const small=[...d.querySelectorAll('button,input')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&(q.height<44&&e.type!=='checkbox')}).length;
    return {fits:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,barVisible:bar.bottom<=innerHeight,hOverflow:wide,docW:document.documentElement.scrollWidth<=innerWidth,under44:small}});
  console.log(nm,JSON.stringify(ov),errs.length?'ERRS '+errs.join('|'):'');
  await c.close()}
 await b.close()})();
