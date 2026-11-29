#!/usr/bin/env python3
r"""11/29 晚上使用者（語音討論後打字交辦）：授權碼加強，測試版。先跑 patch_v150。
1 回報多記裝置標籤（iPhone／Android／電腦、Safari／Chrome／LINE、主畫面 App 或網頁、正式版或測試版），/lic/u/<碼>/<裝置> 改成 {t 伺服器時間, k 標籤}
2 單台停用：雲端設定多 dv=['碼編號/裝置編號']，這台的碼就當作「這台已停用」
3 從連結打開（不是主畫面 App）：主畫面多一張卡「平常用主畫面 App 的，按這裡複製碼」
4 「關於」的使用回報說明加裝置種類、版本"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function licTag' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
# 1 裝置標籤
one("function licStatus(){",r"""/* 回報用的裝置標籤：只有種類和版本，不含姓名、比賽內容 */
function licTag(){var u=navigator.userAgent||'',os=/iPhone|iPod/.test(u)?'iPhone':/iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'iPad':/Android/.test(u)?(/Mobile/.test(u)?'Android 手機':'Android 平板'):'電腦';
  var br=/\bLine\//i.test(u)?'LINE':/FBAN|FBAV/.test(u)?'Facebook':/EdgA?\/|EdgiOS/.test(u)?'Edge':/CriOS|Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'瀏覽器';
  return [os,br,isStandalone()?'主畫面 App':'網頁',/beta/.test(KEY)?'測試版':/-v1$/.test(KEY)?'正式版':'其他版'].join('・')}
function licStatus(){""")
# 2 單台停用
one("""  var rev=lic.cfg&&(lic.cfg.rev||[]).indexOf(licInfo.i)>=0,exp=licNow()>licEnd(licInfo.e);
  return {ok:!rev&&!exp,why:rev?'已停用':exp?'已過期':'',n:licInfo.n,e:licInfo.e}}""","""  var rev=lic.cfg&&(lic.cfg.rev||[]).indexOf(licInfo.i)>=0,exp=licNow()>licEnd(licInfo.e),dv=!rev&&lic.cfg&&lic.dev&&(lic.cfg.dv||[]).indexOf(licInfo.i+'/'+lic.dev)>=0;
  return {ok:!rev&&!exp&&!dv,why:rev?'已停用':dv?'這台已停用':exp?'已過期':'',n:licInfo.n,e:licInfo.e}}""")
one("lic.cfg={on:!!o.on,rev:Array.isArray(o.rev)?o.rev.filter(function(x){return typeof x==='string'}):[],at:o.at};",
    "lic.cfg={on:!!o.on,rev:Array.isArray(o.rev)?o.rev.filter(function(x){return typeof x==='string'}):[],dv:Array.isArray(o.dv)?o.dv.filter(function(x){return typeof x==='string'}):[],at:o.at};")
one("{method:'PUT',body:JSON.stringify({'.sv':'timestamp'})}).then(function(r){return r.ok?r.json():null}).then(function(t){\n    if(typeof t!=='number')return;",
    "{method:'PUT',body:JSON.stringify({t:{'.sv':'timestamp'},k:licTag()})}).then(function(r){return r.ok?r.json():null}).then(function(o){var t=o&&typeof o==='object'?o.t:o;\n    if(typeof t!=='number')return;")
# 3 從連結打開：提醒主畫面 App 要另外貼
one("licVerify(q).then(function(p){if(p){licApply(q,p);homeNote={t:'已輸入授權碼：'+p.n+'，可以用到 '+licDate(p.e),until:Date.now()+6000}}",
    "licVerify(q).then(function(p){if(p){licApply(q,p);if(!isStandalone())licLink=q;else homeNote={t:'已輸入授權碼：'+p.n+'，可以用到 '+licDate(p.e),until:Date.now()+6000}}")
one("var LIC_PUB=","var licLink=null;\nvar LIC_PUB=")
one("function licHomeHtml(){var st=licStatus();\n",r"""function licHomeHtml(){var st=licStatus();
  if(licLink&&licInfo)return '<div class="liclink" role="status"><b>這個網頁已輸入授權碼：'+esc(licInfo.n)+'</b><p>平常用<b>主畫面的 App</b> 的，App 和這個網頁是分開的：按下面複製碼，再打開 App 的「關於 → 授權碼」貼上。</p><div class="row"><button class="primary" data-act="liccopy">複製授權碼</button><button data-act="liclinkok">知道了</button></div><p id="liccmsg" class="muted" role="status"></p></div>';
""")
one("    case 'appshare':",r"""    case 'liccopy': var lcm=document.getElementById('liccmsg');
      try{navigator.clipboard.writeText(lic.code).then(function(){if(lcm)lcm.textContent='已複製。打開主畫面的 App →「關於」→ 授權碼，貼上按確定'},function(){if(lcm)lcm.textContent='不能自動複製，請回 LINE 長按那串碼複製'})}catch(e){if(lcm)lcm.textContent='不能自動複製，請回 LINE 長按那串碼複製'}
      return;
    case 'liclinkok': licLink=null; break;
    case 'appshare':""")
# 連結帶碼和舊碼同時驗證：只採用現在存的那組（不然舊碼晚一步驗完會蓋掉）
one("if(lic.code)licVerify(lic.code).then(function(p){licInfo=p;if(p)licSync();if(view==='home')render()});",
    "if(lic.code){var lc0=lic.code;licVerify(lc0).then(function(p){if(lic.code!==lc0)return;licInfo=p;if(p)licSync();if(view==='home')render()})}")
# 4 關於
one("輸入授權碼後，有網路時會回報「這台裝置使用中」（隨機編號和日期），不含比賽內容和姓名。","輸入授權碼後，有網路時會回報「這台裝置使用中」：隨機編號、裝置種類（例如 iPhone・Safari・主畫面 App）、正式版或測試版和時間，不含比賽內容和姓名。")
one("</style>","""/* 11/29 連結開的網頁：提醒主畫面 App 要另外貼碼 */
.hero .liclink{position:relative;z-index:1;margin:10px 0 0;padding:12px;border-radius:12px;background:var(--card,#fff);color:var(--ink);border:2px solid var(--ink);text-align:left;font-size:14px;line-height:1.5}
.hero .liclink p{margin:6px 0;max-width:none;font-size:14px}.hero .liclink .row{display:flex;gap:8px}.hero .liclink .row button{flex:1;min-height:44px}
</style>""")
open(SRC,'w',encoding='utf8').write(s);print('ok')
