#!/usr/bin/env python3
"""11/29 上正式版前補使用教學：得分（公正實線框）重截；名單加一張「載入名單、挑出賽球員」。圖由 tools/help1129.js 截、存在 tools/help1129/。先跑 patch_v147。"""
import base64,io,json,os,sys
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '"rosterload"' in s:sys.exit('already patched')
def webp(path,width=560,q=60):
    i=Image.open(path).convert('RGB')
    if i.width>width:i=i.resize((width,int(i.height*width/i.width)),Image.LANCZOS)
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6);return b.getvalue()
T=';/*help1128*/'
i=s.index('var HELP_IMG=');j=s.index(T,i)
imgs=json.loads(s[i+len('var HELP_IMG='):j])
for k in ['point','rosterload']:
    imgs[k]='data:image/webp;base64,'+base64.b64encode(webp(os.path.join(R,'tools','help1129',k+'.png'))).decode()
s=s[:i]+'var HELP_IMG='+json.dumps(imgs)+s[j:]
H0=s.index('var HELP=');H1=s.index(';\n',H0);H=json.loads(s[H0+9:H1])
g=[x for x in H if x['id']=='roster'][0];cs=g['cards'];n=[c['img'] for c in cs].index('rosterbook')
cs.insert(n,{'img':'rosterload','t':'載入名單、挑出賽球員','d':'隊名下面按「載入○○名單」，照球隊交的紙本點這場出賽的背號（可以全選），沒列出的號碼在下面補，按「確定」放進名單，姓名自動帶出；隊長、自由球員再自己指定。隊名還沒打可以按「選隊伍、載入名單」從清單挑。沒交名冊的隊伍，比完一場背號會自動存進名冊，下一場就能載入。'})
cs[n+1]['d']='也可以直接在「號碼」格輸入背號，名冊有的姓名會自動帶出。名冊沒有的號碼照樣加入，上面會列出來，問過裁判組後按「對照名冊」，可以加進名冊或從名冊選人（換號碼、補背號）。打完的比賽，名冊後來補了背號，結果頁會出現「從名冊補姓名」。'
s=s[:H0]+'var HELP='+json.dumps(H,ensure_ascii=False)+s[H1:]
open(SRC,'w',encoding='utf8').write(s);print('ok')
