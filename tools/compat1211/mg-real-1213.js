// 用法：node mg-real-1213.js <hook.html> <backup.json> <management.js> <management.css> <ui-kit.css> <輸出>（元件取自私人 design/ui-kit-1212）
// 12/13 Claude 交叉驗證：ChatGPT 管理元件（70ea90b）用正式程式的真 helper（f2f8dbd 測試副本）跑 fixture
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,MJS,MCSS,KCSS,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8'));let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
(async()=>{const b=await chromium.launch();
 for(const [tag,vp,dark] of [['390',{width:390,height:844},false],['390d',{width:390,height:844},true],['1024',{width:1024,height:768},false]]){
 const c=await b.newContext({viewport:vp,colorScheme:dark?'dark':'light'});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HOOK);await p.evaluate(([d])=>{localStorage.clear();localStorage.setItem('nanshe-scoresheet-beta',JSON.stringify(d))},[fix]);await p.reload();await p.waitForTimeout(600);
 await p.addScriptTag({content:fs.readFileSync(MJS,'utf8')});
 const r=await p.evaluate(([css1,css2,dark])=>__T(`(function(){var before=JSON.stringify(db),calls=[];
  var api={safeReduce:safeReduce,matchTitle:matchTitle,setsText:setsText,matchOver:matchOver,groupName:groupName,liveSched:liveSched,liveTeams:liveTeams,schedNos:schedNos,schedSort:schedSort,schedSide:schedSide,courtKey:courtKey,courtLbl:courtLbl,courtSort:courtSort,isPractice:licPrac};
  var act=liveRecs(),pol={allow:function(k){calls.push(k);return false},privateMode:true,theme:${dark?"'dark'":"'light'"},palette:'mist'};if(act.length<2)pol.activeId=act[0]||null;
  var vm=VBUIManagement.project(db,api,pol),h1=VBUIManagement.renderManagement(vm),cup=db.cups[0],h2=cup?VBUIManagement.renderFolder(vm,cup.id,{tab:'sched'}):'',h3=cup?VBUIManagement.renderFolder(vm,cup.id,{tab:'teams'}):'';
  var f=vm.folders[0]||{},res={same:JSON.stringify(db)===before,rec:vm.records.length,mat:db.matches.length,fol:vm.folders.length,cups:db.cups.length,
   rows:(f.rows||[]).length,sched:cup?liveSched(JSON.parse(JSON.stringify(cup))).length:0,ros:(f.rosters||[]).length,teams:cup?liveTeams(JSON.parse(JSON.stringify(cup))).length:0,
   issues:vm.issues,known:vm.known,canCreate:vm.canCreate,calls:calls.length,enabled:(h1+h2+h3).match(/<button(?![^>]*disabled)[^>]*data-vbui-action="open-record"/g)};
  document.body.innerHTML='<style>'+${JSON.stringify('')}+'</style>';var st=document.createElement('style');st.textContent=window.__css;document.head.appendChild(st);
  var d=document.createElement('div');d.innerHTML=h1+h2;document.body.appendChild(d);return JSON.stringify(res)})()`),[0,0,dark]).catch(e=>JSON.stringify({err:e.message}));
 const x=JSON.parse(r);
 if(tag==='390'){
  ok('真 helper：project 不改原資料（db 前後一字不差）',x.same,x);
  ok('真 helper：紀錄數＝比賽數',x.rec===x.mat,[x.rec,x.mat]);
  ok('真 helper：資料夾數＝cups',x.fol===x.cups,[x.fol,x.cups]);
  ok('真 helper：第一個資料夾賽程數＝liveSched',x.rows===x.sched,[x.rows,x.sched]);
  ok('真 helper：第一個資料夾名冊數＝liveTeams',x.ros===x.teams,[x.ros,x.teams]);
  ok('真 helper：fixture 有 4 場未完成時，工作階段未確認（known=false）',x.known===false,x.known);
  ok('allow 一律 false：不能新增資料夾、沒有可按的開啟紀錄',x.canCreate===false&&!x.enabled,x);
  ok('真 helper：沒有異常項目（fixture 是正常資料）',Array.isArray(x.issues)&&x.issues.length===0,x.issues);
 }
 await p.addStyleTag({content:fs.readFileSync(KCSS,'utf8')+fs.readFileSync(MCSS,'utf8')});await p.waitForTimeout(200);
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 const sel=await p.evaluate(()=>[...document.querySelectorAll('select')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}));
 ok(tag+' 篩選下拉夠寬看得到選項（寬≥100、高≥44，ChatGPT 042c12b 修正）',sel.length>=2&&sel.every(([w,h])=>w>=100&&h>=44),sel);
 ok(tag+' 管理首頁＋資料夾賽程：沒有左右溢出、無頁面錯誤',ov<=0&&errs.length===0,[ov,errs]);
 await p.screenshot({path:path.join(OUT,'mg-'+tag+'.png'),fullPage:true});await c.close()}
 console.log('mg-real',pass,'ok',fail,'fail');await b.close()})();
