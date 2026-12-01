#!/usr/bin/env python3
"""12/1 使用者實測後的小改（先跑 patch_v157）：
a 賽程 Deuce 上限：「無上限｜有上限」，選有上限出現三格可以自己改（預設 30・30・20，空著＝那局不限）；存法一樣 dcap="30/30/20"
b 賽程那一場的視窗多一行「搶分上限」；說明改成「按『載入名單』挑出賽球員」
d 「匯入」「選 CSV 檔」這種檔案按鈕，電腦滑鼠移上去變手指
c 資料夾名冊表格的表頭置中（使用者：表頭置中，跟比賽名單一樣）"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'data-cap=' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""<button data-act="sccap" data-v="" aria-pressed="'+!f.dcap+'">無上限</button><button data-act="sccap" data-v="30/30/20" aria-pressed="'+(f.dcap==='30/30/20')+'">30・30・20</button></div></div>""",
    """<button data-act="sccap" data-v="" aria-pressed="'+!f.dcap+'">無上限</button><button data-act="sccap" data-v="on" aria-pressed="'+!!f.dcap+'">有上限</button></div></div>'+(f.dcap?'<div class="scmeta sccapn" role="group" aria-label="每局搶分上限">'+[0,1,2].map(function(i){var v=String(f.dcap).split('/')[i]||'';return '<label for="sc-cap'+i+'"><span>第 '+(i+1)+' 局</span><input id="sc-cap'+i+'" data-cap="'+i+'" type="text" inputmode="numeric" maxlength="2" value="'+esc(v)+'" placeholder="不限"></label>'}).join('')+'</div><p class="muted sccaph">打到這個分數就結束這局（例如 29:29 時下一分得分者勝）；空著＝那局不限。</p>':'')+'""")
one("    case 'sccap': if(x&&x.f){x.f.dcap=b.getAttribute('data-v')||'';x.warn=null} return true;",
    "    case 'sccap': if(x&&x.f){var cv=b.getAttribute('data-v')||'';if(cv==='on')x.f.dcap=x.f.dcap||x.capPrev||'30/30/20';else{if(x.f.dcap)x.capPrev=x.f.dcap;x.f.dcap=''}x.warn=null} return true;")
one("app.addEventListener('input',function(e){var t=e.target,k=t&&t.getAttribute&&t.getAttribute('data-sc'),x=ui.cupSheet;",
    "app.addEventListener('input',function(e){var t=e.target,ci=t&&t.getAttribute&&t.getAttribute('data-cap'),x0=ui.cupSheet; /* 12/1 每局搶分上限 */\n  if(ci!=null&&x0&&x0.f){t.value=t.value.replace(/\\D/g,'').slice(0,2);var pa=String(x0.f.dcap||'').split('/');while(pa.length<3)pa.push('');pa[+ci]=t.value;x0.f.dcap=pa.join('/');if(!x0.f.dcap.replace(/\\//g,''))x0.f.dcap='//';return}});\napp.addEventListener('input',function(e){var t=e.target,k=t&&t.getAttribute&&t.getAttribute('data-sc'),x=ui.cupSheet;")
one(".sccapr{display:flex;align-items:center;gap:8px}",
    ".sccapr{display:flex;align-items:center;gap:8px}.sccapn{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sccapn label{display:flex;flex-direction:column;gap:2px;font-size:13px}.sccapn input{text-align:center;font-family:var(--num);font-size:18px}.sccaph{margin:2px 0 0;font-size:13px}")
one("""(it.court?'　場地：'+esc(it.court):'')+'</p>'+""",
    """(it.court?'　場地：'+esc(it.court):'')+'</p><p class="muted">搶分上限：'+(schedCapText(it.dcap)||'無上限')+'</p>'+""")
one("function schedSheetHtml(x,c,err){",
    "function schedCapText(dc){var a=String(dc||'').split('/').slice(0,3);if(!a.some(function(v){return +v>=5}))return '';return a.map(function(v,i){return '第 '+(i+1)+' 局'+(+v>=5?'搶 '+v:'不限')}).join('・')}\nfunction schedSheetHtml(x,c,err){")
one("開始後在名單頁輸入背號，名冊有的姓名會自動帶出。","開始後在名單頁按「載入名單」，挑這場出賽的球員。")
one(".bktab th,.bktab td{border:1px solid var(--line);padding:5px 8px;text-align:left}",
    ".bktab th,.bktab td{border:1px solid var(--line);padding:5px 8px;text-align:left}.bktab th{text-align:center}")
one(".ghost-file{display:flex;",".ghost-file{cursor:pointer}.ghost-file:hover{filter:brightness(.97)} /* 12/1 電腦滑鼠移上去要變手指 */\n.ghost-file{display:flex;")
one("return c.map(function(v,i){return v?'第 '+(i+1)+' 局搶 '+v:'第 '+(i+1)+' 局 Deuce'}).join('・');",
    "return c.map(function(v,i){return '<span class=\"nowrap\">'+(v?'第 '+(i+1)+' 局搶 '+v:'第 '+(i+1)+' 局 Deuce')+'</span>'}).join('・'); // 12/1 平板橫放不要斷在「局搶／30」中間")
one(".ghost-file{cursor:pointer}",".nowrap{white-space:nowrap}.ghost-file{cursor:pointer}")
open(SRC,'w',encoding='utf8').write(s);print('v158 ok')
