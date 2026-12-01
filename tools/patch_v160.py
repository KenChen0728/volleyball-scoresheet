#!/usr/bin/env python3
"""12/1 登錄單全螢幕：100% 時整張放得進畫面（電腦、平板橫放原本只對齊寬度，下半張要捲），放大時再照寬度放大。先跑 patch_v159。
另外：印登錄單的清單勾選或取消時，清單不要跳回最上面。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function rgW(' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("""<div class="whsc" data-pz="rg" data-n="'+ps.length+'"><div class="whin" style="width:'+z*100+'%">""",
    """<div class="whsc" data-pz="rg" data-n="'+ps.length+'" data-ar="'+(p.w/p.h).toFixed(4)+'"><div class="whin" style="width:'+rgW(z,p.w/p.h)+'">""")
one("function regBar(x,n,i,id){",
    "/* 12/1 整張放得進畫面：寬度取「畫面寬」和「畫面高 × 長寬比」較小的，再乘放大倍數 */\nfunction rgW(z,ar){return 'min('+(z*100)+'%,calc((100dvh - 124px - var(--safe-top,0px) - env(safe-area-inset-bottom,0px)) * '+(+ar).toFixed(4)+' * '+z+'))'}\nfunction regBar(x,n,i,id){")
one("pz.z=z;inn.style.width=z*100+'%';","pz.z=z;var ar=pz.el.getAttribute('data-ar');inn.style.width=ar?rgW(z,ar):z*100+'%';")
one(".rgv .whin{justify-self:start}",".rgv .whin{justify-self:start;margin-inline:auto}")
one("var roll=['.home','.homebody','.page'],keep=","var roll=['.home','.homebody','.page','.sheet .pplist'],keep=") # 12/1 印登錄單勾選一場，清單不要跳回最上面
open(SRC,'w',encoding='utf8').write(s);print('v160 ok')
