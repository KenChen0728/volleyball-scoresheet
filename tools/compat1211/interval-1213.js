// 12/13 局間計時（使用者決定）：從「第 n 局結束」按「確定」起算 3 分鐘，顯示到下一局第一次發球；時間到停在「局間時間到」；二裁端只關這台
// 用法：node interval-1213.js <hook.html> <backup.json> <輸出資料夾>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
async function open(b,data,vp){const c=await b.newContext({viewport:vp||{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,data]);await p.reload();await p.waitForTimeout(500);
  return {c,p,errs,T:s=>p.evaluate(s=>__T(s),s)}}
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
 // 第 1 局最後一分剛按下（還沒確定）：sim 的前 145 筆
 const won=C(sim);won.events=won.events.slice(0,145);const id=won.id;
 const last3=sim.events.slice(-3).map(e=>e.type).join(',');
 ok('fixture：第 145 筆是第 1 局決勝分，後面是舊流程的 SET_ENDED、SET_ADVANCED',last3==='POINT,SET_ENDED,SET_ADVANCED',last3);
 let {c,p,errs,T}=await open(b,{matches:[won],cups:[]});
 await T(`db.currentId='${id}';view='setup';ui.page='play';render();''`);await W(1300);
 const bar=()=>p.evaluate(()=>{const e=document.querySelector('.bartime');return e?e.innerText.replace(/\s+/g,' '):''});
 ok('1 決勝分後跳出「第 1 局結束」',await p.locator('.sheet.setend').count()===1);
 ok('1 還沒按確定：上方沒有局間倒數',!/局間/.test(await bar()),await bar());
 // 按確定
 await p.click('.sheet.setend [data-act=endok]');await W(400);
 const ev=await T(`var m=db.matches[0],e=m.events[m.events.length-1],s=reduce(m.events);JSON.stringify({t:e.type,f:e.data.field,v:e.data.value,at:e.at,ok:s.sets[1].okAt,ended:!!s.sets[1].ended})`).then(JSON.parse);
 ok('2 按確定：一律寫入 INFO_SET en1（結束時間），這一刻就是起算點',ev.t==='INFO_SET'&&ev.f==='en1'&&/^\d\d:\d\d$/.test(ev.v)&&ev.ok===ev.at,ev);
 ok('2 這時還沒按「下一局」（SET_ENDED 照舊在後面）',ev.ended===false,ev);
 let t=await bar();
 ok('2 按確定後上方立刻顯示局間休息 2:5x～3:00',/局間休息 (3:00|2:5\d)/.test(t),t);
 // 接手、換一台：sessionStorage 沒有 endok，也不會再跳一次
 await p.evaluate(()=>sessionStorage.clear());await p.reload();await W(500);await T(`db.currentId='${id}';view='setup';ui.page='play';render();''`);await W(1300);
 ok('3 換一台（沒有本機的確定紀錄）重新打開：不再跳「本局結束」',await p.locator('.sheet.setend').count()===0);
 ok('3 換一台也是同一個倒數',/局間休息 (3:00|2:5\d)/.test(await bar()),await bar());
 // 復原決勝分
 await T(`ui.page='play';render();''`);await W(200);
 const ub=p.locator('[data-act=undo]').first();await ub.click();await W(400);
 const u=await T(`var m=db.matches[0],s=reduce(m.events);JSON.stringify({sc:s.sets[1].score,win:setWinner(s),en:s.info.en1||'',ok:s.sets[1].okAt||null,brk:brkOf(s)})`).then(JSON.parse);
 ok('4 確定後復原決勝分：結束時間清掉、沒有起算點、倒數消失',!u.win&&!u.en&&!u.ok&&!u.brk,u);
 ok('4 上方不再有局間倒數',!/局間/.test(await bar()),await bar());
 // 重新得到決勝分，再確定一次：重新起算
 await T(`dispatch('POINT',{set:1,team:'t1'});ui.page='play';render();''`);await W(1300);
 ok('5 重新得分：又跳出「第 1 局結束」',await p.locator('.sheet.setend').count()===1);
 await p.click('.sheet.setend [data-act=endok]');await W(400);
 const at2=await T(`var s=reduce(db.matches[0].events);s.sets[1].okAt`);
 ok('5 再按確定：用新的時間起算',!!at2&&at2!==ev.at,[ev.at,at2]);
 // 下一局（舊的 SET_ENDED、SET_ADVANCED），倒數不重來
 const dl1=await T(`brkDl(brkOf(reduce(db.matches[0].events)))`);
 const nx=p.locator('[data-act=endset]');if(await nx.count()){await nx.first().click();await W(500)}
 const af=await T(`var s=reduce(db.matches[0].events);JSON.stringify({setNo:s.setNo,dl:brkOf(s)&&brkDl(brkOf(s)),page:ui.page})`).then(JSON.parse);
 ok('6 按「下一局」：進第 2 局陣容，倒數照同一個時間，不延後、不重設',af.setNo===2&&af.dl===dl1,[af,dl1]);
 ok('6 陣容頁上方仍有局間倒數',/局間休息/.test(await bar()),await bar());
 // 開始第 2 局（還沒發球）：倒數不消失
 await T(`dispatch('SET_STARTED',{set:2});ui.page='play';render();''`);await W(1200);
 ok('7 開始第 2 局、還沒發球：倒數還在',/局間休息/.test(await bar()),await bar());
 // 時間到：停在「局間時間到」
 await T(`var m=db.matches[0];m.events.forEach(function(e){if(e.type==='INFO_SET'&&e.data.field==='en1')e.at=new Date(Date.now()-200000).toISOString()});render();''`);await W(1200);
 t=await bar();ok('8 超過 3 分鐘：停在「局間時間到」，不顯示超過幾秒',/局間時間到/.test(t)&&!/[+-]\d|超過/.test(t),t);
 await W(1100);ok('8 一秒後還是「局間時間到」',/局間時間到/.test(await bar()),await bar());
 const evN=await T(`db.matches[0].events.length`);
 // 第一次發球：倒數消失，而且倒數本身沒寫任何資料
 await T(`dispatch('SERVE',{set:2});render();''`);await W(1200);
 ok('9 第 2 局第一次發球：倒數消失',!/局間/.test(await bar()),await bar());
 ok('9 倒數時間到不會自動寫資料（只多了這一筆發球）',await T(`db.matches[0].events.length`)===evN+1);
 // 決定整場勝負的那一局：不顯示
 const dec=await T(`var s=reduce(db.matches[0].events);s.sets[1].winner='t1';s.sets[2].score={t1:25,t2:20};s.sets[2].okAt=new Date().toISOString();JSON.stringify({w:setWinner(s),brk:brkOf(s)})`).then(JSON.parse);
 ok('10 決定整場勝負的那一局確定後：沒有局間倒數',dec.w==='t1'&&dec.brk===null,dec);
 // 觀看端（二裁）
 const wv=await T(`var s=reduce(db.matches[0].events.filter(function(e){return e.type!=='SERVE'||e.data.set!==2}));wt={code:'ZZ2345',state:'ok',s:s,list:[]};var h1=wBrk(s,false),h2=watchBoard(s);var k=h1.match(/data-v="([^"]+)"/)[1];wtBrkHide[k]=1;var h3=wBrk(s,false),h4=wBrk(s,true);wt=null;JSON.stringify({h1:/data-cd/.test(h1)&&/wbrkx/.test(h1),h2:/wbrkbar/.test(h2),h3:h3,h4:h4})`).then(JSON.parse);
 ok('11 觀看端：開始第 2 局、還沒發球，球場上方還看得到局間倒數（不會消失）',wv.h1&&wv.h2,wv);
 ok('11 觀看端按「只關這台」：這台不顯示',wv.h3===''&&wv.h4==='',wv);
 ok('11 只關這台不寫資料、不影響記錄台',/局間/.test(await bar())===false&&await T(`db.matches[0].events.length`)===evN+1);
 ok('無頁面錯誤',errs.length===0,errs);
 await p.screenshot({path:path.join(OUT,'scorer.png')});await c.close();
 // 舊資料（舊流程：確定沒有寫入、按下一局才有 SET_ENDED）：照舊從 SET_ENDED 起算，不壞
 ({c,p,errs,T}=await open(b,{matches:[C(sim)],cups:[]}));
 const old=await T(`var s=reduce(db.matches[0].events);JSON.stringify({ok:s.sets[1].okAt||null,brk:brkOf(s),end:s.sets[1].endAt})`).then(JSON.parse);
 ok('12 舊資料：沒有起算點時用 SET_ENDED 的時間（和以前一樣）',old.ok===null&&old.brk&&old.brk.at===old.end,old);
 ok('12 舊資料無頁面錯誤',errs.length===0,errs);await c.close();
 console.log('interval-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
