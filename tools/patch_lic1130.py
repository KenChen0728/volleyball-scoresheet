#!/usr/bin/env python3
r"""11/30 生碼頁（lic/index.html）：
17 已發出的碼跨電腦同步：用鑰匙算出加密金鑰（HKDF→AES-GCM），整份清單加密存在 Firebase /lic/iss；
   打開、改了就「先讀雲端→合併→有差才寫回」；解不開（被改過）就不採用，用這台的蓋回去
18 每組碼可以寫備註（只有自己看得到）
19 續發：同名稱、新到期日產生新碼，舊碼自動刪除（停用名單）
20 LINE 訊息加「紙本記錄表照常填寫，電子版是輔助」"""
import sys
P='/home/claude/volleyball-scoresheet/lic/index.html'
s=open(P,encoding='utf8').read()
if 'lic/iss' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# ---------- CSS ----------
one(".tag{font-size:12px;padding:1px 6px;border-radius:99px;border:1px solid currentColor}",
    ".tag{font-size:12px;padding:1px 6px;border-radius:99px;border:1px solid currentColor}\n"
    ".note{display:block;font-size:13px;color:var(--ink);background:var(--bg);border-radius:6px;padding:1px 6px;margin-top:2px;width:fit-content;max-width:100%}\n"
    ".syncl{font-size:13px;margin:10px 0 0}.syncl.bad{font-weight:700}\n"
    ".msec{border-top:1.5px solid var(--line);margin-top:14px;padding-top:10px}.msec h3{font-size:15px;margin:0 0 4px}\n"
    ".msec .rowi{display:flex;gap:8px}.msec .rowi input{flex:1}.msec .rowi button{flex:none}")
