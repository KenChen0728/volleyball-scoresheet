// 12/13 使用者情境：被接手後沒收回，比賽在別台打完；這台能不能結束（A 收回記錄、B 匯入別台備份）。全部虛構，假後端，不連網
// 用法：先在 hook 所在資料夾開 http server；node takeover-finish-1213.js http://localhost:<port>/beta/index.html <輸出資料夾>
// 用假的後端（window.__VB_FB，存在 localStorage 的 __fakefb，同網域的分頁共用）模擬 Firebase：
// 寫完後 o 要是自己（跟 tools/firebase-rules.json 一樣，11/15 起知道代碼就能接手）、斷線時寫入先排隊、斷線時 onDisconnect 把 on 改成 false。
// 要先在專案根目錄開 python3 -m http.server 8781；node tools/t1114-sync.js [網址]
const {chromium}=require('playwright');const flow=require('../flow.js');const path=require('path');const fs=require('fs');
const URL=process.argv[2]||'http://localhost:8781/beta/index.html',KEY='nanshe-scoresheet-beta';
const SHOT=process.env.SHOT||'';
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;if(process.env.VERBOSE)console.log('ok',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const W=ms=>new Promise(r=>setTimeout(r,ms));
// 假後端：雲端資料放在這支測試程式裡（T），每台「裝置」是各自的瀏覽器 context，透過 __hub 讀寫，跟真的兩台手機一樣不共用 localStorage
let T={};const PAGES=new Set();let NO_T=false; // NO_T：模擬 11/15 版規則（沒有 11/16 的 s、w、b）
const KEYS=['o','n','u','on','t','ev','s','w','b'],keyOk=k=>{const top=k.split('/')[0];return KEYS.includes(top)&&!(NO_T&&['s','w','b'].includes(top))};
const at=(t,p)=>p.split('/').reduce((o,k)=>o&&typeof o==='object'&&o[k]!==undefined?o[k]:null,t);
const setAt=(t,p,v)=>{const ks=p.split('/');let o=t;for(let i=0;i<ks.length-1;i++){if(!o[ks[i]]||typeof o[ks[i]]!=='object')o[ks[i]]={};o=o[ks[i]]}if(v===null)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=v};
const ts=v=>{if(v&&typeof v==='object'){if(v['.sv'])return Date.now();const o={};for(const k in v)o[k]=ts(v[k]);return o}return v};
const node=p=>at(T,p.split('/').slice(0,2).join('/'));
const owner=p=>{const c=node(p);return c?c.o:null};
const banned=(p,uid)=>{const c=node(p);return !!(c&&c.b&&c.b[uid])};
const fireAll=async()=>{for(const pg of PAGES)await pg.evaluate(()=>window.__fakeFire&&window.__fakeFire()).catch(()=>{})};
const HUB=async(src,op,uid,p,v)=>{
  const parts=p.split('/');
  // 讀：被移除的裝置讀不到（11/16 規則）
  if(op==='get')return parts[0]==='m'&&parts.length>=2&&banned(p,uid)?'DENY':JSON.stringify(at(T,p));
  const o=owner(p),isBan=banned(p,uid);
  // m/代碼/w/自己：觀看的裝置登記自己；被移除的、代碼不存在的不行
  if(parts.length>=4&&parts[2]==='w'&&!(op==='update'&&'o' in (v||{}))){
    if(NO_T||parts[3]!==uid||isBan||!node(p))return op==='drop'?'OK':'DENY';
    if(op==='set')setAt(T,p,ts(v));else if(op==='update'){for(const k in v)setAt(T,p+'/'+k,ts(v[k]))}
    else if(op==='remove')setAt(T,p,null);else if(op==='drop'){const cur=at(T,p);if(cur)for(const k in v)cur[k]=v[k]}
    setTimeout(fireAll,5);return 'OK'}
  // 11/15 規則：寫完之後 o 是自己就可以寫（知道代碼就能接手）；刪掉只有 o 本人能刪；11/16 起被移除的不能寫
  if(op==='set'){v=ts(v);if(isBan)return 'DENY';if(v===null?(o&&o!==uid):!(v&&v.o===uid))return 'DENY';if(v&&parts.length===2&&!Object.keys(v).every(keyOk))return 'DENY';setAt(T,p,v)}
  else if(op==='update'){if(isBan)return 'DENY';const no='o' in v?v.o:o;if(!no||no!==uid)return 'DENY';if(!Object.keys(v).every(keyOk))return 'DENY';for(const k in v)setAt(T,p+'/'+k,ts(v[k]))}
  else if(op==='remove'){if(o&&o!==uid)return 'DENY';setAt(T,p,null)}
  else if(op==='drop'){const cur=at(T,p);if(cur)for(const k in v)cur[k]=v[k]}
  setTimeout(fireAll,5);return 'OK'};
const FAKE=`window.__anim=0;(function(){var a=Element.prototype.animate;if(a)Element.prototype.animate=function(){if(this.closest&&this.closest('.pcourt'))window.__anim++;return a.apply(this,arguments)}})();
window.__VB_FB=(function(){
 var uid=sessionStorage.__fakeuid||('u'+Math.random().toString(36).slice(2,9));sessionStorage.__fakeuid=uid;
 var conns=[],subs=[],off=false,queue=[],drops=[];
 function hub(op,p,v){return window.__hub(op,uid,p,v)}
 function deny(){var e=new Error('PERMISSION_DENIED: Permission denied');e.code='PERMISSION_DENIED';return e}
 window.__fakeFire=function(){if(off)return;subs.forEach(function(s){if(s.denied)return;hub('get',s.p).then(function(v){if(v==='DENY'){s.denied=true;if(s.bad)s.bad(deny());return}if(v!==s.last){s.last=v;s.cb(JSON.parse(v))}})})};
 function run(op,p,v){return new Promise(function(ok,bad){var go=function(){hub(op,p,v).then(function(r){r==='DENY'?bad(deny()):ok()})};if(off)queue.push(go);else setTimeout(go,30)})}
 window.__fakeNet=function(on){off=!on;
   if(!on){drops.forEach(function(d){hub('drop',d.p,d.v)});drops=[]}
   conns.forEach(function(cb){cb(on)});
   if(on){var q=queue;queue=[];q.forEach(function(f){f()});subs.forEach(function(s){s.last=undefined});window.__fakeFire()}};
 return {uid:uid,
  set:function(p,v){return run('set',p,v)},update:function(p,v){return run('update',p,v)},remove:function(p){return run('remove',p)},
  get:function(p){return new Promise(function(ok,bad){var go=function(){hub('get',p).then(function(v){v==='DENY'?bad(deny()):ok(JSON.parse(v))})};if(off)queue.push(go);else setTimeout(go,30)})},
  on:function(p,cb,bad){var s={p:p,cb:cb,bad:bad};subs.push(s);setTimeout(window.__fakeFire,20);return function(){subs=subs.filter(function(x){return x!==s})}},
  onConn:function(cb){conns.push(cb);setTimeout(function(){cb(!off)},10);return function(){}},
  onDrop:function(p,v){drops.push({p:p,v:v});return Promise.resolve()},
  offDrop:function(p){drops=drops.filter(function(d){return d.p!==p});return Promise.resolve()},
  ts:function(){return {'.sv':'timestamp'}}};
})();`;

const OUT=process.argv[3]||'/tmp/takefin';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const errs=[];
const page=async(w=390,h=844,o={})=>{const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,acceptDownloads:true,...o});await ctx.exposeBinding('__hub',(src,...a)=>HUB(src,...a));await ctx.addInitScript(FAKE);
  const p=await ctx.newPage();PAGES.add(p);p.on('pageerror',x=>errs.push(x.message));p.on('close',()=>PAGES.delete(p));return p};
