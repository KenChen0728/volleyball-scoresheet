// 12/12 ChatGPT 審查 #7653267115：A2-5（舊的授權總開關不能蓋掉新的）、B2-5（開始分享中途停止）、相關時序（全部虛構，假 Firebase）
// 用法：node import-p0d.js <hook.html> <backup.json> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta';
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));const C=o=>JSON.parse(JSON.stringify(o));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const FAKE=`window.__pend=[];window.__hold={};window.__log=[];window.__connFirst=true;
 window.__VB_LICDB='https://lic.fake.test';
 window.__fq=[];window.fetch=function(u,o){return new Promise(function(res){window.__fq.push({u:u,m:(o&&o.method)||'GET',res:res})})};
 function req(k,p,v){window.__log.push(k+' '+p);if(window.__hold[k])return new Promise(function(res,rej){window.__pend.push({k:k,p:p,res:res,rej:rej})});return Promise.resolve(k==='get'?null:undefined)}
 window.__go=function(i,good,v){var q=window.__pend[i];if(good)q.res(v);else q.rej(v||new Error('x'))};
 window.__VB_FB={uid:'me',set:function(p,v){return req('set',p,v)},update:function(p,v){return req('update',p,v)},remove:function(p){return req('remove',p)},get:function(p){return req('get',p)},
  on:function(){return function(){}},onConn:function(cb){if(window.__connFirst)cb(false);else setTimeout(function(){cb(true)},5)},onDrop:function(){return Promise.resolve()},offDrop:function(){return Promise.resolve()},onOffset:function(cb){cb(0)},ts:function(){return 1}};`;
async function open(b,local,init){const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());await c.addInitScript(FAKE+(init||''));const p=await c.newPage();
  await p.goto('file://'+HOOK);if(local){await p.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,local]);await p.reload()}await p.waitForTimeout(500);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count())await a.first().click();
  return {c,p,T:s=>p.evaluate(s=>__T(s),s)}}
