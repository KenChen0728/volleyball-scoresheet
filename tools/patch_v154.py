#!/usr/bin/env python3
r"""11/30 畫面健檢（app-checkup）小修。先跑 patch_v153。
a 名單：表頭多「備註」一欄，每一列不再重複灰字「備註」（需要時才出現）
b 平板橫放主畫面：右邊內容比畫面高時，上面被切掉、捲不上去（「繼續上一場」那張卡片看不到）
  原因：flex 置中＋超出高度。改成第一個／最後一個 margin auto，內容少時一樣置中，多時從頂端開始捲
d 「改成下午 16:00」按鈕不折行
c 賽程列：場地名稱本身有「場」「館」（例如「室內場A」）就不再加「場地：」，手機上一行放得下"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 11/30 健檢 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""h+='<div class="ch t1"><span>號碼</span><span>姓名</span></div><div class="ch"><span>號碼</span><span>姓名</span></div>';""",
    """h+='<div class="ch t1"><span>號碼</span><span>姓名</span><span>備註</span></div><div class="ch"><span>號碼</span><span>姓名</span><span>備註</span></div>';""")
one("""placeholder="'+(p&&(!t.locked||late)?'備註':'')+'" maxlength="6\"""","""maxlength="6\"""")
one("@media (orientation:landscape) and (min-width:640px){.homebody{justify-content:center}}",
    "@media (orientation:landscape) and (min-width:640px){.homebody>:first-child{margin-top:auto}.homebody>:last-child{margin-bottom:auto}} /* 11/30 不用 justify-content:center：內容超出時上面會被切掉 */")
one("/* 11/30 備註、挑自由球員、時間鍵、deuce 上限 */\n.rr{grid-template-columns:42px minmax(0,1fr) 3.4em}",
    "/* 11/30 備註、挑自由球員、時間鍵、deuce 上限 */\n.rr{grid-template-columns:42px minmax(0,1fr) 3.4em}\n/* 11/30 健檢 */\n.ch{grid-template-columns:42px minmax(0,1fr) 3.4em}\n.earlyw button{white-space:nowrap}")
one("function schedSideHtml(q){","/* 11/30 場地名稱本身就看得出是場地（室內場A、體育館）就不加「場地：」 */\nfunction courtLbl(c){c=String(c||'');return /[場館]/.test(c)?c:'場地：'+c}\nfunction schedSideHtml(q){")
for a in ["(x.court&&!cupView.court?'・場地：'+esc(x.court):'')","(it.court?'・場地：'+esc(it.court):'')"]:
    n=s.count(a);assert n>=1,(n,a);s=s.replace(a,a.replace("'・場地：'+esc(","'・'+esc(courtLbl(").replace("court):'')","court)):'')"))
open(SRC,'w',encoding='utf8').write(s);print('v154 ok')
