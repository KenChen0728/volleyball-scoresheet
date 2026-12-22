#!/usr/bin/env python3
"""12/20 Ken「照建議做」：公開測試版 beta/ 改由私人版（volleyball-scoresheet-preview app/index.html）產生，私人版要接手公開版。
- VB_PRIVATE 改成 false：不顯示「私人測試版」標籤；新介面、新功能由 VB_V2 控制，照樣開
- 放回正式 Firebase 設定（tools/prod-env-block.txt；跟正式版 index.html 的 FB_CFG 同一個專案，公開鑰匙跟 lic/ 同一把，授權碼仍是關的）
- 標題改成「排球電子記錄表（測試版）」；存檔 key 維持 nanshe-scoresheet-beta（現在測試版裡的比賽照樣打得開）
- 圖示：私人版的 icons/v2-test/ 一起複製
- 正式版 index.html 不動（正式版照舊用 sh tools/t1218-prod.sh prod）
用法：python3 tools/beta-from-private.py <私人 repo 路徑>"""
import os,re,sys,shutil,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=sys.argv[1] if len(sys.argv)>1 else '/home/claude/volleyball-scoresheet-preview'
s=open(os.path.join(P,'app','index.html'),encoding='utf8').read()
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("var VB_PRIVATE=true;","var VB_PRIVATE=false;")
one("  prod:null, // 私人產物不含正式設定\n",open(os.path.join(R,'tools','prod-env-block.txt'),encoding='utf8').read())
one("<title>排球電子記錄表｜私人測試版</title>","<title>排球電子記錄表（測試版）</title>")
assert "var VB_TESTHOOK=false;" in s,'測試替身沒關'
assert "var KEY='nanshe-scoresheet-beta';" in s,'存檔 key 不對'
assert "'nanshe-scoresheet-v1'" not in s,'不能碰正式版的存檔'
m=re.search(r"var BUILD='測試版 ([0-9.]+)';",s); assert m,'版本號'
ver=m.group(1)
open(os.path.join(R,'beta','index.html'),'w',encoding='utf8').write(s)
sys.path.insert(0,os.path.join(R,'tools'));import vernum
open(os.path.join(R,'beta','version.json'),'w',encoding='utf8').write(vernum.version_json(ver))
# 12/22 拆出去的圖（小球、使用說明截圖）一起複製
for f in ('mascot-img.js','help-img.js'):
    src=os.path.join(P,'app',f)
    if os.path.exists(src):shutil.copy(src,os.path.join(R,'beta',f))
d=os.path.join(R,'icons','v2-test');os.makedirs(d,exist_ok=True)
for f in os.listdir(os.path.join(P,'icons','v2-test')):shutil.copy(os.path.join(P,'icons','v2-test',f),os.path.join(d,f))
# 正式設定要跟正式版一樣
o=open(os.path.join(R,'index.html'),encoding='utf8').read()
fb=re.search(r"var FB_CFG=(\{[^}]*\})",o).group(1)
for k in ('apiKey','projectId','databaseURL','appId','authDomain'):
    a=re.search(k+r":'([^']+)'",s); b=re.search(k+r":'([^']+)'",fb)
    assert a and b and a.group(1)==b.group(1),('正式設定對不上',k)
s2=open(os.path.join(R,'beta','index.html'),encoding='utf8').read()
if 'icons/icon2-512.png' in s2:open(os.path.join(R,'beta','index.html'),'w',encoding='utf8').write(s2.replace('volleyball-scoresheet/icons/icon2-512.png','volleyball-scoresheet/icons/v2-test/icon-512.png')) # 12/21 Ken：測試版用深色圖示
# 12/22 21:13 Ken：測試版按「安裝成桌面應用程式」只跳出說明 → 測試版沒有 manifest，Chrome 不讓裝。給測試版自己的 manifest（範圍只有 beta/，和正式版分開裝）
mf={"name":"排球電子記錄表（測試版）","short_name":"記錄表測試","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#12324F","theme_color":"#12324F","lang":"zh-Hant",
 "icons":[{"src":"../icons/v2-test/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"../icons/v2-test/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"../icons/v2-test/icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}],
 "description":"排球電子記錄表的測試版，新功能先在這裡試","orientation":"any"}
open(os.path.join(R,'beta','manifest.webmanifest'),'w',encoding='utf8').write(json.dumps(mf,ensure_ascii=False,indent=2))
s3=open(os.path.join(R,'beta','index.html'),encoding='utf8').read()
s3=s3.replace('<meta name="apple-mobile-web-app-title" content="排球記錄表">','<meta name="apple-mobile-web-app-title" content="記錄表測試">') # iPhone 主畫面名稱和正式版分開
if 'rel="manifest"' not in s3:
    i=s3.index('<link rel="apple-touch-icon"');s3=s3[:i]+'<link rel="manifest" href="manifest.webmanifest">\n'+s3[i:]
open(os.path.join(R,'beta','index.html'),'w',encoding='utf8').write(s3)
print('beta ok 測試版',ver,len(s)//1024,'KB')
