// 匯入情境實測（v2：12/12 整合版的新規則）：全部虛構 fixture
// 用法：node import-scenarios-v2.js <hook.html> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs');
const fix=JSON.parse(fs.readFileSync('/tmp/compat/backup.json','utf8'));
const HOOK=process.argv[2]||'/tmp/compat/hook.html',K='nanshe-scoresheet-beta',W=process.argv[3]||'/tmp/compat/scen2';fs.mkdirSync(W,{recursive:true});
const clone=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
const one=(m,extra)=>Object.assign({app:'volleyball-scoresheet',version:1,matches:[m],cups:[]},extra||{});
let res=[];
async function run(name,local,file,opts){opts=opts||{};
  const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:844}});await cx.route(/^https?:\/\//,r=>r.abort());const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload();await p.waitForTimeout(700);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  const T=s=>p.evaluate(s=>__T(s),s);
  if(opts.before)await T(opts.before);
  await p.click('[data-act=history]');await p.waitForTimeout(300);
  const f=W+'/'+name+'.json';fs.writeFileSync(f,typeof file==='string'?file:JSON.stringify(file));
  if(opts.quota)await p.evaluate(()=>{Storage.prototype.setItem=function(){var e=new Error('full');e.name='QuotaExceededError';throw e}});
  await p.setInputFiles('#import-file',f);await p.waitForTimeout(400);
  const plan=await T("ui.importPlan?{add:ui.importPlan.add.length,newer:ui.importPlan.newer.length,ask:ui.importPlan.ask.map(function(x){return x.kind+(x.localLoss?'+L':'')+(x.fileLoss?'+F':'')}),trash:ui.importPlan.trash.length,same:ui.importPlan.same,older:ui.importPlan.older,skip:ui.importPlan.skip.length,bad:ui.importPlan.bad}:null");
  const sheet=(await p.locator('.impx, .sheet').first().innerText().catch(()=>'' )).replace(/\s+/g,' ').slice(0,160);
  const msg=(await p.locator('#import-msg').innerText().catch(()=>'' )).trim();
  const g=p.locator('.sheet [data-act=impgo], .impx [data-act=impgo]').first();if(opts.before2)await T(opts.before2);if(opts.go!==false&&await g.count()){await g.click();await p.waitForTimeout(400)}
  const after=await T(opts.after||"({n:db.matches.length,trash:db.trash.length,msg:ui.importMsg||(ui.importPlan&&ui.importPlan.result&&ui.importPlan.result.msg)||'',memoryOnly:memoryOnly,saveFull:saveFull})");
  const page=(await p.locator('main').innerText().catch(()=>'' )).replace(/\s+/g,' ');
  const r={name,plan,sheet,msg,after,saveWarn:/存不進去|空間|沒有存|儲存/.test(page),errs};res.push(r);console.log(JSON.stringify(r));await b.close()}