const ab=async p=>{const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}};
const watchVia=async(p,c,ms=800)=>{await p.goto(URL+'?watch='+c);await W(900);await ab(p);await p.locator('.wrow [data-act=watchrecent][data-v="'+c+'"]').click();await W(ms)};
const pt=async(P,k)=>{if(await P.locator('[data-act=serve]').count()){await P.click('[data-act=serve]');await W(450)}await P.click(`[data-act=point][data-team=${k}]`);await W(650)};
const st=p=>p.evaluate(()=>__T(`var m=db.matches.filter(function(x){return x.id===(share&&share.mid)||x.id===db.currentId})[0]||db.matches[0],s=reduce(m.events),g=splitMatches();JSON.stringify({id:m.id,n:m.events.length,over:matchOver(s),sets:setsText(s),live:g.live.map(function(x){return x.m.id}),names:m.events.filter(function(e){return e.type==='PLAYER_NAME_SET'}).length})`)).then(JSON.parse);
// 記錄台 R：開賽、加一個只在本機的姓名（雲端不會有）、記兩分、開分享
const R=await page();await R.goto(URL);await R.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await R.reload();await W(350);await ab(R);
await flow.start(R,{serve:'t1'});await W(300);
await R.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K)),m=d.matches.find(x=>x.id===d.currentId);
  m.events.push({id:'xname',matchId:m.id,seq:m.events.length+1,at:new Date().toISOString(),device:'t',type:'PLAYER_NAME_SET',data:{team:'t1',no:3,name:'林小華測試'}});localStorage.setItem(K,JSON.stringify(d))},KEY);
