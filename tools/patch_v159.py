#!/usr/bin/env python3
"""12/1 登錄單的地點、承辦城市：先用資料夾設的（v156），沒有才照這個資料夾上一場。先跑 patch_v158。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/1 登錄單地點 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
one("  if(prev){inf.place=prev.info.place||'';inf.city=prev.info.city||''} // 地點照這個資料夾上一場",
    "  if(prev){inf.place=prev.info.place||'';inf.city=prev.info.city||''} // 地點照這個資料夾上一場\n  var cw=c?cupWhere(c):null;if(cw&&cw.place)inf.place=cw.place;if(cw&&cw.city)inf.city=cw.city; /* 12/1 登錄單地點 */")
open(SRC,'w',encoding='utf8').write(s);print('v159 ok')
