#!/usr/bin/env python3
"""12/18 Ken 實機：記錄台可能沒看到提示，觀看端送出自由球員後就先在自己手機上換好（只在這支手機），
記錄台按「不記」或觀看端按「取消」就換回來；記錄台記入後照記錄台。
- 只在觀看那支手機顯示，不改記錄台、不改正式紀錄。
- 換上：被換下的人還在後排才照換；輪到前排、局換了就自動不顯示（以記錄台為準）。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 觀看端先換 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""function watchBoard(s){var u0=ui.lib;""","""/* 12/18 觀看端先換：wt.lov＝送出還沒回覆的自由球員上下，畫面先照換（只在這支手機） */
function wtLibOverlay(s){var o=wt&&wt.lov;if(!o)return s;var c=s.sets[s.setNo];
  if(!c||o.set!==s.setNo||!c.started||c.ended){wt.lov=null;return s}
  var cur=c.cur[o.team].slice(),k=o.team,lo=null;
  if(o.k==='in'){var ix=cur.indexOf(o.no);if(c.libOut[k]||ix<0||cur.indexOf(o.lib)>=0){wt.lov=null;return s} // 記錄台已經換了或狀況變了
    var pos=-1;for(var p=0;p<6;p++)if(courtIdx(c,k,p)===ix)pos=p;if([0,4,5].indexOf(pos)<0){wt.lov=null;return s}
    cur[ix]=o.lib;lo={no:o.no,idx:ix}}
  else{var li=cur.indexOf(o.lib);if(!c.libOut[k]||li<0){wt.lov=null;return s}cur[li]=c.libOut[k].no;lo=null}
  var c2=Object.assign({},c,{cur:Object.assign({},c.cur),libOut:Object.assign({},c.libOut)});c2.cur[k]=cur;c2.libOut[k]=lo;
  var sets=Object.assign({},s.sets);sets[s.setNo]=c2;return Object.assign({},s,{sets:sets})}
function watchBoard(s){s=wtLibOverlay(s);var u0=ui.lib;""")
# 送出成功就先換；回覆、取消就清掉
one("""then(function(){wt.pend={id:p.id,txt:tName(s,p.team)+' '+ptx,at:Date.now()};wt.note='';render()},""",
"""then(function(){wt.pend={id:p.id,txt:tName(s,p.team)+' '+ptx,at:Date.now()};wt.lov={id:p.id,k:p.k,team:p.team,set:p.set,no:p.no,lib:p.lib};wt.note='';render()},""")
one("""  if(pr&&pr.id===wt.pend.id){""","""  if(pr&&pr.id===wt.pend.id&&wt.lov&&wt.lov.id===pr.id&&pr.r!=='ok')wt.lov=null; /* 12/18 不記：換回來 */
  if(pr&&pr.id===wt.pend.id){""")
one("""    case 'wpcancel': if(wt&&wt.pend){wt.pend=null;""","""    case 'wpcancel': if(wt&&wt.pend){wt.pend=null;wt.lov=null;""")
open(SRC,'w',encoding='utf8').write(s);print('v173 ok')