# ---------- 資料：同步 ----------
one("var cfg=null,cfgErr='',use={},priv=null,last=null,openDev={};",
    """var cfg=null,cfgErr='',use={},priv=null,last=null,openDev={},renew=false;
st.gone=st.gone||{};st.hid=st.hid||{};st.issued.forEach(function(x){if(!x.u)x.u=x.at||0});
/* 11/30 已發出的碼跨電腦同步：鑰匙的 d 經 HKDF 變成 AES-GCM 金鑰，清單整份加密放 /lic/iss。
   只有拿同一把鑰匙的電腦解得開；被改過（GCM 驗不過）就不採用。合併：同一組碼取 u（最後修改）較新的；刪掉的留 gone 墓碑 */
var aes=null,sync={at:0,err:'',warn:''},syncing=null;var AAD=new TextEncoder().encode('vb-lic-iss-v1');
function deriveAes(){if(!st.key){aes=null;return Promise.resolve(null)}
  return crypto.subtle.importKey('raw',b64uDec(st.key.d),'HKDF',false,['deriveKey']).then(function(b){return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new TextEncoder().encode('vb-lic-iss'),info:new TextEncoder().encode('v1')},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}).then(function(k){aes=k;return k})}
function encIss(o){var iv=crypto.getRandomValues(new Uint8Array(12));return crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:AAD},aes,new TextEncoder().encode(JSON.stringify(o))).then(function(ct){var u=new Uint8Array(12+ct.byteLength);u.set(iv);u.set(new Uint8Array(ct),12);return b64u(u)})}
function decIss(c){var u=b64uDec(c);return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:AAD},aes,u.slice(12)).then(function(pt){return JSON.parse(new TextDecoder().decode(pt))})}
function linkOf(x){return APP[x.v==='prod'?'prod':'beta']+'?lic='+encodeURIComponent(x.code)+'&openExternalBrowser=1'}
function slim(x){var o={i:x.i,n:x.n,e:x.e||'',v:x.v,code:x.code,at:x.at||0,u:x.u||x.at||0};if(x.note)o.note=x.note;if(x.re)o.re=x.re;return o}
function issPay(){return {v:1,issued:st.issued.map(slim),gone:st.gone||{},hid:st.hid||{}}}
function canon(o){var k=function(m){m=m||{};return Object.keys(m).sort().map(function(a){return a+'='+m[a]}).join(',')};
  return JSON.stringify([(o.issued||[]).map(slim).sort(function(a,b){return a.i<b.i?-1:1}),k(o.gone),k(o.hid)])}
function mergeIss(r){var by={};st.gone=st.gone||{};
  Object.keys(r.gone||{}).forEach(function(id){if(!(st.gone[id]>=r.gone[id]))st.gone[id]=r.gone[id]});
  st.issued.forEach(function(x){by[x.i]=x});
  (r.issued||[]).forEach(function(x){if(!x||!x.i||!x.code)return;var m=by[x.i];if(!m||(x.u||0)>(m.u||0))by[x.i]=x});
  st.issued=Object.keys(by).map(function(k){return by[k]}).filter(function(x){var g=st.gone[x.i];return !(g&&g>=(x.u||0))}).sort(function(a,b){return (a.at||0)-(b.at||0)}).map(function(x){x.link=linkOf(x);return x});
  st.hid=Object.assign({},r.hid||{},st.hid||{})}
function pushIss(){return encIss(issPay()).then(function(c){return fetch(DB+'/lic/iss.json',{method:'PUT',body:JSON.stringify({c:c,t:{'.sv':'timestamp'}})})}).then(function(r){if(!r.ok)throw new Error(r.status===401||r.status===403?'同步寫不進去：Firebase 規則要換成 11/30 的新版':'同步失敗 '+r.status)})}
function syncIss(){if(!aes)return Promise.resolve();if(syncing)return syncing.then(syncIss);
  var warn='';
  syncing=fetch(DB+'/lic/iss.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status===401||r.status===403?'讀不到雲端清單：Firebase 規則要換成 11/30 的新版':'讀取失敗 '+r.status);return r.json()}).then(function(o){
      if(!o||!o.c)return null;return decIss(o.c).then(function(p){return p&&Array.isArray(p.issued)?p:null},function(){warn='雲端的清單打不開（可能被別人改過），沒有採用，已用這台的清單蓋回去。';return null})}).then(function(rp){
      if(rp)mergeIss(rp);save();if(!rp||canon(rp)!==canon(st))return pushIss()}).then(function(){sync={at:Date.now(),err:'',warn:warn}},function(er){sync={at:sync.at,err:er.message||'沒有網路',warn:warn}}).then(function(){syncing=null});
  return syncing}
function syncHtml(){return sync.err?'<p class="syncl bad">清單同步：'+esc(sync.err)+'（這台的紀錄還在）</p>':sync.at?'<p class="syncl muted">清單已同步 '+when(sync.at)+'・別台電腦匯入同一把鑰匙會自動合併</p>'+(sync.warn?'<p class="syncl bad">'+esc(sync.warn)+'</p>':''):'<p class="syncl muted">清單同步中…</p>'}
function touch(x){x.u=Date.now()}
function drop(id){st.gone[id]=Date.now();st.issued=st.issued.filter(function(x){return x.i!==id})}""")
one("function loadKey(){if(!st.key){priv=null;return Promise.resolve(false)}",
    "function loadKey(){if(!st.key){priv=null;aes=null;return Promise.resolve(false)}")
one("{name:'ECDSA',namedCurve:'P-256'},false,['sign']).then(function(k){priv=k;return true})}",
    "{name:'ECDSA',namedCurve:'P-256'},false,['sign']).then(function(k){priv=k;return deriveAes()}).then(function(){return true})}")
# ---------- LINE 訊息（20） ----------
one("'\\n\\n② 還沒把 App 加到主畫面的，也可以直接點這個連結（自動填好）：\\n'+x.link}",
    "'\\n\\n② 還沒把 App 加到主畫面的，也可以直接點這個連結（自動填好）：\\n'+(x.link||linkOf(x))+'\\n\\n※ 紙本記錄表照常填寫，電子版是輔助。'}")
# ---------- 清單：備註、續發標記、同步狀態 ----------
one("var row='<tr><td>'+esc(x.n)+(off?' <span class=\"tag bad\">停用</span>':exp?' <span class=\"tag muted\">過期</span>':'')+'<br><span class=\"muted\">'+(x.v==='prod'?'正式版':'測試版')+'・'+when(x.at)+' 發</span></td><td>'",
    "var row='<tr><td>'+esc(x.n)+(off?' <span class=\"tag bad\">停用</span>':exp?' <span class=\"tag muted\">過期</span>':'')+'<br><span class=\"muted\">'+(x.v==='prod'?'正式版':'測試版')+'・'+when(x.at)+(x.re?' 續發':' 發')+'</span>'+(x.note?'<span class=\"note\">'+esc(x.note)+'</span>':'')+'</td><td>'")
