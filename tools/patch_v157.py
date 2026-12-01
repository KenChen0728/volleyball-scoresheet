#!/usr/bin/env python3
"""12/1 協會記錄表「場地：第＿場地」：場地名稱是「室內場A」這種時，格子太小被縮成很小的字，讀起來像「第室內場A場地」。
改成只印最後的代號（A、B、5、五）→「第 A 場地」；看不出代號的照舊。先跑 patch_v156。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function ctCourt(' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("function ctHead(s,blank){",
 "function ctCourt(v){v=String(v||'').trim().replace(/^第\\s*/,'').replace(/\\s*(場地|場)$/,'');var m=v.match(/^.*[場館]\\s*([A-Za-z0-9０-９Ａ-Ｚ一二三四五六七八九十]{1,3})$/);return m?m[1]:v} // 12/1 室內場A → A\nfunction ctHead(s,blank){")
one("o+=ctFit(g.court[0],g.court[1],g.court[2],String(I.court||'').replace(/^第\\s*/,'').replace(/\\s*(場地|場)$/,''),14);",
    "o+=ctFit(g.court[0],g.court[1],g.court[2],ctCourt(I.court),14);")
open(SRC,'w',encoding='utf8').write(s);print('v157 ok')
