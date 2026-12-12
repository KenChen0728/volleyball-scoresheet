// 12/13 第一批新首頁整合（ChatGPT UI kit 70ea90b）：一台一次一場、未完成照列、退回原首頁、場地偏好相容
// 用法：node home-kit-1213.js <私人產物 hook> <公開 hook> <backup.json> <輸出資料夾>（全部虛構，網路一律攔截）
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [PRIV,PUB,FIX,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});
const fix=JSON.parse(fs.readFileSync(FIX,'utf8')),K='nanshe-scoresheet-beta',C=o=>JSON.parse(JSON.stringify(o));
const sim=fix.matches.find(m=>m.id.startsWith('simsample'));
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+String(JSON.stringify(d)).slice(0,300)))};
const W=ms=>new Promise(r=>setTimeout(r,ms));
async function open(b,file,data,vp){const c=await b.newContext({viewport:vp||{width:390,height:844}});await c.route(/^https?:\/\//,r=>r.abort());const p=await c.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+file);await p.evaluate(([K,d])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,data]);await p.reload();await W(600);
  const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  return {c,p,errs,T:s=>p.evaluate(s=>__T(s),s)}}
const inKit=(p,sel)=>p.locator('.vbui '+sel).count();
(async()=>{const b=await chromium.launch();let c,p,errs,T;
 // H1 沒有資料
 ({c,p,errs,T}=await open(b,PRIV,{matches:[],cups:[]}));
 ok('H1 私人版用新首頁',await p.locator('#app>.vbui').count()===1);
 ok('H1 可以開始新比賽',await inKit(p,'[data-act=new]')===1);
 ok('H1 有「私人測試版」標示',await inKit(p,'.vb-private')===1);
 ok('H1 新首頁撐滿寬度（內容少也不縮）',await p.evaluate(()=>{const r=document.querySelector('.vbui').getBoundingClientRect();return r.width>=innerWidth-2}));
 await p.click('.vbui [data-act=new]');await W(500);
 ok('H1 按開始新比賽：走原本的開賽流程',await p.evaluate(()=>__T('view'))!=='home'||await p.locator('.sheet').count()>0);
 ok('H1 無頁面錯誤',errs.length===0,errs);await c.close();
 // H2 只有一場進行中
 ({c,p,errs,T}=await open(b,PRIV,{matches:[C(sim)],cups:[]}));
 ok('H2 一場進行中：首頁是續記卡',await inKit(p,'.vb-match[data-act=open]')===1);
 ok('H2 一場進行中：沒有「開始新比賽」（隱藏，不是反灰）',await inKit(p,'[data-act=new]')===0);
 ok('H2 沒有「工作階段尚未確認」',!/尚未確認/.test(await p.locator('.vbui').innerText()));
 await p.screenshot({path:path.join(OUT,'H2-one-live.png')});
 await p.click('.vbui .vb-match[data-act=open]');await W(500);
 ok('H2 按續記卡：打開那一場',await T('view')==='setup'&&await T('db.currentId')===sim.id);
 await T("view='home';db.currentId=null;render();''");await W(300);
 ok('H2 回首頁後還是同一張續記卡',await inKit(p,'.vb-match[data-act=open]')===1&&await inKit(p,'[data-act=new]')===0);
 // H5 另一場草稿想開第 1 局：擋下
 const draft=C(sim);draft.id='draft-h5';const ss=draft.events.findIndex(e=>e.type==='SET_STARTED');draft.events=draft.events.slice(0,ss).map(e=>Object.assign({},e,{matchId:'draft-h5'}));
 await T(`db.matches.push(${JSON.stringify(draft)});save();db.currentId='draft-h5';view='setup';ui.page='lineup';ui.cs=true;render();''`);await W(400);
 const cy=p.locator('[data-act=cs-yes]');ok('H5 草稿有開局確認鈕',await cy.count()===1);
 if(await cy.count()){await cy.click();await W(400)}
 const d5=await T(`JSON.stringify({st:reduce(db.matches.filter(function(m){return m.id==='draft-h5'})[0].events).sets[1].started,toast:ui.toast&&ui.toast.t})`).then(JSON.parse);
 ok('H5 另一場還在記錄：草稿不能開第 1 局，跳出說明',d5.st===false&&/另一場比賽還在記錄中/.test(d5.toast||''),d5);
 await T("view='home';db.currentId=null;render();''");await W(300);
 ok('H5 草稿列在「未完成」，續記卡還是原本那場',await inKit(p,'.vb-match[data-act=open]')===1&&/未完成/.test(await p.locator('[data-vbui-slot=legacy-tools]').innerText()));
 ok('H2/H5 無頁面錯誤',errs.length===0,errs);await c.close();
 // H3 舊資料多場未完成（fixture 有 4 場）
 ({c,p,errs,T}=await open(b,PRIV,fix));
 const n3=await T('liveRecs().length');
 ok('H3 fixture 有兩場以上進行中',n3>=2,n3);
 ok('H3 不指定任何一場、不能開新比賽',await inKit(p,'.vb-match')===0&&await inKit(p,'[data-act=new]')===0&&/尚未確認/.test(await p.locator('.vbui').innerText()));
 ok('H3 全部列出來，每場都能按「繼續記錄」',await p.locator('[data-vbui-slot=legacy-tools] [data-act=open]').count()>=n3);
 // H9 場地範圍和原本的 -hcourt 共用
 const opts=await p.locator('[data-vbui-scope] option').evaluateAll(o=>o.map(x=>x.value));
 const pick=opts.find(v=>{try{const a=JSON.parse(v);return a[0]!=null&&a[1]!=null}catch(e){return false}});
 ok('H9 有賽事＋場地的選項',!!pick,opts);
 if(pick){await p.selectOption('[data-vbui-scope]',pick);await W(400);
  const hc=await p.evaluate(K=>JSON.parse(localStorage.getItem(K+'-hcourt')||'{}'),K);const cid=JSON.parse(pick)[0];
  ok('H9 選了場地：寫回原本的「這台記錄哪個場地」',!!hc[cid],hc);
  await p.reload();await W(600);const a=p.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  ok('H9 重新整理後還是同一個範圍',await p.locator('[data-vbui-scope]').inputValue()===pick,[await p.locator('[data-vbui-scope]').inputValue(),pick])}
 // H10 查看全部賽程
 await p.click('[data-vbui-action=all]');await W(400);
 const ha=await p.locator('.vbui-hall [data-act=hscopen]').count();
 ok('H10 「查看全部賽程」打開清單',ha>0,ha);
 await p.screenshot({path:path.join(OUT,'H10-all.png')});
 await p.click('.vbui-hall [data-act=hallx]');await W(300);ok('H10 可以關閉',await p.locator('.vbui-hall').count()===0);
 await p.screenshot({path:path.join(OUT,'H3-multi.png')});
 // H12 存檔狀態不明：只顯示停止畫面
 await T("impUnsure=true;render();''");await W(300);
 ok('H12 存檔狀態不明：停止畫面，新首頁不出現',await p.locator('.vbui').count()===0&&await p.locator('.unsure').count()===1);
 ok('H3/H9/H10 無頁面錯誤',errs.length===0,errs);await c.close();
 // H8 新元件出錯：退回原本的首頁
 ({c,p,errs,T}=await open(b,PRIV,{matches:[C(sim)],cups:[]}));
 await T("window.VBUIKit={project:function(){throw new Error('測試用錯誤')},key:function(){return '[null,null]'}};render();''");await W(300);
 ok('H8 新元件出錯：退回原本的首頁',await p.locator('.vbui').count()===0&&await p.locator('.home').count()===1&&/測試用錯誤/.test(await T('homeKitErr')));
 ok('H8 原首頁還能繼續記錄',await p.locator('.home [data-act=open]').count()>=1);await c.close();
 // H7 舊瀏覽器（新元件語法壞掉）：主程式照常、用原本的首頁
 const bad=fs.readFileSync(PRIV,'utf8').replace(/(<script id="vbui-kit-js">)[\s\S]*?(<\/script>)/,'$1 this is not ?.valid js ( $2');const bf=path.join(OUT,'broken-kit.html');fs.writeFileSync(bf,bad);
 ({c,p,errs,T}=await open(b,bf,{matches:[C(sim)],cups:[]}));
 ok('H7 新元件載入失敗：主程式照常，顯示原本的首頁',await p.locator('.home').count()===1&&await p.locator('.vbui').count()===0);
 ok('H7 只有新元件那段報錯',errs.length>=1&&await T('typeof window.VBUIKit')==='undefined',errs);await c.close();
 // H11 公開版：維持原本的首頁
 ({c,p,errs,T}=await open(b,PUB,{matches:[C(sim)],cups:[]}));
 ok('H11 公開版仍是原本的首頁',await p.locator('.home').count()===1&&await p.locator('.vbui').count()===0);
 ok('H11 無頁面錯誤',errs.length===0,errs);await c.close();
 // 截圖：手機淺色、深色、小手機、平板
 for(const [tag,vp,dark,data] of [['s-empty-390',{width:390,height:844},false,{matches:[],cups:[]}],['s-one-390d',{width:390,height:844},true,{matches:[C(sim)],cups:fix.cups}],['s-one-320',{width:320,height:568},false,{matches:[C(sim)],cups:fix.cups}],['s-one-768',{width:768,height:1024},false,{matches:[C(sim)],cups:fix.cups}]]){
  const cc=await b.newContext({viewport:vp,colorScheme:dark?'dark':'light'});await cc.route(/^https?:\/\//,r=>r.abort());const pp=await cc.newPage();const ee=[];pp.on('pageerror',e=>ee.push(e.message));
  await pp.goto('file://'+PRIV);await pp.evaluate(([K,d])=>{localStorage.clear();localStorage.setItem(K,JSON.stringify(d))},[K,data]);await pp.reload();await W(600);
  const a=pp.locator('.sheet.about [data-act=aboutclose]');if(await a.count()){await a.first().click();await W(200)}
  const ov=await pp.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  ok('截圖 '+tag+'：沒有左右溢出、無錯誤',ov<=0&&ee.length===0,[ov,ee]);await pp.screenshot({path:path.join(OUT,tag+'.png')});await cc.close()}
 console.log('home-kit-1213',pass,'ok',fail,'fail');await b.close();process.exitCode=fail?1:0})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)});