one("'<button data-a=\"again\" data-i=\"'+x.i+'\">授權碼</button>","'<button data-a=\"again\" data-i=\"'+x.i+'\">授權碼・續發</button>")
one("  if(!st.issued.length)return '<h2>已發出的碼</h2><p class=\"muted\">還沒有。到「產生授權碼」發一組。</p>';",
    "  if(!st.issued.length)return '<h2>已發出的碼</h2><p class=\"muted\">還沒有。到「產生授權碼」發一組。</p>'+syncHtml();")
one("'<p class=\"muted\">裝置數要那台連上網才算得到；同一支手機的網頁、主畫面 App、正式版、測試版各算一台。刪除要等對方連上網才生效。</p><div class=\"row\"><button data-a=\"refresh\">重新整理</button></div>';",
    "'<p class=\"muted\">裝置數要那台連上網才算得到；同一支手機的網頁、主畫面 App、正式版、測試版各算一台。刪除要等對方連上網才生效。</p>'+syncHtml()+'<div class=\"row\"><button data-a=\"refresh\">重新整理</button></div>';")
one("td:last-child{width:84px}","td:last-child{width:96px}")
# 設定頁：鑰匙區寫同步
one("'<div class=\"row\"><button data-a=\"backup\">下載備份檔</button>",
    "'<p class=\"muted\">已發出的碼會加密存到雲端（只有拿這把鑰匙的電腦解得開），別台電腦匯入同一把鑰匙就會自動合併。</p>'+syncHtml()+'<div class=\"row\"><button data-a=\"backup\">下載備份檔</button>")
# ---------- 視窗：備註、續發 ----------
one("""  '<div class="row"><button class="primary" data-a="copyline">複製 LINE 訊息</button>'+(navigator.share?'<button data-a="shareline">分享…</button>':'')+'</div><div class="row"><button data-a="copycode">只複製碼</button><button data-a="mclose">關閉</button></div>';""",
    """  '<div class="row"><button class="primary" data-a="copyline">複製 LINE 訊息</button>'+(navigator.share?'<button data-a="shareline">分享…</button>':'')+'</div><div class="row"><button data-a="copycode">只複製碼</button><button data-a="mclose">關閉</button></div>'+
  '<div class="msec"><h3><label for="mnote" style="margin:0">備註</label></h3><p class="muted" style="margin:0 0 6px">只有你看得到，不會出現在碼裡，例如「學妹的平板」。</p><div class="rowi"><input id="mnote" type="text" maxlength="40" value="'+esc(x.note||'')+'" placeholder="例如：記錄組小明"><button data-a="notesave">存</button></div></div>'+
  '<div class="msec"><h3>續發</h3>'+(renew?'<p class="muted" style="margin:0 0 6px">產生一組新的碼，名稱和備註一樣；舊碼會刪掉，對方要改輸入新碼才能開始正式記錄。</p><label for="re">新的到期日</label><input id="re" type="date" value="'+today(7)+'"><label class="chk"><input id="rx" type="checkbox"> 不限期</label><div class="row"><button class="primary" data-a="renewgo"'+(cfg?'':' disabled')+'>產生新碼，刪掉舊碼</button><button data-a="renewno">取消</button></div>'+(cfg?'':'<p class="bad">要連上網才能續發</p>'):'<p class="muted" style="margin:0 0 6px">到期了或要延長：用同一個名稱發新碼，舊碼自動刪掉。</p><div class="row"><button data-a="renew">續發這組碼</button></div>')+'</div>';""")
one("function closeModal(){$('modal').hidden=true;last=null}","function closeModal(){$('modal').hidden=true;last=null;renew=false}")
one("  if(e.target.id==='kf'&&e.target.files[0])","  if(e.target.id==='rx'){$('re').disabled=e.target.checked}\n  if(e.target.id==='kf'&&e.target.files[0])")
# ---------- 動作 ----------
# 匯入鑰匙：備份檔的清單用合併
one("st.key={x:k2.x,y:k2.y,d:k2.d};if(Array.isArray(k.issued)&&!st.issued.length)st.issued=k.issued;if(k.hid&&typeof k.hid==='object')st.hid=Object.assign({},k.hid,st.hid||{});",
    "st.key={x:k2.x,y:k2.y,d:k2.d};if(Array.isArray(k.issued))mergeIss({issued:k.issued.map(function(x){if(!x.u)x.u=x.at||0;return x}),gone:k.gone||{},hid:(k.hid&&typeof k.hid==='object')?k.hid:{}});")
