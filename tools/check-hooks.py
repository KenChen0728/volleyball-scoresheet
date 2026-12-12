#!/usr/bin/env python3
"""12/12 部署前檢查：要部署的檔案裡，測試替身一定是關的（VB_TESTHOOK=false），也沒有 __T 測試入口。
用法：python3 tools/check-hooks.py beta/index.html [app/index.html ...]"""
import sys,re
bad=0
for f in sys.argv[1:]:
    s=open(f,encoding='utf-8').read()
    errs=[]
    if s.count('var VB_TESTHOOK=false;')!=1: errs.append('VB_TESTHOOK 不是 false')
    if 'window.__T=' in s: errs.append('有 __T 測試入口')
    for h in ['__VB_FB','__VB_LICDB','__VB_ENVNAME']:
        for m in re.finditer(r'window\.'+h, s):
            line=s[s.rfind('\n',0,m.start())+1:s.find('\n',m.start())]
            if 'VB_TESTHOOK&&' not in line: errs.append(h+' 沒有被 VB_TESTHOOK 擋住：'+line.strip()[:80])
    print(f, '通過' if not errs else '不通過：'+'；'.join(errs))
    bad+=bool(errs)
sys.exit(1 if bad else 0)