await R.reload();await W(400);await ab(R);await pt(R,'t1');await pt(R,'t2');
await R.click('[data-act=sheet][data-v=more]');await W(250);await R.click('.sheet [data-act=syncopen]');await W(250);await R.click('[data-act=syncstart]');await W(900);
const code=(await R.locator('.synccode b').innerText()).replace(/\s/g,'');await R.click('.sheet [data-act=close]');await W(200);
// R 斷線，X 接手
const X=await page(360,640);await watchVia(X,code);
await R.evaluate(()=>__fakeNet(false));await W(500);
await X.click('[data-act=wtake]');await W(200);await X.click('[data-act=wtakego]');await W(900);
ok('X 接手後在記錄',await X.locator('[data-act=serve],[data-act=point]').count()>0);
// 把 R 這時的資料留一份（之後 B 情境用：R 一直沒連回來）
const rSnap=await R.evaluate(K=>localStorage.getItem(K),KEY);
// X 把整場打完（第 1、2 局都 25 分；照新流程：確定＝INFO_SET en、下一局＝SET_ENDED＋SET_ADVANCED）
await X.evaluate(()=>__T(`(function(){var m=current();function d(t,x){dispatch(t,x)}
  function play(n){var g=0;while(!setWinner(reduce(m.events))&&g++<80){d('SERVE',{set:n});d('POINT',{set:n,team:'t1'})}}
  play(1);d('INFO_SET',{field:'en1',value:'10:20'});d('SET_ENDED',{set:1,winner:'t1'});d('SET_ADVANCED',{blank:true});
  var lu=reduce(m.events).sets[1].lineups;['t1','t2'].forEach(function(k){lu[k].forEach(function(no,i){d('LINEUP_SET',{set:2,team:k,pos:i,no:no})});d('LINEUP_LOCKED',{set:2,team:k})});
  d('SET_STARTED',{set:2});play(2);d('INFO_SET',{field:'en2',value:'10:50'});d('SET_ENDED',{set:2,winner:'t1'});render();return ''})()`));
await W(1500);
const xs=await st(X);ok('X 這邊整場打完（2:0）',xs.over&&xs.sets==='2:0',xs);
ok('雲端也收到打完的紀錄（沒有姓名）',T.m[code]&&Object.keys(T.m[code].ev||{}).length>=xs.n-2&&!JSON.stringify(T).includes('林小華測試'),[T.m[code]&&Object.keys(T.m[code].ev||{}).length,xs.n]);
const rs0=await st(R);ok('R 斷線中：還是未完成、列在進行中（就是使用者說的卡住）',!rs0.over&&rs0.live.includes(rs0.id),rs0);

// A：R 連回來，按「收回記錄」→ 這台變成打完
await R.evaluate(()=>__fakeNet(true));await W(1300);
ok('A R 連回後問要不要收回',await R.locator('[data-act=syncback]').count()===1,(await R.locator('body').innerText()).slice(0,160));
await R.click('[data-act=syncback]');await W(1500);
const pk=R.locator('[data-act=syncpick]');if(await pk.count()){ok('A 有兩份不同時先問（不應發生：R 沒有多記）',false)}
const ra=await st(R);
ok('A 收回後 R 這場已打完（2:0），不再列在進行中',ra.over&&ra.sets==='2:0'&&!ra.live.includes(ra.id),ra);
ok('A 本機姓名還在',ra.names===1,ra);
await R.screenshot({path:path.join(OUT,'A-after-reclaim.png')});

