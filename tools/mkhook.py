#!/usr/bin/env python3
"""12/7 自動測試用：複製一份網頁，加一個 window.__T（在程式裡面 eval），測試才能直接讀狀態、呼叫函式。正式檔案不動。
用法：python3 tools/mkhook.py 來源.html 輸出.html"""
import sys
s=open(sys.argv[1],encoding='utf8').read()
a="(function(){\n'use strict';\n"
assert s.count(a)>=1
s=s.replace(a,a+"window.__T=function(src){return eval(src)};\n",1)
# 12/12：正式檔案的測試替身是關的（VB_TESTHOOK=false），只有這份測試副本打開
h="var VB_TESTHOOK=false;"
if h in s: s=s.replace(h,"var VB_TESTHOOK=true;",1)
open(sys.argv[2],'w',encoding='utf8').write(s)
