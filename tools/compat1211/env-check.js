// 12/12 連線環境檢查：同一份測試版放在不同網址，確認連到哪個 Firebase（全部用假的 Firebase SDK，不連任何真的伺服器）
// 用法：node env-check.js <hook.html> <輸出資料夾>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
// PRIV：tools/build-private.py 做出來、再加 __T 的私人產物
const [HOOK,OUT,PRIV]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const html=fs.readFileSync(HOOK,'utf8');
const PROD='volleyball-scoresheet-71eb3',TEST='volleyball-scoresheet-test',PREVIEW='vb-preview-check.vercel.app';
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
// 假的 Firebase SDK：記下 initializeApp 拿到的設定，其他動作都不連線
const STUB={
 'firebase-app.js':'export function initializeApp(c){window.__initCfg=c;return {c}}',
 'firebase-auth.js':'export function getAuth(a){return {a}};export function signInAnonymously(){return Promise.resolve({user:{uid:"stub-uid"}})}',
 'firebase-database.js':'export function getDatabase(a){return {a}};export function ref(d,p){return {p}};export function set(){return Promise.resolve()};export function update(){return Promise.resolve()};export function remove(){return Promise.resolve()};export function get(){return Promise.resolve({val:()=>null})};export function onValue(r,cb){setTimeout(()=>cb({val:()=>r.p===".info/connected"?true:null}),10);return ()=>{}};export function onDisconnect(){return {update:()=>Promise.resolve(),cancel:()=>Promise.resolve()}};export function serverTimestamp(){return 0}'
};
async function run(b,name,url,page){
  const c=await b.newContext();const reqs=[];const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await c.route('**/*',r=>{const u=r.request().url();reqs.push(u);
    if(u===url)return r.fulfill({status:200,contentType:'text/html',body:page});
    const m=u.match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z]+\.js)$/);if(m&&STUB[m[1]])return r.fulfill({status:200,contentType:'text/javascript',body:STUB[m[1]]});
    return r.abort()});
  await p.goto(url);await p.waitForTimeout(800);
  const env=await p.evaluate(()=>__T('({name:VB_ENV_NAME,ok:!!VB_ENV,db:FB_CFG&&FB_CFG.databaseURL||"",lic:licDB(),pub:LIC_PUB&&LIC_PUB.x||""})'));
  await p.evaluate(()=>__T("syncStart(null);''"));await p.waitForTimeout(800);
  const after=await p.evaluate(()=>({init:window.__initCfg||null,err:__T('fbErr')}));
  const label=await p.evaluate(()=>!!document.querySelector('.private-label')),title=await p.title();
  const hosts=[...new Set(reqs.map(u=>{try{return new URL(u).host}catch(e){return u}}))];
  await c.close();return {name,env,after,hosts,reqs,errs,label,title};
}
(async()=>{const b=await chromium.launch();
 const R=[];
 // 1 正式網址（公開測試版）：和以前一樣連正式專案
 let r=await run(b,'prod','https://kenchen0728.github.io/volleyball-scoresheet/beta/',html);R.push(r);
 ok('正式網址：環境 prod、授權讀正式資料庫',r.env.name==='prod'&&r.env.ok&&r.env.db.includes(PROD)&&r.env.lic.includes(PROD),r.env);
 ok('正式網址：Firebase 初始化用正式設定',r.after.init&&r.after.init.projectId===PROD,r.after);
 ok('正式網址：沒有連到測試專案',!r.hosts.some(h=>h.includes(TEST)),r.hosts);
 ok('正式網址：沒有私人測試版標籤',!r.label);
 // 2 預覽網址（已加入白名單）：只連測試專案
 const prevHtml=html.replace(/var VB_TEST_HOSTS=\[[^\]]*\];/,'var VB_TEST_HOSTS=["'+PREVIEW+'"];');
 r=await run(b,'preview','https://'+PREVIEW+'/app/',prevHtml);R.push(r);
 ok('預覽網址：環境 test、授權讀測試資料庫',r.env.name==='test'&&r.env.ok&&r.env.db.includes(TEST)&&r.env.lic.includes(TEST),r.env);
 ok('預覽網址：Firebase 初始化用測試設定',r.after.init&&r.after.init.projectId===TEST&&r.after.init.databaseURL.includes(TEST),r.after);
 ok('預覽網址：一筆也沒有連到正式專案',!r.reqs.some(u=>u.includes(PROD)),r.reqs.filter(u=>u.includes(PROD)));
 ok('預覽網址：授權公開鑰匙是測試的那把',r.env.pub&&r.env.pub!=='HUuQlxPdwa7uSMreOcJX32XLKOfRohLH5bAqh5_2zXA',r.env.pub);
 ok('預覽網址：有讀測試庫的授權設定',r.reqs.some(u=>u.includes(TEST)&&u.endsWith('/lic/cfg.json')),r.reqs);
 // 3 不認得的網址（預覽網址還沒加入白名單也算）：不連線
 r=await run(b,'unknown','https://'+PREVIEW+'/app/',html);R.push(r);
 ok('不認得的網址：沒有環境、沒有授權資料庫',r.env.name===''&&!r.env.ok&&r.env.lic==='',r.env);
 ok('不認得的網址：不載入 Firebase、不初始化',!r.after.init&&r.after.err==='noenv'&&!r.reqs.some(u=>/gstatic|firebasedatabase|firebaseio|googleapis/.test(u)),{a:r.after,q:r.reqs});
 // 4 測試設定缺欄位：不退回正式
 const broken=prevHtml.replace("databaseURL:'https://volleyball-scoresheet-test-default-rtdb.asia-southeast1.firebasedatabase.app'","databaseURL:''");
 r=await run(b,'broken','https://'+PREVIEW+'/app/',broken);R.push(r);
 ok('測試設定缺 databaseURL：不連線、不退回正式',!r.env.ok&&!r.after.init&&!r.reqs.some(u=>u.includes(PROD)),{e:r.env,q:r.reqs});
 // 4b 真正的預覽網域（白名單裡寫死的那個）：測試環境；每次部署的長網址不算
 r=await run(b,'real-preview','https://volleyball-scoresheet-preview-deplo.vercel.app/app/',html);R.push(r);
 ok('真正的預覽網域：測試環境、沒有連到正式',r.env.name==='test'&&r.env.ok&&r.after.init&&r.after.init.projectId===TEST&&!r.reqs.some(u=>u.includes(PROD)),{e:r.env,q:r.reqs.filter(u=>u.includes(PROD))});
 r=await run(b,'deploy-url','https://volleyball-scoresheet-preview-deployment-check-14e9xictj.vercel.app/app/',html);R.push(r);
 ok('每次部署的長網址：不連線',r.env.name===''&&!r.after.init&&!r.reqs.some(u=>/firebasedatabase|gstatic/.test(u)),{e:r.env,q:r.reqs});
 // 5 本機 file://（自動測試）：測試環境
 r=await run(b,'local','http://127.0.0.1:9/beta/',html);R.push(r);
 ok('本機 127.0.0.1：不自動連雲端（測試要明確指定）',r.env.name===''&&!r.after.init&&!r.reqs.some(u=>/gstatic|firebasedatabase/.test(u)),{e:r.env,q:r.reqs});
 ok('公開版沒有私人測試版標籤',!r.label,r.label);
 // 6 私人產物：沒有正式設定；預覽網域連測試；就算放到正式網域也不連
 if(PRIV){const ph=fs.readFileSync(PRIV,'utf8');
  ok('私人產物裡沒有正式專案字串、正式鑰匙',!/71eb3|HUuQlxPdwa7uSMreOcJX32XLKOfRohLH5bAqh5_2zXA|806475506419/.test(ph));
  r=await run(b,'private-preview','https://volleyball-scoresheet-preview-deplo.vercel.app/app/',ph);R.push(r);
  ok('私人產物在預覽網域：連測試、0 筆正式請求、有標籤',r.env.name==='test'&&r.after.init&&r.after.init.projectId===TEST&&!r.reqs.some(u=>u.includes(PROD))&&r.label,{e:r.env,l:r.label});
  ok('私人產物：瀏覽器標題',r.title==='排球電子記錄表｜私人測試版',r.title);
  r=await run(b,'private-on-prod-host','https://kenchen0728.github.io/volleyball-scoresheet/beta/',ph);R.push(r);
  ok('私人產物放到正式網域：不連線（沒有正式設定可用）',!r.env.ok&&!r.after.init&&!r.reqs.some(u=>/firebasedatabase|gstatic/.test(u))&&r.label,{e:r.env,q:r.reqs});
 }
 ok('每個網址都沒有畫面錯誤',R.every(x=>!x.errs.length),R.map(x=>[x.name,x.errs]));
 fs.writeFileSync(path.join(OUT,'env-check.json'),JSON.stringify(R.map(x=>({name:x.name,env:x.env,init:x.after.init&&{projectId:x.after.init.projectId,databaseURL:x.after.init.databaseURL},fbErr:x.after.err,hosts:x.hosts})),null,1));
 console.log('env-check',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exitCode=1});
