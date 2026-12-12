#!/usr/bin/env python3
"""12/12 測試替身檢查器的自我測試：正式檔案、私人產物要通過；測試副本和各種「偷開」寫法要被擋下。
用法：python3 tools/compat1211/hooks-selftest.py beta/index.html <私人產物> <mkhook 測試副本>"""
import sys,importlib.util,os
sp=importlib.util.spec_from_file_location('ch',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','check-hooks.py'));ch=importlib.util.module_from_spec(sp);sp.loader.exec_module(ch)
beta,priv,hook=[open(f,encoding='utf-8').read() for f in sys.argv[1:4]]
A="var VB_TESTHOOK=false;"
cases=[('正式檔案',beta,True),('私人產物',priv,True),('mkhook 測試副本',hook,False),
 ('宣告改成 true',beta.replace(A,"var VB_TESTHOOK=true;"),False),
 ('之後再設定一次',beta.replace(A,A+"VB_TESTHOOK=true;"),False),
 ('用 ||= 打開',beta.replace(A,A+"VB_TESTHOOK||=1;"),False),
 ('window.__T 入口',beta.replace(A,A+"window.__T=function(){};"),False),
 ("window['__T'] 入口",beta.replace(A,A+"window['__T']=1;"),False),
 ('沒擋住的 __VB_FB',beta.replace(A,A+"var x=window.__VB_FB;"),False),
 ("沒擋住的 window['__VB_LICDB']",beta.replace(A,A+"var y=window['__VB_LICDB'];"),False),
 ('同一行第二個沒擋住',beta.replace(A,A+"var z=VB_TESTHOOK&&window.__VB_ENVNAME||window.__VB_ENVNAME;"),False)]
bad=0
for n,s,want in cases:
    got=not ch.check(s);okk=got==want;bad+=not okk
    print(('ok   ' if okk else 'FAIL ')+n+('：通過' if got else '：擋下'))
print('hooks-selftest',len(cases)-bad,'ok',bad,'fail');sys.exit(1 if bad else 0)
