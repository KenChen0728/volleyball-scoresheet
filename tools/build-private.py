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

# 檢查：從原始檔的 VB_ENVS.prod 解析出所有正式設定值和正式公開鑰匙，產物裡一個都不能有（不只查固定字串）
src_text = open(src, encoding='utf-8').read()
m = re.search(r"  prod:\{cfg:(\{[^{}]*\}),\n    pub:(\{[^{}]*\})\}", src_text)
if not m:
    sys.exit('原始檔找不到正式設定')
vals = re.findall(r"'([^']+)'", m.group(1)) + re.findall(r'"(?:x|y)":"([^"]+)"', m.group(2))
if len(vals) < 8:
    sys.exit('正式設定解析不完整：%d' % len(vals))
PROD_MARKS = vals + ['volleyball-scoresheet-71eb3', 'nanshe-scoresheet-v1']
bad = [v for v in PROD_MARKS if v in s]
if bad:
    sys.exit('產物裡還有正式設定：%s' % bad)
print('已檢查 %d 個正式設定值' % len(PROD_MARKS))
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import importlib.util
_sp=importlib.util.spec_from_file_location('check_hooks',os.path.join(os.path.dirname(os.path.abspath(__file__)),'check-hooks.py'));_m=importlib.util.module_from_spec(_sp);_sp.loader.exec_module(_m)
_e=_m.check(s)
if _e:
    sys.exit('產物的測試替身檢查不通過：'+'；'.join(_e))
open(out, 'w', encoding='utf-8').write(s)
print('ok', out)