one("if(a==='keyout'){if(!confirm('確定要從這台移除鑰匙？沒有備份的話就不能再發碼、改開關。'))return;delete st.key;save();priv=null;draw();return}",
    "if(a==='keyout'){if(!confirm('確定要從這台移除鑰匙？沒有備份的話就不能再發碼、改開關。'))return;delete st.key;save();priv=null;aes=null;draw();return}")
one("JSON.stringify({what:'排球電子記錄表授權鑰匙（不要給別人）',key:st.key,issued:st.issued,hid:st.hid||{}},null,1)",
    "JSON.stringify({what:'排球電子記錄表授權鑰匙（不要給別人）',key:st.key,issued:st.issued,gone:st.gone||{},hid:st.hid||{}},null,1)")
one("writeCfg(nx).then(function(){st.issued=st.issued.filter(function(x){return x.i!==id0});if(last&&last.i===id0)closeModal();delete openDev[id0];save();msg('已刪除，記得重新下載備份檔')},function(er){msg(er.message)}).then(refresh);return}",
    "writeCfg(nx).then(function(){drop(id0);if(last&&last.i===id0)closeModal();delete openDev[id0];save();msg('已刪除')},function(er){msg(er.message)}).then(refresh);return}")
one("var hide=function(){st.hid=st.hid||{};st.hid[key]=1;save();msg('這台已刪除')};",
    "var hide=function(){st.hid=st.hid||{};st.hid[key]=1;save();msg('這台已刪除')};var hide0=hide;hide=function(){hide0();return syncIss()};")
one("var it={i:p.i,n:n,e:e2,v:v,code:code,link:link,at:Date.now()};st.issued.push(it);save();$('gn').value='';draw();showCode(it);msg('產生好了，記得到「設定」下載備份檔')});return}",
    "var it={i:p.i,n:n,e:e2,v:v,code:code,link:link,at:Date.now()};touch(it);st.issued.push(it);save();$('gn').value='';draw();showCode(it);msg('產生好了');syncIss().then(draw)});return}")
one("  if(a==='again'){",
    """  if(a==='notesave'&&last){var nt=$('mnote').value.trim().slice(0,40),xi=st.issued.filter(function(x){return x.i===last.i})[0];if(!xi)return;if(nt)xi.note=nt;else delete xi.note;touch(xi);save();draw();msg(nt?'備註存好了':'備註清掉了');syncIss().then(draw);return}
  if(a==='renew'&&last){renew=true;showCode(last);var rf=$('re');if(rf)rf.focus();return}
  if(a==='renewno'&&last){renew=false;showCode(last);return}
  if(a==='renewgo'&&last){var old=st.issued.filter(function(x){return x.i===last.i})[0];if(!old||!cfg)return;
    var rxx=$('rx').checked,re2=rxx?'':$('re').value;if(!rxx&&!/^\\d{4}-\\d\\d-\\d\\d$/.test(re2)){msg('請選到期日，或勾「不限期」');return}if(re2&&re2<today()){msg('到期日已經過了');return}
    if(!confirm('續發「'+old.n+'」？\\n會產生新的碼，舊碼刪掉：對方要改輸入新碼才能開始正式記錄。'))return;
    b.disabled=true;var np={i:rid(8),n:old.n,e:re2},nit;
    sign(np).then(function(sx){var code='VB1.'+sx.d+'.'+sx.s;nit={i:np.i,n:old.n,e:re2,v:old.v,code:code,at:Date.now(),re:old.i};if(old.note)nit.note=old.note;nit.link=linkOf(nit);touch(nit);
      var nz=cfgNow();if(nz.rev.indexOf(old.i)<0)nz.rev.push(old.i);if(old.e)nz.rx[old.i]=old.e;return writeCfg(nz)}).then(function(){
      drop(old.i);delete openDev[old.i];st.issued.push(nit);save();renew=false;draw();showCode(nit);msg('續發好了，舊碼已刪除。把新的 LINE 訊息傳給對方');return syncIss().then(refresh)},function(er){b.disabled=false;msg('沒有續發：'+(er.message||'失敗'))});return}
  if(a==='again'){""")
one("function refresh(){return Promise.all([readCfg(),readUse()]).then(draw)}","function refresh(){draw();return Promise.all([readCfg(),readUse(),syncIss()]).then(draw)}")
open(P,'w',encoding='utf8').write(s);print('lic 1130 ok')
