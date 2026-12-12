#!/usr/bin/env python3
"""12/12：找出新增的行裡，「//」註解後面還接著程式的地方（註解把後面的程式吃掉，A2-5 就是這樣發生的）。
用法：python3 tools/check-comments.py <比較的 commit> [檔案，預設 beta/index.html]"""
import sys,re,subprocess
base=sys.argv[1];f=sys.argv[2] if len(sys.argv)>2 else 'beta/index.html'
d=subprocess.run(['git','diff',base,'--',f],capture_output=True,text=True).stdout
n=0
for l in d.splitlines():
    if not l.startswith('+') or l.startswith('+++'):continue
    l=l[1:]
    for m in re.finditer(r'(?<![:\'"\\])//',l):
        after=l[m.end():]
        if re.search(r'(;|\}|\)\s*\{|return|if\(|var |function)',after):
            print('註解後面還有程式：',l.strip()[:80],'…',after[:80]);n+=1;break
print('check-comments',('通過' if not n else '有 %d 處'%n));sys.exit(1 if n else 0)