// B：R 一直沒連回來，拿 X 的備份檔匯入
const xm=await X.evaluate(K=>{const d=JSON.parse(localStorage.getItem(K));return d.matches.find(x=>x.id===d.currentId)||d.matches[0]},KEY);
const f=path.join(OUT,'x-backup.json');fs.writeFileSync(f,JSON.stringify({app:'volleyball-scoresheet',version:1,matches:[xm],cups:[]}));
const R2=await page();await R2.goto(URL);await R2.evaluate(([K,v])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,v)},[KEY,rSnap]);
await R2.evaluate(()=>__fakeNet(false));await R2.reload();await W(500);await ab(R2);await R2.evaluate(()=>__fakeNet(false));
await R2.evaluate(()=>__T(`share=null;view='history';db.currentId=null;render();''`));await W(400);
await R2.setInputFiles('#import-file',f);await W(600);
const imx=await R2.locator('.impx').innerText().catch(()=>'');
ok('B 匯入 X 的備份：看得到這場（R 有姓名、X 有後面的紀錄，是分岔）',/分岔|可檢查差異|要你決定|不一樣/.test(imx),imx.slice(0,300));
await R2.screenshot({path:path.join(OUT,'B-import.png')});
// 照 v0.8d：查看 → 改用備份（補齊這台的資料）
const v=R2.locator('.impx [data-act=impview]');if(await v.count()){await v.first().click();await W(250)}
let chosen='';for(const opt of ['replacefill','replace']){const d=R2.locator('.impx [data-act=impch][data-v='+opt+']');if(await d.count()){await d.click();chosen=opt;await W(250);break}}
if(!chosen){const bo=R2.locator('.impx [data-act=impbackopt]');if(await bo.count()){await bo.click();await W(250);for(const opt of ['replacefill','replace']){const d=R2.locator('.impx [data-act=impch][data-v='+opt+']');if(await d.count()){await d.click();chosen=opt;await W(250);break}}}}
await R2.screenshot({path:path.join(OUT,'B-choose.png')});
const bk=R2.locator('.impx [data-act=impbk]');if(await bk.count()){const dlp=R2.waitForEvent('download',{timeout:5000}).catch(()=>null);await bk.click();const dl=await dlp;if(dl)await dl.path();await W(500);
  const ck=R2.locator('.impx [data-act=impbkok]');if(await ck.count()){await ck.click();await W(250)}}
ok('B 先存下這台原本的紀錄，才能確認（資料保護照舊）',await R2.locator('.impx [data-act=impconf]').isEnabled().catch(()=>false));
const cf=R2.locator('.impx [data-act=impconf]');if(await cf.count()){await cf.click();await W(800)}
await R2.screenshot({path:path.join(OUT,'B-plan.png')});const go=R2.locator('.impx [data-act=impgo]');ok('B 回到清單，按「確認匯入」才真的寫入',await go.count()===1);if(await go.count()){await go.click();await W(1000)}
const rb=await R2.evaluate(()=>__T(`var m=db.matches[0],s=reduce(m.events),g=splitMatches();JSON.stringify({n:m.events.length,over:matchOver(s),sets:setsText(s),live:g.live.length,names:m.events.filter(function(e){return e.type==='PLAYER_NAME_SET'}).length})`)).then(JSON.parse);
ok('B 選「改用備份檔＋補齊姓名」（建議選項）',chosen==='replacefill',chosen);
ok('B 這台本機的姓名補回來了',rb.names===1,rb);
ok('B 匯入後 R 這場已打完（2:0），不再列在進行中',rb.over&&rb.sets==='2:0'&&rb.live===0,rb);
console.log('B 選項',chosen,'姓名',rb.names);
await R2.screenshot({path:path.join(OUT,'B-after.png')});
ok('無頁面錯誤',errs.length===0,errs);
console.log('takeover-finish',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
