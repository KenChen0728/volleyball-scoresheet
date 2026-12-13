// 12/13 私人版：大專聯賽記錄表「新版草稿」（ChatGPT uvl-paper.js）切換。預設目前版；切到新版用真實事件投影；出錯退回目前版
// 用法：node uvl-new-1213.js <私人版 hook> <backup.json> <輸出>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [HOOK,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
function draft(id){const d=C(sim);d.id=id;d.events=d.events.slice(0,d.events.findIndex(e=>e.type==='SET_STARTED')).map(e=>Object.assign({},e,{matchId:id}));return d}
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,400)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HOOK);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,{matches:[draft('r30'),draft('r31'),draft('r32'),draft('rold')],cups:[]}]);await p.reload();await W(600);
 const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
 const T=s=>p.evaluate(s=>__T(s),s),J=async s=>JSON.parse(await T(s));
 const H=`function d(t,x){dispatch(t,x)}function pl(n,win){var g=0;while(!setWinner(reduce(current().events))&&g++<90){d('SERVE',{set:n});d('POINT',{set:n,team:win})}}
  function fin(n,win){d('INFO_SET',{field:'en'+n,value:['19:24','19:52','20:21','20:50','21:08'][n-1]});d('SET_ENDED',{set:n,winner:win})}
  function nx(n){d('SET_ADVANCED',{});d('SET_STARTED',{set:n})}
  function nx5(L){d('SET_ADVANCED',{blank:true});d('TOSS_SET',{set:5,left:L,serve:L});var lu=reduce(current().events).sets[4].lineups;['t1','t2'].forEach(function(k){lu[k].forEach(function(no,i){d('LINEUP_SET',{set:5,team:k,pos:i,no:no})});d('LINEUP_LOCKED',{set:5,team:k})});d('SET_STARTED',{set:5})}
  function undo(){var l=lastUndoable(current());if(l)d('UNDO',{target:l.id});return l?l.type:''}`;
 async function play(id,wins){await T(`db.currentId='${id}';${H};d('INFO_SET',{field:'bestOf',value:'5'});d('SET_STARTED',{set:1});''`);
  const L=(await J("JSON.stringify(reduce(current().events).sets[1].left)"));const A=L,B=A==='t1'?'t2':'t1';
  for(let i=0;i<wins.length;i++){const n=i+1,w=wins[i]==='A'?A:B;if(n>1)await T(`${H};nx(${n});''`);await T(`${H};pl(${n},'${w}');fin(${n},'${w}');''`)}
  return {A,B}}
 let t=await play('r31','ABAA');
 let x=await J("var s=reduce(current().events);JSON.stringify({ok:uvlNewOk(),def:/uvl-printed/.test(xpItemSvg0(s,'all'))})");
 ok('N1 私人版有新版模組，預設仍是目前版',x.ok&&!x.def,x);
 await T("ui.sheet={type:'export'};view='setup';ui.page='play';render();''");await W(250);
 ok('N2 存檔分享頁有「目前版／新版草稿」切換',await p.locator('.sheet [data-act=uvlnew]').count()===2);
 await p.click('.sheet [data-act=uvlnew][data-v="1"]');await W(250);
 await p.screenshot({path:path.join(OUT,'N2-export.png')});
 x=await J("var s=reduce(current().events),v=xpItemSvg0(s,'all');JSON.stringify({n:UVL_NEW,p:/uvl-printed/.test(v),f:(v.match(/<g id=\"uvl-filled\">/g)||[]).length,len:v.length,err:uvlErr})");
 ok('N3 切到新版：整張表用新版底稿，有填寫層',x.n&&x.p&&x.f===1&&!x.err,x);
 x=await J("var v=xpItemSvg0(reduce(current().events),'all'),f=v.slice(v.indexOf('uvl-filled'));JSON.stringify({c:(f.match(/<circle/g)||[]).length,l:(f.match(/<line/g)||[]).length,end:(function(){var a=v.indexOf('>隊伍<',v.indexOf('結束')-400),b=v.indexOf('>結束<');return a>0&&b>a})()})");
 ok('N3 新版有記號（局末圈、✓、剩下分數 X）；右塊表頭「隊伍」在「結束」前',x.c>=4&&x.l>50&&x.end,x);
 x=await J("xpItemSvg0(reduce(current().events),'all');var m=uvlValues(reduce(current().events)).marks;JSON.stringify({w:uvlWarn,cap:m.roster.circles.length})");
 ok('N3 新版 325fb6a：投影＋畫圖沒有任何警告；隊長背號圈有給',x.w.length===0&&x.cap>=1,x);
 fs.writeFileSync(path.join(OUT,'uvl-new.svg'),await T("xpItemSvg0(reduce(current().events),'all')"));
 async function pdf(){await T("ui.xpReady=null;xpDo(reduce(current().events),'all','pdf');''");for(let i=0;i<60&&!(await T("!!ui.xpReady"));i++)await W(500);
  return J("var r=ui.xpReady;r?r.blob.slice(0,5).text().then(function(h){return JSON.stringify({n:r.name,t:r.blob.type,sz:r.blob.size,h:h})}):'null'")}
 x=await pdf();ok('N6 新版草稿：整張存成 PDF 做得出來',x&&x.h==='%PDF-'&&x.sz>50000,x);
 await T("UVL_NEW=false;''");x=await pdf();ok('N6 目前版：整張存成 PDF 做得出來',x&&x.h==='%PDF-'&&x.sz>50000,x);await T("UVL_NEW=true;''");
 x=await J("var b=UVLPaper.render;UVLPaper=Object.assign({},UVLPaper,{render:function(){throw new Error('模擬壞掉')}});UVL_T=null;var v=xpItemSvg0(reduce(current().events),'all');JSON.stringify({old:/大專校院排球聯賽記錄表/.test(v)&&!/uvl-printed/.test(v),err:uvlErr})");
 ok('N4 新版出錯：自動退回目前版，記下錯誤',x.old&&/模擬壞掉/.test(x.err),x);
 await p.reload();await W(500);
 x=await J("db.currentId='r31';JSON.stringify({n:UVL_NEW})");
 ok('N5 重開頁面回到目前版（切換只在記憶體）',x.n===false,x);
 errs.forEach(e=>console.log("PAGEERR",e));ok("無頁面錯誤",errs.length===0,errs);
 console.log('uvl-new-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