const LOG=p=>p.evaluate(()=>window.__log.slice());
(async()=>{const b=await chromium.launch();
 const base=C(sim);base.events=base.events.slice(0,88);const id=base.id;

 // ---------- A2-5：比較舊的總開關設定不能蓋掉新的 ----------
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});
  await T("lic.cfg={on:true,rev:['r1'],dv:[],at:3};licInfo=null;licCheck=function(){return Promise.resolve({at:2,on:false,rev:[],dv:[]})};''");
  await p.evaluate(()=>window.__fq=[]);await T("licSync();''");await p.evaluate(()=>window.__fq.forEach(q=>q.res({ok:true,json:()=>Promise.resolve({d:'x',s:'y'})})));await p.waitForTimeout(150);
  const st=await T("({at:lic.cfg.at,on:lic.cfg.on,rev:lic.cfg.rev})");
  ok('A2-5 沒有停止：簽章正確但比較舊（at=2）的設定，不會蓋掉手上的新設定（at=3、開、撤銷名單）',st.at===3&&st.on===true&&st.rev[0]==='r1',st);
  // 兩個請求交錯：新的（at=5）先回來、舊的（at=4）後回來
  await T("var seq=[{at:5,on:false,rev:['r9'],dv:[]},{at:4,on:true,rev:[],dv:[]}],k=0;licCheck=function(){return Promise.resolve(seq[k++])};''");
  await p.evaluate(()=>window.__fq=[]);await T("licSync();licSync();''");
  await p.evaluate(()=>{window.__fq[0].res({ok:true,json:()=>Promise.resolve({d:'x',s:'y'})})});await p.waitForTimeout(80);
  await p.evaluate(()=>{window.__fq[1].res({ok:true,json:()=>Promise.resolve({d:'x',s:'y'})})});await p.waitForTimeout(120);
  const st2=await T("({at:lic.cfg.at,on:lic.cfg.on,rev:lic.cfg.rev})");
  ok('A2-5 兩個請求交錯（新的先回、舊的後回）：結果是新的（at=5、關、撤銷 r9）',st2.at===5&&st2.on===false&&st2.rev[0]==='r9',st2);
  await T("licCheck=function(){return Promise.resolve({at:6,on:true,rev:[],dv:[]})};''");await p.evaluate(()=>window.__fq=[]);await T("licSync();''");
  await p.evaluate(()=>window.__fq.forEach(q=>q.res({ok:true,json:()=>Promise.resolve({d:'x',s:'y'})})));await p.waitForTimeout(120);
  ok('A2-5 對照：比較新的設定照常採用',(await T("lic.cfg.at"))===6);await c.close()}

 // ---------- 剛連線 4 秒判斷：停止後不改連線狀態 ----------
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]});await T("fbLoad();''");await p.waitForTimeout(100);
  const c0=await T("sy.conn");await T("impUnsure=true;''");await p.waitForTimeout(4300);
  ok('onConn 的 4 秒判斷在停止後不改 sy.conn',c0===null&&(await T("sy.conn"))===null,{c0,c1:await T("sy.conn")});await c.close()}

 // ---------- B2-5：開始分享中途停止、換代碼、被接手 ----------
 const changes=[['停止分享','syncStop();'],['停止後立刻開新分享（新代碼）',"syncStop();share={code:'NEWAAA',made:true,mid:null,day:syncDay()};"],['同代碼換成新的分享物件（ABA）',"share=Object.assign({},share);"],['被接手（lost）','share.lost=true;']];
 for(const [name,chg] of changes){
  let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("__hold.get=true;syncStart(null);''");await p.waitForTimeout(60);const code=await T("share.code");
  await T(chg+"''");const s0=await T("JSON.stringify(share)"),l0=(await LOG(p)).length;
  await p.evaluate(()=>window.__go(window.__pend.length-1,true,null));await p.waitForTimeout(150);
  const lg=(await LOG(p)).slice(l0),s1=await T("JSON.stringify(share)");
  ok('B2-5 開始分享（owner 讀取中）'+name+'：之後不送 update、不改分享、解除鎖',!lg.some(x=>x.startsWith('update m/'+code))&&s0===s1&&(await T("Object.keys(sy.ops).length"))===0,{lg,s0,s1});await c.close()}
 {// 失敗之後也不重試
  let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("__hold.get=true;syncStart(null);''");await p.waitForTimeout(60);await T("syncStop();''");const n0=await p.evaluate(()=>window.__pend.length),l0=(await LOG(p)).length;
  await p.evaluate(()=>window.__go(window.__pend.length-1,false));await p.waitForTimeout(150);
  ok('B2-5 開始分享失敗回來時已經停止分享：不重試',(await p.evaluate(()=>window.__pend.length))===n0&&(await LOG(p)).length===l0&&(await T("share"))===null);await c.close()}
 {// fbLoad 階段就停止：連 owner 都不讀
  let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");
  await T("syncStart(null);syncStop();''");await p.waitForTimeout(200);
  ok('B2-5 Firebase 還沒載入完就停止分享：不讀 owner、不寫',!(await LOG(p)).some(x=>/^(get|update) m\//.test(x)),await LOG(p));await c.close()}
 {// 對照：沒有變動時照常建立
  let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("syncStart(null);''");await p.waitForTimeout(200);
  ok('B2-5 對照：沒有變動時照常建立分享（made）',await T("!!(share&&share.made)")&&(await LOG(p)).some(x=>x.startsWith('update m/')));await c.close()}

 // ---------- 傳送失敗的重試、接手、收回：只針對同一次，不重複送 ----------
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("share={code:'OLDAAA',made:true,mid:'"+id+"',day:syncDay()};__hold.get=true;syncFail(db.matches[0],{code:'PERMISSION_DENIED'});''");
  await T("share={code:'NEWBBB',made:true,mid:null,day:syncDay()};''");const s0=await T("JSON.stringify(share)"),l0=(await LOG(p)).length;
  await p.evaluate(()=>window.__go(window.__pend.length-1,true,null));await p.waitForTimeout(150);
  ok('syncFail：owner 讀取中換了分享，回來後不重開分享、不改新的分享',s0===await T("JSON.stringify(share)")&&(await LOG(p)).length===l0);await c.close()}
 {let {c,p,T}=await open(b,{matches:[],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("wt={code:'ABCDEF',state:'ok',list:"+JSON.stringify(base.events)+"};view='watch';__hold.update=true;takeGo();takeGo();''");
  const nUp=(await LOG(p)).filter(x=>x==='update m/ABCDEF').length;
  await T("wt={code:'ABCDEF',state:'ok',list:"+JSON.stringify(base.events)+"};''");await p.evaluate(()=>window.__go(window.__pend.length-1,true));await p.waitForTimeout(150);
  ok('接手：連按兩次只送一次；回來時已經是新的觀看（同代碼）就不接手',nUp===1&&(await T("db.matches.length"))===0&&(await T("view"))==='watch'&&!(await T("share")),{nUp});await c.close()}
 {let {c,p,T}=await open(b,{matches:[C(base)],cups:[]},"window.__connFirst=false;");await T("fbLoad();''");await p.waitForTimeout(80);
  await T("share={code:'ABCDEF',made:true,lost:true,mid:'"+id+"',day:syncDay()};sy.conn=true;var xx={};__hold.get=true;syncReclaim(xx);syncReclaim(xx);''");
  ok('收回：連按兩次只讀一次雲端',(await LOG(p)).filter(x=>x==='get m/ABCDEF').length===1);await c.close()}

 console.log('import-p0d',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
