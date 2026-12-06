// 12/7 南社盃回饋：總計等比賽結束、複賽載入名單、第一球改先發球、觀看端標舉球員、隊長格不畫圈
// node tools/t1207-fix.js [網址] （KEY=nanshe-scoresheet-v1 測正式版；DARK=1、VW/VH 可改）。資料用 mk-ranktest.js 的虛構隊名
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
let pass=0,fail=0;const ok=(n,c,x)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)))};
const tmp=path.join(os.tmpdir(),'rank-1207.json');execFileSync('node',[path.join(__dirname,'mk-ranktest.js'),tmp]);
const D=JSON.parse(fs.readFileSync(tmp,'utf8'));const cup=D.cups[0];
const grp={白鷺隊:'A組',黑鳶隊:'A組',藍鵲隊:'A組',綠繡眼隊:'A組',紅隼隊:'B組',黃鸝隊:'B組',灰鶴隊:'B組'};
cup.teams.forEach(t=>{if(grp[t.team.name])t.group=grp[t.team.name]});
const fu=cup.sched.find(x=>x.stage==='複賽');const id=n=>cup.teams.find(t=>t.team.name===n).id;fu.t1=id('白鷺隊');fu.t2=id('紅隼隊');
const full=D.matches.find(m=>m.events.filter(e=>e.type==='SET_ENDED').length===3);
const cut=(m,i)=>({...JSON.parse(JSON.stringify(m)),events:m.events.slice(0,i)});
const iEnd=full.events.findIndex(e=>e.type==='SET_ENDED'),iStart=full.events.findIndex(e=>e.type==='SET_STARTED');
(async()=>{const b=await chromium.launch();const U=process.argv[2]||'file:///tmp/claude-0/s/645157880588/scratchpad/beta-hook.html',K=process.env.KEY||'nanshe-scoresheet-beta';
const dark=+(process.env.DARK||0),VW=+(process.env.VW||390),VH=+(process.env.VH||844),tag=(K.indexOf('beta')>0?'b':'p')+dark+'-'+VW;
const c=await b.newContext({viewport:{width:VW,height:VH},colorScheme:dark?'dark':'light',hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const W=ms=>p.waitForTimeout(ms);
const fresh=async(d)=>{await p.goto(U);await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,d]);await p.reload();await W(900);const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click()};
const openM=async()=>{const r=p.locator('.rmain');if(await r.count()){await r.first().click();await W(800)}const h=p.locator('button',{hasText:'橫的也要記錄'});if(await h.count()){await h.first().click();await W(500)}};
const txt=async k=>(await p.locator('#rld-'+k).innerText()).trim();
// ── A 複賽（A 組 vs B 組）從賽程開賽：兩隊都載入得到
await fresh({matches:[],cups:[cup]});
await p.click('[data-act=history]');await W(400);await p.locator('[data-act=cupopen]').first().click();await W(500);
let so=p.locator(`[data-act=scopen][data-id="${fu.id}"]`);if(!await so.count())so=p.locator('[data-act=scopen]',{hasText:'第 8 場'});await so.first().click();await W(400);
await p.locator('[data-act=scgo]').first().click();await W(800);
if(!await p.locator('#rld-t1').count()){await p.locator('[data-act=page][data-v=roster]').first().click();await W(500)}
let t1=await txt('t1'),t2=await txt('t2');
ok('A 複賽兩隊都亮載入鈕',/^載入白鷺隊名單（8 人）$/.test(t1)&&/^載入紅隼隊名單（8 人）$/.test(t2),[t1,t2]);
ok('A 不同組的比賽不帶組別',await p.evaluate(()=>__T("reduce(current().events).info.group||''"))==='',await p.evaluate(()=>__T('reduce(current().events).info.group')));
await p.screenshot({path:`/tmp/w/f-A-${tag}.png`});
// 已經開好、組別被設成 A 的複賽（12/6 現場那種）
await p.evaluate(()=>__T("dispatch('INFO_SET',{field:'group',value:'A'});render()"));await W(300);t2=await txt('t2');
ok('A 舊的複賽（組別 A）也找得到 B 組',/^載入紅隼隊名單（8 人）$/.test(t2),t2);
await p.click('#rld-t2 [data-act=ldgo]');await W(400);ok('A 按了到挑球員',await p.locator('.ipkg .ipk').count()===8);await p.click('.sheet [data-act=close]').catch(()=>{});await W(300);
// 隊名對不上：按鈕能按、打開清單
await p.fill('#n-t2','不存在隊');await p.locator('#n-t2').blur();await W(400);t2=await txt('t2');
ok('B 對不上：寫「從清單選」而且能按',/找不到「不存在隊」，從清單選/.test(t2)&&await p.locator('#rld-t2 button').isEnabled(),t2);
await p.click('#rld-t2 button');await W(400);ok('B 打開載入清單',await p.locator('.sheet [data-act=import-pick]').count()>0);
const imp=await p.locator('.sheet').innerText();ok('B 清單有紅隼隊（B 組）',/紅隼隊/.test(imp),imp.slice(0,200));
await p.screenshot({path:`/tmp/w/f-B-${tag}.png`});
// ── C 總計：第 1 局剛結束（還沒按下一局）
const mMid=cut(full,iEnd);await fresh({matches:[mMid],currentId:mMid.id});
const r=await p.evaluate(()=>__T('(function(){var s=reduce(current().events),v=JSON.parse(JSON.stringify(s)),c=v.sets[v.setNo];c.ended=true;c.winner=setWinner(s);c.endAt=new Date().toISOString();return {over:matchOver(v),n:(ctRes(v).match(/<text/g)||[]).length,pp:ppResult(v)}})()'));
await p.goto('file:///tmp/claude-0/s/645157880588/scratchpad/old-hook.html');await p.evaluate(([d])=>{localStorage.clear();localStorage.setItem('nanshe-scoresheet-v1',JSON.stringify(d))},[{matches:[mMid],currentId:mMid.id}]);await p.reload();await W(700);
const r0=await p.evaluate(()=>__T('(function(){var s=reduce(current().events),v=JSON.parse(JSON.stringify(s)),c=v.sets[v.setNo];c.ended=true;c.winner=setWinner(s);c.endAt=new Date().toISOString();return (ctRes(v).match(/<text/g)||[]).length})()'));
ok('C 第 1 局完：協會表少了總計列和結束時間',!r.over&&r0-r.n>=8,[r0,r.n]);ok('C 簡易表寫「比賽結束才寫」',/比賽結束才寫/.test(r.pp));
await fresh({matches:[mMid],currentId:mMid.id});await openM();await p.screenshot({path:`/tmp/w/f-C-${tag}.png`,fullPage:false});
const rf=await (async()=>{await fresh({matches:[full],currentId:full.id});return p.evaluate(()=>__T('(function(){var s=reduce(current().events);return {over:matchOver(s),n:(ctRes(s).match(/<text/g)||[]).length}})()'))})();
await p.goto('file:///tmp/claude-0/s/645157880588/scratchpad/old-hook.html');await p.evaluate(([d])=>{localStorage.clear();localStorage.setItem('nanshe-scoresheet-v1',JSON.stringify(d))},[{matches:[full],currentId:full.id}]);await p.reload();await W(700);
const rf0=await p.evaluate(()=>__T('(function(){var s=reduce(current().events);return (ctRes(s).match(/<text/g)||[]).length})()'));
ok('C 比賽結束：總計照舊',rf.over&&rf.n===rf0,[rf.n,rf0]);
// ── D 第一球改先發球
const m0=cut(full,iStart+1);await fresh({matches:[m0],currentId:m0.id});await openM();
const sv0=await p.evaluate(()=>__T('reduce(current().events).sets[1].serve'));
await p.click('[data-act=serve]');await W(400);const tq=p.locator('.tfq');ok('D 0:0 按發球後有「改先發球」',await tq.count()===1&&await tq.isVisible());
await p.screenshot({path:`/tmp/w/f-D1-${tag}.png`});
const tqb=await tq.boundingBox(),sbb=await p.locator(await p.locator('.liveover').count()?'.liveover':'.sbs').first().boundingBox();ok('D 改先發球不擋得分鈕',tqb&&sbb&&tqb.y>=sbb.y+sbb.height-1,[tqb,sbb]);
const top=await p.evaluate(()=>{var e=document.querySelector('.tfq'),r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return x===e||e.contains(x)});ok('D 改先發球沒被蓋住',top);
await tq.click();await W(300);await p.screenshot({path:`/tmp/w/f-D2-${tag}.png`});
await p.click('.sheet [data-act=tfask][data-v=serve]');await W(300);await p.click('.sheet [data-act=tfdo]');await W(500);
const sv1=await p.evaluate(()=>__T('(function(){var c=reduce(current().events).sets[1];return [c.serve,c.live,c.score.t1+c.score.t2]})()'));ok('D 先發球換了、發球取消、比分 0',sv1[0]!==sv0&&sv1[1]===false&&sv1[2]===0,[sv0,sv1]);
await p.click('[data-act=sheet][data-v=more]');await W(400);ok('D 選單按鈕叫「挑邊・先發球」',/挑邊・先發球/.test(await p.locator('.sheet [data-act=tossfix]').innerText())&&await p.locator('.sheet [data-act=tossfix]').isEnabled());await p.click('.sheet [data-act=close]');await W(300);
await p.click('[data-act=serve]');await W(400);await p.locator('[data-act=point]').first().click();await W(500);await p.click('[data-act=serve]');await W(400);
ok('D 打過一球就不出現',await p.locator('.tfq').count()===0);await p.locator('[data-act=point]').first().click();await W(500);
// 隊長格不畫圈（記錄台）
ok('E 記錄台隊長格沒有圈',await p.locator('.capbox b.circ').count()===0);
// ── F 觀看端標舉球員（假的觀看狀態）
const mS=cut(full,iStart+12);await fresh({matches:[],cups:[]});
await p.evaluate(([ev])=>{window.__ev=ev;__T("wt={code:'TEST01',state:'ok',s:reduce(window.__ev),mid:window.__ev[0].matchId,u:Date.now(),on:true,list:window.__ev};view='watch';render()")},[mS.events]);await W(500);
ok('F 觀看：比分不能點（inert）',await p.locator('.wsc[inert]').count()===1&&await p.locator('.strips[inert]').count()===1);
const cell=p.locator('.pcourt [data-act=wpcell]:not(.isl)').first();const cno=(await cell.locator('b').first().innerText()).trim();
await cell.click();await W(300);ok('F 點了標出舉球員',await p.locator('.pcourt .pc.ist').count()===1,await p.locator('.wnote').innerText().catch(()=>''));
ok('F 提示寫只在本機',/本機標出/.test(await p.locator('.wnote').innerText()));
const ls=await p.evaluate(K=>localStorage.getItem(K+'-wset'),K);ok('F 存在本機',!!ls&&ls.indexOf(cno)>=0,ls);
await p.screenshot({path:`/tmp/w/f-F-${tag}.png`});
const ev0=await p.evaluate(()=>__T('wt.list.length'));ok('F 沒有改到記錄（事件數不變）',ev0===mS.events.length);
await p.locator('.pcourt .pc.ist').first().click();await W(300);ok('F 再點一次取消',await p.locator('.pcourt .pc.ist').count()===0);
ok('F 觀看隊長格沒有圈',await p.locator('.capbox b.circ').count()===0);
ok('沒有畫面錯誤',errs.length===0,errs);console.log('t1207-fix',tag,pass,'ok',fail,'fail');await b.close()})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
