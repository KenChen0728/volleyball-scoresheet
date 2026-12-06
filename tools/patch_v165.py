#!/usr/bin/env python3
"""12/7 測試版（使用者：不用等，直接上測試版）：
1. 「第 N 局開始前確認」先發球那一隊寫出發球的人（「先發球 21 號」），按確認前就能跟場上拿球的人對（12/6 先發球隊記反，第一球才發現）。
2. 同一個視窗的灰字只留一句「照第一裁判決定的時間填。」，延誤原因的標題縮短（健檢 11/23：手機橫放、小手機會擠到按鈕）。
3. 判罰選了一隊後，另一隊不要淡到看不清楚（健檢 11/23：對比 1.95）：不用半透明，改成顏色變灰（去飽和），字一樣清楚。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/7 先發球的人 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""<small>'+(c.serve===k?'先發球':'&nbsp;')+'</small></div>'}""",
    """<small>'+(c.serve===k?'先發球'+(c.lineups[k][0]!=null?' <b class="csno">'+c.lineups[k][0]+'</b> 號':''):'&nbsp;')+'</small></div>'} /* 12/7 先發球的人 */""")
one('<p class="muted">照老師或第一裁判決定的時間填。之後各局的時間照實際打了多久往後算。</p>','<p class="muted">照第一裁判決定的時間填。</p>')
one("'<p class=\"subhint\">比表定 '+esc(s.info.time)+' 晚開始時，記事欄寫的延誤原因</p>","'<p class=\"subhint\">晚於表定 '+esc(s.info.time)+' 的原因（寫進記事欄）</p>")
one(".teampick.picked button{opacity:.4}",".teampick.picked button{opacity:1;filter:saturate(.2)} /* 12/7 不要淡到看不清楚 */\n.teampick.picked button[aria-pressed=\"true\"]{filter:none}")
one(".teampick .t2{background:var(--t2-j);color:var(--t2-jt)}",".teampick .t2{background:var(--t2-j);color:var(--t2-jt)}\n.cf small .csno{font-size:1.35em;font-family:var(--num)}")
open(SRC,'w',encoding='utf8').write(s);print('v165 ok')
