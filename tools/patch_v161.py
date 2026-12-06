#!/usr/bin/env python3
"""12/7 南社盃回饋：
1. 局結束的比賽結果表，「總計」那一列（各局加總、總分鐘）和比賽結束時間、全場時間，等整場比賽結束才寫（記錄員照畫面抄，第 1 局就把總計抄上去）。
2. 隊長格（球場下面）裡的號碼不畫圈：觀看畫面 11/28 已經拿掉，記錄台也一樣（場上的隊長照舊畫圈）。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/7 總計等比賽結束 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 協會記錄表（局結束畫面、整張、存檔都用這個）
one("  if(any){var y4=(R[3]+R[4])/2,a=sum[A],b=sum[B];",
    "  /* 12/7 總計等比賽結束 */\n  if(any&&matchOver(s)){var y4=(R[3]+R[4])/2,a=sum[A],b=sum[B];")
one("var st=I.actual||'',en=[3,2,1].filter(function(n){return s.sets[n].endAt})[0],ehm=",
    "var st=I.actual||'',en=matchOver(s)?[3,2,1].filter(function(n){return s.sets[n].endAt})[0]:0,ehm=")
# 簡易結果表（協會記錄表關掉時用）
one("  var a=sum[A],b=sum[B];\n  var I=s.info,dp=",
    "  var a=sum[A],b=sum[B],mo=matchOver(s);if(!mo){en='';total='';mins=''}\n  var I=s.info,dp=")
one("""+rows+'<tr class="ptot"><td>'+a.to+'</td><td>'+a.su+'</td><td>'+a.w+'</td><td>'+a.pt+'</td><td class="pset"><small>各局加總</small><br>'+mins+' 分</td><td>'+b.pt+'</td><td>'+b.w+'</td><td>'+b.su+'</td><td>'+b.to+'</td></tr></table>""",
    """+rows+(mo?'<tr class="ptot"><td>'+a.to+'</td><td>'+a.su+'</td><td>'+a.w+'</td><td>'+a.pt+'</td><td class="pset"><small>各局加總</small><br>'+mins+' 分</td><td>'+b.pt+'</td><td>'+b.w+'</td><td>'+b.su+'</td><td>'+b.to+'</td></tr>':'<tr class="ptot"><td></td><td></td><td></td><td></td><td class="pset"><small>各局加總</small><br>比賽結束才寫</td><td></td><td></td><td></td><td></td></tr>')+'</table>""")
# 隊長格不畫圈
one("""<span class="lno">隊長</span><b'+(cap!=null&&!plain?' class="circ"':'')+'>'""","""<span class="lno">隊長</span><b>'""")
open(SRC,'w',encoding='utf8').write(s);print('v161 ok')
