#!/usr/bin/env python3
"""12/7 南社盃回饋：記錄員是新手、沒有標舉球員時，二裁（一裁）在觀看的手機上自己標。
- 觀看畫面點球場上的號碼：標出／取消舉球員（一隊最多兩位，自由球員不能標）。
- 只存在這支手機（照比賽分開記），不會改記錄台的紀錄；記錄台有標的照樣顯示，這支手機改過的那一隊以這支手機為準。
- 局間、等開局的畫面寫一句提示。點了的回饋浮在畫面上方幾秒（原本插在上面會把球場往下推，平板橫放切到下面）。球場以外的地方（比分、自由球員、暫停替補）一樣不能點。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function wtSetters(' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 本機的舉球員標示
one("function watchBoard(s){",
    """/* 12/7 觀看端自己標舉球員：只存在本機，照比賽 id 分開，不上傳、不改記錄台 */
var WSET_KEY=KEY+'-wset';
function wtSetAll(){try{var o=JSON.parse(localStorage.getItem(WSET_KEY));return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return {}}}
function wtSetters(s){var o=wtSetAll()[wt&&wt.mid||''];if(!o)return s;
  function pick(k){return Array.isArray(o[k])?o[k].filter(function(n){return typeof n==='number'}):(s.setters&&s.setters[k])||[]}
  return Object.assign({},s,{setters:{t1:pick('t1'),t2:pick('t2')}})}
function wtSetToggle(k,no){var s=wt&&wt.s;if(!s||!wt.mid)return;var t=s.teams[k],nm=tName(s,k);
  function note(x){wt.note=x;wt.noteUntil=Date.now()+4000}
  if(t.liberos.indexOf(no)>=0){note('自由球員不能標成舉球員');return}
  var cur=wtSetters(s).setters[k]||[],on=cur.indexOf(no)<0;
  if(on&&cur.length>=2){note(nm+' 已標兩位舉球員（'+cur.join('、')+' 號），先點其中一位取消');return}
  var all=wtSetAll(),e=all[wt.mid]||{};e[k]=cur.filter(function(q){return q!==no});if(on)e[k].push(no);e.at=Date.now();all[wt.mid]=e;
  var ids=Object.keys(all).sort(function(a,b){return (all[b].at||0)-(all[a].at||0)});ids.slice(30).forEach(function(id){delete all[id]}); // 只留最近 30 場
  try{localStorage.setItem(WSET_KEY,JSON.stringify(all))}catch(er){}
  note((on?'本機標出 ':'本機取消 ')+nm+' '+no+' 號舉球員（記錄台不變）')}
function watchBoard(s){s=wtSetters(s);""")
one("""  return '<div class="wview" inert><div class="wtop">'+tn(L)""","""  cells=cells.replace(/data-act="pcell"/g,'data-act="wpcell"'); // 12/7 球場可以點：標舉球員
  return '<div class="wview"><div class="wtop" inert>'+tn(L)""")
one("""    '<div class="wsc"><b class="'+L+'">'+c.score[L]+'</b>'+srvC+'<b class="'+R+'">'+c.score[R]+'</b></div>'+ban+'<div class="wtslot">'+tm+'</div>'+""",
    """    '<div class="wsc" inert><b class="'+L+'">'+c.score[L]+'</b>'+srvC+'<b class="'+R+'">'+c.score[R]+'</b></div>'+ban+'<div class="wtslot" inert>'+tm+'</div>'+""")
one("""</div><div class="strips">'+libStrip(s,L,false,true)+libStrip(s,R,true,true)+'</div><div class="wcounts">'+cnt(L)+cnt(R)+'</div></div>';""",
    """</div><div class="strips" inert>'+libStrip(s,L,false,true)+libStrip(s,R,true,true)+'</div><div class="wcounts" inert>'+cnt(L)+cnt(R)+'</div></div>';""")
one("""  var ban=win?'<p class="wban">""","""  var ban=win?'<p class="wban" inert>""")
# 局間提示
one("""'<p class="wnext">等第 '+n+' 局開始</p>'+wtSetRows(s,L,R)+'</div>';""",
    """'<p class="wnext">等第 '+n+' 局開始</p>'+wtSetRows(s,L,R)+'<p class="muted wstip">比賽中點球場上的號碼，可以在本機標出舉球員</p></div>';""")
one("""<p class="muted">等第 1 局開始</p></div>';""","""<p class="muted">等第 1 局開始</p><p class="muted wstip">比賽中點球場上的號碼，可以在本機標出舉球員</p></div>';""")
# 點了
one("    case 'wremok': if(wt)wt.remind=null; return true;\n",
    "    case 'wremok': if(wt)wt.remind=null; return true;\n    case 'wpcell': if(wt&&wt.s){var wc=wt.s.sets[wt.s.setNo],wno=courtPlayer(wc,b.getAttribute('data-team'),Number(b.getAttribute('data-pos')));if(wno!=null)wtSetToggle(b.getAttribute('data-team'),wno)} return true; // 12/7\n")
one(".wnote{flex:none;",".wstip{font-size:14px;margin:12px 0 0;text-align:center}\n.wnote{flex:none;")
# 觀看畫面的提示改成浮在上面（不把球場往下推，平板橫放才不會切到下面的暫停替補）
one(".wstip{font-size:14px;margin:12px 0 0;text-align:center}\n",".wstip{font-size:14px;margin:12px 0 0;text-align:center}\n.watch .wnote{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--safe-top,0px) + 58px);z-index:95;width:max-content;max-width:min(560px,calc(100vw - 32px));background:var(--ink);color:var(--bg);padding:10px 16px;border:0;border-radius:12px;font-size:15px;line-height:1.4;box-shadow:0 4px 16px rgba(0,0,0,.25);pointer-events:none} /* 12/7 */\n")
open(SRC,'w',encoding='utf8').write(s);print('v164 ok')
