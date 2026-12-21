#!/usr/bin/env python3
# 12/22：公開測試版的 version.json 一定要和 beta/index.html 的版本號一樣，不然打開就一直跳「有新版本」。
# 用法：發布公開測試版前執行 python3 tools/check-beta-version.py（不一致會回傳 1）
import json,re,sys,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html=open(os.path.join(root,'beta','index.html'),encoding='utf-8').read()
m=re.search(r"var BUILD='測試版 (\d{4}\.\d{2}\.\d{2}\.\d+)'",html)
v=json.load(open(os.path.join(root,'beta','version.json'),encoding='utf-8')).get('ver')
if not m or m.group(1)!=v:
    print('公開測試版版本號對不上：index.html',m and m.group(1),'version.json',v);sys.exit(1)
print('公開測試版版本號一致',v)
