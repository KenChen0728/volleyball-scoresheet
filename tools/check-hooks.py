#!/usr/bin/env python3
"""12/12 部署前檢查：要部署的檔案裡，測試替身一定是關的。
- `var VB_TESTHOOK=false;` 只能有這一處，之後不能再被設定
- 沒有 __T 測試入口（window.__T、window['__T'] 等寫法都算）
- 每一處 window.__VB_FB／__VB_LICDB／__VB_ENVNAME（含 window['…'] 寫法）前面都要緊接著 VB_TESTHOOK&&
用法：python3 tools/check-hooks.py 檔案...（tools/build-private.py 也呼叫這裡的 check()）"""
import sys,re
HOOKS=['__VB_FB','__VB_LICDB','__VB_ENVNAME']
def check(s):
    errs=[]
    if s.count('var VB_TESTHOOK=false;')!=1: errs.append('沒有剛好一處 var VB_TESTHOOK=false;')
    sets=re.findall(r'VB_TESTHOOK\s*(?:=(?!=)|\+=|\|\|=|&&=)',s)
    if len(sets)!=1: errs.append('VB_TESTHOOK 被設定了 %d 次（只能宣告一次）'%len(sets))
    if re.search(r'window\s*(?:\.\s*__T\b|\[\s*[\'"]__T[\'"]\s*\])|\b__T\s*=(?!=)',s): errs.append('有 __T 測試入口')
    for h in HOOKS:
        for m in re.finditer(r'window\s*(?:\.\s*'+h+r'\b|\[\s*[\'"]'+h+r'[\'"]\s*\])',s):
            if not re.search(r'VB_TESTHOOK\s*&&\s*(?:typeof\s+)?$',s[max(0,m.start()-30):m.start()]):
                ln=s.count('\n',0,m.start())+1;errs.append('%s 第 %d 行沒有 VB_TESTHOOK&& 擋住'%(h,ln))
    return errs
if __name__=='__main__':
    bad=0
    for f in sys.argv[1:]:
        e=check(open(f,encoding='utf-8').read());print(f,'通過' if not e else '不通過：'+'；'.join(e[:5]));bad+=bool(e)
    sys.exit(1 if bad else 0)
