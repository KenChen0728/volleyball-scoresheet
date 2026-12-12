#!/usr/bin/env python3
"""12/12 私人預覽產物：從 beta/index.html 做出 app/index.html。
- VB_PRIVATE 改成 true：畫面顯示「私人測試版」標籤
- 拿掉正式 Firebase 設定和正式授權公開鑰匙（產物裡完全沒有正式專案的字串）
- 瀏覽器標題改成「排球電子記錄表｜私人測試版」
用法：python3 tools/build-private.py beta/index.html <輸出 app/index.html>
"""
import re, sys
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def one(pat, new, flags=0):
    global s
    s2, n = re.subn(pat, new, s, count=0, flags=flags)
    if n != 1:
        sys.exit('找不到或不只一處：%s（%d）' % (pat, n))
    s = s2

one(r"var VB_PRIVATE=false;", "var VB_PRIVATE=true;")
one(r"  prod:\{cfg:\{[^{}]*\},\n    pub:\{[^{}]*\}\},\n", "  prod:null, // 私人產物不含正式設定\n")
one(r"<title>排球電子記錄表（測試版）</title>", "<title>排球電子記錄表｜私人測試版</title>")

# 檢查：正式專案的字串、正式公開鑰匙都不能出現
PROD_MARKS = ['volleyball-scoresheet-71eb3', 'HUuQlxPdwa7uSMreOcJX32XLKOfRohLH5bAqh5_2zXA', 'AIzaSyD8bEaESPE2Ecu4jpyEtGFiim5Vgl1ksf4', '806475506419']
bad = [m for m in PROD_MARKS if m in s]
if bad:
    sys.exit('產物裡還有正式設定：%s' % bad)
open(out, 'w', encoding='utf-8').write(s)
print('ok', out)
