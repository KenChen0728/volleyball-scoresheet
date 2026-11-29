#!/usr/bin/env python3
"""11/30 使用教學補新功能：挑球員的「一般球員｜自由球員」、球員備註、比賽時間數字鍵（24 小時制、凌晨提醒）、
賽程的 deuce 上限、賽程時間改數字鍵。圖由 tools/help1130.js 截、存在 tools/help1130/。先跑 patch_v154。"""
import base64,io,json,os,sys
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '"itime"' in s:sys.exit('already patched')
def webp(path,width=560,q=60):
    i=Image.open(path).convert('RGB')
    if i.width>width:i=i.resize((width,int(i.height*width/i.width)),Image.LANCZOS)
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6);return b.getvalue()
T=';/*help1128*/'
i=s.index('var HELP_IMG=');j=s.index(T,i)
imgs=json.loads(s[i+len('var HELP_IMG='):j])
for k in ['rosterload','itime']:
    imgs[k]='data:image/webp;base64,'+base64.b64encode(webp(os.path.join(R,'tools','help1130',k+'.png'))).decode()
s=s[:i]+'var HELP_IMG='+json.dumps(imgs)+s[j:]
H0=s.index('var HELP=');H1=s.index(';\n',H0);H=json.loads(s[H0+9:H1])
G={g['id']:g for g in H}
def card(g,img):
    return [c for c in G[g]['cards'] if c['img']==img][0]
def put(g,after,c):
    cs=G[g]['cards'];n=[x['img'] for x in cs].index(after);cs.insert(n+1,c)
# 比賽資料：時間
put('info','info',{'img':'itime','t':'比賽時間','d':'點「時間」用數字鍵打四個數字，24 小時制：下午 4 點打 1600。打成 0～6 點會問「是凌晨嗎？」，按「改成下午」一鍵改好；真的是凌晨就按「是凌晨，沒錯」。'})
c=card('info','points');c['d']='一般不用改。要打 15 分或限制搶分時，按「每局分數設定」。從賽程開始的場次，資料夾有設搶分上限（例如 30・30・20）會自動帶好，下面會寫「第 1 局搶 30」。'
# 名單：挑自由球員、備註
c=card('roster','rosterload');c['d']='隊名下面按「載入○○名單」，照球隊交的紙本點這場出賽的背號（可以全選）。自由球員把上面切到「自由球員（L）」再點，格子會標 L，一次挑完 12＋2；沒列出的號碼在下面補。按「確定」放進名單，姓名、備註自動帶出，隊長再自己指定。隊名還沒打可以按「選隊伍、載入名單」從清單挑。沒交名冊的隊伍，比完一場背號會自動存進名冊，下一場就能載入。'
c=card('roster','roster3');c['d']='點已輸入的背號，再按「隊長」或「自由」。打錯可以按「移除」。每隊一定要有隊長，忘了設的話，按「下一步」或「開始」時會跳出來讓你點。姓名右邊的「備註」可以打體保這類註記，最多 6 個字，記錄表印在姓名後面（字多會自動縮小）。'
# 資料夾：名冊備註、賽程時間和搶分上限
c=card('cup','cup2');c['d']='隊伍頁選男子組或女子組，按「加入隊伍名單」。報名名單可以整份貼上（「王小明 1」或「1 王小明」都可以；還不知道背號就只打姓名；要加備註打「7 王小明 體保」或「7 王小明（體保）」），人數不限，會照標題分男女組、照隊名分隊。放錯男女組，打開那一隊切換。'
c=card('cup','cupsch');c['d']='賽程頁按「新增比賽」，選日期、時間（數字鍵，24 小時制），填場地，選賽別（預賽、複賽、冠亞賽、季殿賽）和「Deuce 上限」（預賽、複賽要限制搶分就選「30・30・20」，冠亞賽不限就選「無上限」）。點下面的隊伍填進兩個格子，綠框是正在填的那格。隊伍還沒確定時，點「A 組第 1 名」「第 7 場勝隊」這類，名次確定、比賽打完就自動帶入。按「儲存，再新增下一場」接著排；時間重疊、兩隊已經排過，都會提醒。'
c=card('cup','cupgo');c['d']='點那一場，按「開始記錄」，日期、場次、場地、兩隊和搶分上限都帶好，直接到名單頁輸入背號。打完的場次右邊是各局比分，每局贏的那邊是綠色。打完的比賽按「看積分」直接到那一組的積分表。'
s=s[:H0]+'var HELP='+json.dumps(H,ensure_ascii=False)+s[H1:]
open(SRC,'w',encoding='utf8').write(s);print('v155 ok')
