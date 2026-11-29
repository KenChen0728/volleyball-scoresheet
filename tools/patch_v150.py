#!/usr/bin/env python3
r"""11/29 使用者（語音討論後打字交辦）：測試版加試用授權碼（實驗，正式版不動）。先跑 patch_v149。
- 總開關在作者的生碼頁（lic/index.html），存在 Firebase /lic/cfg，有作者簽章（ECDSA P-256）；預設關＝跟現在一樣誰都能用
- 開著時：按「開始第 1 局」才檢查碼；沒碼／過期／停用 → 「輸入授權碼／當作練習記錄」。練習的比賽清單、記錄表、匯出圖都標「練習」
- 碼＝VB1.<內容>.<簽章>，內容 {i 編號, n 名稱, e 到期日 YYYY-MM-DD 或空＝不限期}，App 用公開鑰匙離線驗證
- 防手機調回日期：記住看過最晚的時間；連網時回報用量順便拿伺服器時間
- 過期／停用只擋新的正式比賽；打到一半的、舊紀錄、觀看、接手、範例練習都不擋
- 有碼、有網路：回報 /lic/u/<碼編號>/<隨機裝置編號> = 伺服器時間（不含比賽內容）
- 授權資料另外存（KEY+'-lic'）；比賽只多一個 m.lic（{i,n} 正式／{p:1} 練習），舊資料照常打開
- 「關於」：使用範圍聲明、授權碼、使用回報說明、分享這個程式（分享選單、QR code、複製網址，LINE 用外部瀏覽器開）"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function licStatus' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
PUB='{"kty":"EC","crv":"P-256","x":"HUuQlxPdwa7uSMreOcJX32XLKOfRohLH5bAqh5_2zXA","y":"l6GVFaPxbeMF6KS4YWX6EbUZcjeI1zSI1Yc7MXwsDn8"}'
LIB=r"""
/* 11/29 試用授權碼（實驗）。總開關、停用名單在 Firebase /lic/cfg（作者簽章），碼和快取另外存在 KEY+'-lic'，不動比賽資料 */
var LIC_PUB=__PUB__,LKEY=KEY+'-lic',licInfo=null,licBusy=false;
var lic=(function(){try{return JSON.parse(localStorage.getItem(LKEY))||{}}catch(e){return {}}})();
function licSave(){try{localStorage.setItem(LKEY,JSON.stringify(lic))}catch(e){}}
function licDB(){return window.__VB_LICDB||FB_CFG.databaseURL}
function b64uDec(t){t=String(t).replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';var b=atob(t),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
var licKeyP=null;
function licKey(){return licKeyP||(licKeyP=crypto.subtle.importKey('jwk',LIC_PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']))}
function licCheck(body,sig){try{return licKey().then(function(k){return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,b64uDec(sig),b64uDec(body))}).then(function(ok){return ok?JSON.parse(new TextDecoder().decode(b64uDec(body))):null}).catch(function(){return null})}catch(e){return Promise.resolve(null)}}
/* 授權碼：VB1.內容.簽章（貼上時多的空白、換行不管）→ {i,n,e} 或 null */
function licVerify(code){var p=String(code||'').replace(/\s+/g,'').split('.');if(p.length!==3||p[0]!=='VB1')return Promise.resolve(null);
  return licCheck(p[1],p[2]).then(function(o){return o&&/^[a-z0-9]{8}$/.test(o.i)?{i:o.i,n:String(o.n||''),e:/^\d{4}-\d\d-\d\d$/.test(o.e)?o.e:''}:null})}
function licNow(){var n=Date.now();if(n>(lic.seen||0)+60000){lic.seen=n;licSave()}return Math.max(n,lic.seen||0)}
function licEnd(e){return e?Date.parse(e+'T23:59:59+08:00'):Infinity}
function licDate(e){var p=String(e||'').split('-');return p.length===3?Number(p[0])+'/'+Number(p[1])+'/'+Number(p[2]):'不限期'}
function licOn(){return !!(lic.cfg&&lic.cfg.on)}
function licStatus(){if(!licInfo)return {ok:false,why:lic.code?'這組碼不正確':''};
  var rev=lic.cfg&&(lic.cfg.rev||[]).indexOf(licInfo.i)>=0,exp=licNow()>licEnd(licInfo.e);
  return {ok:!rev&&!exp,why:rev?'已停用':exp?'已過期':'',n:licInfo.n,e:licInfo.e}}
/* 要不要擋：總開關開著、這場還沒開始第 1 局、不是範例練習、不是接手的、還沒選過（正式或練習）、手上沒有有效的碼 */
function licNeed(m,s){if(!licOn()||!m||m.lic)return false;s=s||reduce(m.events);if(s.info.sample||s.sets[1].started)return false;
  if(share&&share.take&&share.mid===m.id)return false;return !licStatus().ok}
function licPrac(m){return !!(m&&m.lic&&m.lic.p)}
function licMark(m){if(!licOn()||!m||m.lic)return;var st=licStatus();if(st.ok){m.lic={i:licInfo.i,n:licInfo.n};save()}}
function licApply(code,p){lic.code=String(code).replace(/\s+/g,'');licInfo=p;licSave();licSync()}
/* 連網：讀總開關（簽章對才算，比快取舊的不要）；有碼就回報這台在用，順便拿伺服器時間 */
function licSync(){if(typeof fetch!=='function'||navigator.onLine===false)return;var db0=licDB();
  fetch(db0+'/lic/cfg.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(c){if(!c||!c.d||!c.s)return null;return licCheck(c.d,c.s)}).then(function(o){
    if(!o||typeof o.at!=='number')return;if(lic.cfg&&(lic.cfg.at||0)>o.at)return;
    var was=JSON.stringify(lic.cfg||null);lic.cfg={on:!!o.on,rev:Array.isArray(o.rev)?o.rev.filter(function(x){return typeof x==='string'}):[],at:o.at};licSave();
    if(was!==JSON.stringify(lic.cfg)&&view==='home'&&!ui.about)render()}).catch(function(){});
  if(!licInfo)return;
  if(!/^[a-z0-9]{12}$/.test(lic.dev||'')){lic.dev='';for(var i=0;i<12;i++)lic.dev+='abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*32)];licSave()}
  fetch(db0+'/lic/u/'+licInfo.i+'/'+lic.dev+'.json',{method:'PUT',body:JSON.stringify({'.sv':'timestamp'})}).then(function(r){return r.ok?r.json():null}).then(function(t){
    if(typeof t!=='number')return;if((lic.seen||0)>t+864e5)lic.seen=t;else lic.seen=Math.max(lic.seen||0,t);licSave()}).catch(function(){})}
function licInit(){
  var q=null;try{q=new URLSearchParams(location.search).get('lic')}catch(e){}
  if(q){try{var u=new URL(location.href);u.searchParams.delete('lic');u.searchParams.delete('openExternalBrowser');history.replaceState(null,'',u.pathname+(u.search||'')+u.hash)}catch(e){}
    licVerify(q).then(function(p){if(p){licApply(q,p);homeNote={t:'已輸入授權碼：'+p.n+'，可以用到 '+licDate(p.e),until:Date.now()+6000}}else homeNote={t:'連結裡的授權碼不正確，請跟發碼的人再拿一次',until:Date.now()+6000};render()})}
  if(lic.code)licVerify(lic.code).then(function(p){licInfo=p;if(p)licSync();if(view==='home')render()});
  licSync();window.addEventListener('online',licSync);
}
function licHomeHtml(){var st=licStatus();
  if(licInfo)return '<button class="lichome'+(st.ok?'':' bad')+'" data-act="about">授權：'+esc(licInfo.n)+'・'+(st.ok?(licInfo.e?'可以用到 '+licDate(licInfo.e):'不限期'):st.why)+'</button>';
  return licOn()?'<button class="lichome" data-act="about">正式記錄需要授權碼</button>':''}
function licAboutHtml(){var st=licStatus();
  var cur=licInfo?'<p><b>'+esc(licInfo.n)+'</b>　'+(licInfo.e?'可以用到 '+licDate(licInfo.e):'不限期')+(st.ok?'':'　<b class="licbad">'+st.why+'</b>')+'</p>':'<p class="muted">'+(lic.code?'這組碼不正確。':'還沒有授權碼。')+(licOn()?'正式記錄需要授權碼；沒有的話可以當作練習記錄。':'目前不需要授權碼，可以直接使用。')+'</p>';
  return cur+'<div class="licrow"><input id="lic-in" placeholder="'+(licInfo?'換一組：貼上授權碼':'貼上授權碼')+'" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="授權碼"><button data-act="licset">確定</button></div><p id="licmsg" class="muted" role="status"></p>'}
function appUrl(){return /^https?:$/.test(location.protocol)?location.origin+location.pathname.replace(/index\.html$/,''):'https://kenchen0728.github.io/volleyball-scoresheet/'}
function appShareUrl(){return appUrl()+'?openExternalBrowser=1'}
function appShareHtml(){return '<div class="appshare"><div class="appqr" aria-label="這個程式網址的 QR code">'+qrSvg(appUrl())+'</div><div class="appsb"><button data-act="appshare">分享…</button><button data-act="appcopy">複製網址</button><p id="appmsg" class="muted" role="status"></p></div></div><p class="muted appurl">'+esc(appUrl())+'</p>'}
/* 練習的比賽：匯出的協會記錄表右上角加紅字 */
function licWm(svg,m){if(!licPrac(m||current()))return svg;var v=xpVB(svg);return svg.replace(/<\/svg>\s*$/,'<text x="'+(v.w*.985)+'" y="'+(v.h*.045)+'" text-anchor="end" font-size="'+Math.round(v.h*.03)+'" font-weight="700" fill="#C00000">練習（未授權，不能當正式紀錄）</text></svg>')}
"""
one("function addMatchBook(m,s,force){",LIB.replace('__PUB__',PUB)+"function addMatchBook(m,s,force){")
one("updStart();\nrender();","licInit();\nupdStart();\nrender();")
# 開始第 1 局的關卡
one("case 'start': if(n===2){dispatch('SET_STARTED',{set:n}); ui.sel=null; ui.page='play'}else ui.cs=true; break;",
    "case 'start': if(n===2){dispatch('SET_STARTED',{set:n}); ui.sel=null; ui.page='play'}else if(licNeed(m,s))ui.sheet={type:'lic'};else ui.cs=true; break;")
one("if(nss.sets[1].locked.t1&&nss.sets[1].locked.t2&&!nss.sets[1].started)ui.cs=true}","if(nss.sets[1].locked.t1&&nss.sets[1].locked.t2&&!nss.sets[1].started){if(licNeed(m,nss))ui.sheet={type:'lic'};else ui.cs=true}}")
one("    case 'cs-yes':\n","    case 'cs-yes':\n      if(n===1&&licNeed(m,s)){ui.cs=false;ui.sheet={type:'lic'};break} if(n===1)licMark(m);\n")
one("    case 'ipktog':",r"""    case 'licgo': var lgi=document.getElementById('lic-in'),lgv=lgi?lgi.value:'',lgm=document.getElementById('licmsg');
      if(!lgv.trim()){if(lgm)lgm.textContent='請先貼上授權碼';return}
      if(lgm)lgm.textContent='檢查中…';licVerify(lgv).then(function(p){var mm=current();
        if(!p){if(lgm)lgm.textContent='這組碼不正確，請確認有沒有貼完整';return}
        licApply(lgv,p);var st=licStatus();if(!st.ok){if(lgm)lgm.textContent='這組碼（'+p.n+'）'+st.why+'，請跟發碼的人拿新的';return}
        if(mm){mm.lic={i:p.i,n:p.n};save()}ui.sheet=null;ui.cs=true;ui.toast={t:'已輸入授權碼：'+p.n,until:Date.now()+3500};render()});
      return;
    case 'licprac': m.lic={p:1}; save(); ui.sheet=null; ui.cs=true; ui.toast={t:'這場當作練習記錄，記錄表會標「練習」',until:Date.now()+4000}; break;
    case 'ipktog':""")
one("  }else if(x.type==='imppick'){",r"""  }else if(x.type==='lic'){
    var lst=licStatus();
    h='<h2>正式記錄需要授權碼</h2><p class="muted">這個程式目前只在作者同意的賽事試用。有授權碼請貼在下面；沒有的話可以當作練習記錄（記錄表會標「練習」，不能當正式紀錄）。</p>'+
      (licInfo&&!lst.ok?'<p class="licbad">目前的授權碼（'+esc(licInfo.n)+'）'+lst.why+'</p>':'')+
      '<label for="lic-in">授權碼</label><textarea id="lic-in" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="貼上 VB1. 開頭的授權碼"></textarea><p id="licmsg" class="muted" role="status"></p>'+
      '<button class="primary" data-act="licgo">確定</button><button data-act="licprac">當作練習記錄</button><button class="ghost" data-act="close">取消</button>';
  }else if(x.type==='imppick'){""")
# 關於
one("    case 'aboutclose': ui.about=null; break;",r"""    case 'aboutclose': ui.about=null; break;
    case 'licset': var lsi=document.getElementById('lic-in'),lsv=lsi?lsi.value:'',lsm=document.getElementById('licmsg');
      if(!lsv.trim()){if(lsm)lsm.textContent='請先貼上授權碼';return}
      if(lsm)lsm.textContent='檢查中…';licVerify(lsv).then(function(p){if(!p){if(lsm)lsm.textContent='這組碼不正確，請確認有沒有貼完整';return}licApply(lsv,p);render();var m2=document.getElementById('licmsg'),st=licStatus();if(m2)m2.textContent=st.ok?'已輸入授權碼：'+p.n:'這組碼'+st.why+'，請跟發碼的人拿新的'});
      return;
    case 'appshare': var asm=document.getElementById('appmsg');
      if(navigator.share){navigator.share({title:document.title,text:'排球電子記錄表（用 Safari 或 Chrome 開）',url:appShareUrl()}).catch(function(){})}
      else{try{navigator.clipboard.writeText(appShareUrl()).then(function(){if(asm)asm.textContent='這台不能直接分享，網址已複製，貼到 LINE 就好'},function(){if(asm)asm.textContent='請長按下面的網址複製'})}catch(e){if(asm)asm.textContent='請長按下面的網址複製'}}
      return;
    case 'appcopy': var acm=document.getElementById('appmsg');
      try{navigator.clipboard.writeText(appShareUrl()).then(function(){if(acm)acm.textContent='網址已複製，貼到 LINE 就好（對方會用外部瀏覽器開）'},function(){if(acm)acm.textContent='請長按下面的網址複製'})}catch(e){if(acm)acm.textContent='請長按下面的網址複製'}
      return;""")
one("""    '<dt>注意事項</dt><dd>比賽資料僅儲存於本裝置，請於賽後自行備份。</dd>'+""","""    '<dt>使用範圍</dt><dd>本系統為個人開發的輔助工具，目前只在作者同意的賽事試用，不能取代大會規定的正式記錄；正式紀錄以大會規定為準。</dd>'+
    '<dt>注意事項</dt><dd>比賽資料僅儲存於本裝置，請於賽後自行備份。</dd>'+
    (intro?'':'<dt>授權碼</dt><dd>'+licAboutHtml()+'</dd><dt>使用回報</dt><dd>輸入授權碼後，有網路時會回報「這台裝置使用中」（隨機編號和日期），不含比賽內容和姓名。</dd><dt>分享這個程式</dt><dd>'+appShareHtml()+'</dd>')+""")
# 主畫面、標題列、清單、記錄表
one("<p>按發球、按得分，記錄表自動寫好。</p>","<p>按發球、按得分，記錄表自動寫好。</p>'+licHomeHtml()+'")
one("""return '<header class="bar">'+back+(cen?""","""return '<header class="bar">'+back+(licPrac(current())?'<i class="lpill">練習</i>':'')+(cen?""")
one("""(s.info.sample?' <i class="pill">練習</i>':'')""","""(s.info.sample||licPrac(m)?' <i class="pill">練習</i>':'')""")
s=s.replace("(s.info.sample?'　練習':'')","(s.info.sample||licPrac(m)?'　練習':'')")
one("<h1>排球比賽記錄表</h1>","<h1>排球比賽記錄表'+(licPrac(m)?'<span class=\"lprac\">練習（未授權，不能當正式紀錄）</span>':'')+'</h1>")
one("function xpItemSvg(s,item){","function xpItemSvg(s,item){return licWm(xpItemSvg0(s,item))}\nfunction xpItemSvg0(s,item){")
one("</style>","""/* 11/29 授權碼、分享這個程式 */
.hero .lichome{display:inline-flex;align-items:center;width:auto!important;max-width:100%;min-height:34px;margin:8px 0 0;padding:4px 14px;font-size:14px;font-weight:700;border-radius:99px;background:rgba(127,127,127,.14);color:var(--ink);border:1px solid var(--line)!important;box-shadow:none;position:relative;z-index:1}
.hero .lichome.bad{background:#B3261E;color:#fff;border-color:#B3261E!important}
.licrow{display:flex;gap:8px;margin-top:6px}.licrow input{flex:1;min-width:0;font-size:15px}.licrow button{flex:none;width:auto;padding:0 14px}
.licbad{color:#B3261E;font-weight:700}
.lpill{flex:none;font-style:normal;font-size:12px;font-weight:700;padding:2px 7px;border-radius:99px;background:#B3261E;color:#fff;margin-right:4px}
.lprac{display:inline-block;margin-left:12px;font-size:.55em;color:#C00000;border:1.5px solid #C00000;padding:1px 6px;vertical-align:middle}
.appshare{display:flex;gap:12px;align-items:center;margin-top:4px}.appqr{flex:none;width:120px;height:120px;background:#fff;padding:4px;border-radius:6px}.appqr svg{width:100%;height:100%;display:block}
.appsb{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.appsb button{min-height:40px}.appurl{font-size:12px;word-break:break-all;margin:4px 0 0}
</style>""")
open(SRC,'w',encoding='utf8').write(s);print('ok')