(async()=>{
  const base={app:'volleyball-scoresheet',version:1,matches:[clone(sim)],cups:[]};
  const short=clone(sim);short.events=short.events.slice(0,-5);
  // 1 較新：檔案多 3 筆（本機是前段）
  await run('1-newer',{matches:[short],cups:[]},one(clone(sim)));
  // 2 較舊：檔案少 5 筆
  await run('2-older',{matches:[clone(sim)],cups:[]},one(short));
  // 3 分歧但筆數相同：最後一筆事件不同
  const d1=clone(sim);d1.events[d1.events.length-1].id='alt-last';d1.events[d1.events.length-1].data=Object.assign({},d1.events[d1.events.length-1].data);
  await run('3-diverge-same-len',{matches:[clone(sim)],cups:[]},one(d1));
  // 4 分歧且檔案較長：本機有 1 筆檔案沒有 → lost
  const loc=clone(sim);loc.events.push({id:'local-only',matchId:sim.id,seq:999,at:loc.events.at(-1).at,device:'scorer-table',type:'TIMEOUT',data:{set:1,team:'t2'}});
  const inc=clone(sim);inc.events.push({id:'file-a',matchId:sim.id,seq:999,at:inc.events.at(-1).at,device:'other',type:'POINT',data:{set:1,team:'t1'}},{id:'file-b',matchId:sim.id,seq:1000,at:inc.events.at(-1).at,device:'other',type:'POINT',data:{set:1,team:'t1'}});
  await run('4a-diverge-replace',{matches:[loc],cups:[]},one(inc),{after:"({n:db.matches.length,hasLocal:db.matches[0].events.some(e=>e.id==='local-only'),msg:ui.importMsg})"});
  await run('4b-diverge-keep',{matches:[loc],cups:[]},one(inc),{keep:true,after:"({n:db.matches.length,hasLocal:db.matches[0].events.some(e=>e.id==='local-only'),msg:ui.importMsg})"});
  // 5 同一檔案內比賽 ID 重複
  const s2=clone(sim);s2.events=s2.events.slice(0,-2);
  await run('5-dup-match-id',{matches:[],cups:[]},{app:'volleyball-scoresheet',version:1,matches:[clone(sim),s2],cups:[]},{after:"({n:db.matches.length,ids:db.matches.map(m=>m.id),msg:ui.importMsg})"});
  // 6 同一場事件 ID 重複
  const s3=clone(sim);s3.events.push(clone(s3.events.at(-1)));
  await run('6-dup-event-id',{matches:[],cups:[]},one(s3),{after:"({n:db.matches.length,ev:db.matches[0]&&db.matches[0].events.length,msg:ui.importMsg})"});
  // 7 失效關聯：比賽指向不存在的資料夾；賽程 mid 指向不存在的比賽
  const s4=clone(sim);s4.id='dangle1';s4.events.forEach(e=>e.matchId='dangle1');s4.cup='no-such-cup';
  const cup=clone(fix.cups[0]);cup.sched[0].mid='no-such-match';
  await run('7-dangling',{matches:[],cups:[]},{app:'volleyball-scoresheet',version:1,matches:[s4],cups:[cup]},{after:"({n:db.matches.length,cup:db.matches.find(m=>m.id==='dangle1').cup,cups:db.cups.length,mid0:db.cups[0].sched[0].mid,render:!!document.querySelector('main')})"});
  // 8 部分失敗：一場壞資料（事件 team 欄位錯）＋一場正常
  const bad=clone(sim);bad.id='badone';bad.events.forEach(e=>e.matchId='badone');bad.events[3].data=Object.assign({},bad.events[3].data,{team:'t9'});
  const okm=clone(sim);okm.id='goodone';okm.events.forEach(e=>e.matchId='goodone');
  await run('8-partial',{matches:[],cups:[]},{app:'volleyball-scoresheet',version:1,matches:[bad,okm],cups:[]},{after:"({ids:db.matches.map(m=>m.id),msg:ui.importMsg})"});
  // 9 沒有 app/version 外層（只有 matches）
  await run('9-no-app-field',{matches:[],cups:[]},{matches:[clone(sim)]},{after:"({n:db.matches.length,msg:ui.importMsg})"});
  // 10 刪除的比賽：在垃圾桶裡，再匯入舊備份
  await run('10-trash-return',{matches:[],cups:[],trash:[Object.assign(clone(sim),{deletedAt:new Date().toISOString()})]},one(clone(sim)),{after:"({n:db.matches.length,trash:db.trash.length,msg:ui.importMsg})"});
  // 11 儲存失敗（空間滿）
  await run('11-quota',{matches:[],cups:[]},one(clone(sim)),{quota:true});
  // （正在記錄中的比賽：從比賽頁按「賽事與紀錄」時 history 會先清掉 currentId，同一分頁無法在記錄畫面匯入，所以不另列）
  fs.writeFileSync(W+'/results.json',JSON.stringify(res,null,1));
  // 期望
  const want={'1-newer':r=>r.plan.newer===1&&/更新 1 場/.test(r.after.msg),'2-older':r=>r.plan.older===1&&!r.plan.ask.length,'3-diverge-same-len':r=>r.plan.ask[0]==='split'&&r.after.n===1,'4a-diverge-replace':r=>r.plan.ask[0]==='split'&&r.after.hasLocal===true,'4b-diverge-keep':r=>r.plan.ask[0]==='split'&&r.after.hasLocal===true,'5-dup-match-id':r=>r.plan===null&&/內容有問題/.test(r.msg)&&r.after.n===0,'6-dup-event-id':r=>r.plan===null&&/內容有問題/.test(r.msg)&&r.after.n===0,'7-dangling':r=>r.plan.add===1&&r.after.render,'8-partial':r=>r.plan.bad===1&&JSON.stringify(r.after.ids)==='["goodone"]','9-no-app-field':r=>r.plan.add===1&&r.after.n===1,'10-trash-return':r=>r.plan.trash===1&&r.after.n===0&&r.after.trash===1,'11-quota':r=>r.plan.add===1&&r.after.n===0&&/沒有存進去/.test(r.after.msg)};
  let ok=0;res.forEach(r=>{const f=want[r.name];let pass=false;try{pass=f&&f(r)}catch(e){};if(pass)ok++;console.log((pass?'ok   ':'FAIL ')+r.name)});console.log('import-scenarios-v2',ok,'/',res.length);
})();
