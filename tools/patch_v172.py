#!/usr/bin/env python3
"""12/18 Ken 實機（觀看端）：
1. 比分和球場中間空一塊（留給暫停倒數條）：平常不留，暫停倒數出現時球場再往下移。
2. 「換上哪一位」兩個號碼按鈕黏在一起：分開排。
3. 點下面的自由球員格沒看到可以換的人：可以換的後排格子加明顯外框並閃；自由球員格不能換時（要打完一球、球在進行中）不再是點了沒反應，改成寫原因。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 觀看端實機修正 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one(""".watch .wpend span{flex:1;min-width:0}""",""".watch .wpend span{flex:1;min-width:0}
/* 12/18 觀看端實機修正 */
.watch .wview .wtslot:empty{min-height:0;display:none}
.sheet.wmenu .wlibpick{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:10px;margin:4px 0 8px}
.sheet.wmenu .wlibpick button{min-height:64px;font-size:24px;font-family:var(--num)}
.watch .wview .pc.pk{position:relative;z-index:1;box-shadow:0 0 0 2px #12324F;animation:wpk 1s ease-in-out infinite alternate,wpkline .9s step-end infinite}
@keyframes wpk{from{filter:brightness(1)}to{filter:brightness(1.25)}}
@keyframes wpkline{0%{box-shadow:0 0 0 5px #FFD21F,inset 0 0 0 3px #FFD21F}50%{box-shadow:0 0 0 2px #12324F}} /* 12/18 Ken：格子呼吸保留，外框像記錄台一樣閃 */
@media (prefers-reduced-motion:reduce){.watch .wview .pc.pk{animation:none}}""")
# 自由球員格不要 disabled（點了寫原因）
one("""  h=h.replace(/data-act="libcell"/g,'data-act="wlcell"')""","""  h=h.replace(/(data-act="libcell"[^>]*?) disabled/g,'$1').replace(/(data-act="libback"[^>]*?) disabled/g,'$1');
  h=h.replace(/data-act="libcell"/g,'data-act="wlcell"')""")
one("""      if(wt.lsel&&wt.lsel.team===lk&&wt.lsel.no===lno)wt.lsel=null;else{wt.lsel={team:lk,no:lno};wt.note='點後排要換下的球員';wt.noteUntil=Date.now()+4000}} return true;""",
"""      var lc0=wt.s.sets[wt.s.setNo],lwhy=!lc0||!lc0.started||lc0.ended?'這局沒有在進行':lc0.live?'球在進行中，得分後才能換':lc0.libOut[lk]?'自由球員已經在場上，點「換下」那格換回':!canLib(lc0,lk)?'要打完一球才能再換':'';
      if(lwhy){wt.lsel=null;wt.note=lwhy;wt.noteUntil=Date.now()+4000}
      else if(wt.lsel&&wt.lsel.team===lk&&wt.lsel.no===lno)wt.lsel=null;else{wt.lsel={team:lk,no:lno};wt.note='點閃的後排格子＝要換下的球員';wt.noteUntil=Date.now()+5000}} return true;""")
open(SRC,'w',encoding='utf8').write(s);print('v172 ok')
