#!/usr/bin/env python3
r"""11/29 晚上使用者（語音討論後打字交辦）：總開關開著、沒有有效授權碼＝「試用模式」。先跑 patch_v151。測試版。
1 主畫面：輸入授權碼、試玩範例比賽、觀看比賽、使用教學（＋有紀錄時的唯讀「賽事與紀錄」）；上方標「試用模式」
2 有效碼＝原本的正式畫面
3 過期／停用回到試用模式；賽事與紀錄只能看、印、匯出，不能開新比賽、改名單賽程、刪除、搬移
4 不擋：觀看、接手、已經開始的比賽（打完、更正、確定）
5 沒開始的比賽：名單不能改；範例比賽隊伍球員固定
6 「當作練習記錄」拿掉（開始第 1 局的授權碼視窗只剩輸入碼、取消）；總開關關著時跟以前一樣"""
import sys,re
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'function licLocked' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
one("function licPrac(m){",r"""/* 試用模式：總開關開著、手上沒有有效的碼 */
function licLocked(){return licOn()&&!licStatus().ok}
var LIC_RO={};('new newgo newpick scgo scnew scedit scsave1 scdel scdel2 sctime scdate scday sccal scclr scdiv scfix scpick scstage sctbd sctk sctkdel sctnone scwpick scwstep scref '+
  'cupadd cupaddm cupcourt cupcourtdel cupcourtdel2 cupcourtf cupcourtsave cupcreate cupdel cupdel2 cupdiv cupgrp cupnamesave cuprename cupsave cupstart cupteamsave cupteamdel cupteamdel2 cuptpl cupmore ctdiv '+
  'rkgadv rkgdiv rkgnone rkgsave rkgset rkmove rkpool rkpts rkreset rkrule rktie rkdclear rkdpick rkdraw rkdsave seldel seldelyes selmove selmoveto trashback trashdel trashall setcup').split(' ').forEach(function(a){LIC_RO[a]=1});
var LIC_ROSTER={};('rm cap lib capmode fill bookfill bookadd bookset bookpick ldgo import-pick import-yes ipkok ipkname mteam swap lateok').split(' ').forEach(function(a){LIC_ROSTER[a]=1});
/* 試用模式要擋的動作 → 回傳提示字；不擋回傳空字串 */
function licRO(act,b,m,s){if(!licLocked())return '';
  if(act==='del-ask'||act==='del-yes'){var dm=db.matches.filter(function(x){return x.id===b.getAttribute('data-id')})[0],ds=dm&&safeReduce(dm);return ds&&ds.info.sample?'':'試用模式不能刪除比賽'}
  if(LIC_RO[act])return '試用模式只能看、印、匯出；要修改請先到「關於」輸入授權碼';
  if(m&&s&&!s.sets[1].started&&(LIC_ROSTER[act]||(act==='sheet'&&b.getAttribute('data-v')==='import')))return s.info.sample?'範例比賽的隊伍和球員是固定的':'試用模式不能改名單；要正式記錄請先輸入授權碼';
  return ''}
function licRoBar(){return licLocked()?'<p class="licro" role="status">試用模式：只能看、印記錄表、匯出備份；要修改請先到「關於」輸入授權碼。</p>':''}
function licTrialBtns(){var rec=db.matches.some(function(x){var q=safeReduce(x);return q&&!q.info.sample})||db.cups.some(function(c){return !c.del});
  return '<button class="primary herocta" data-act="licopen">輸入授權碼</button><div class="herobtns"><button data-act="sample">'+LIC_ICO.play+'試玩範例比賽</button><button data-act="helpopen">'+LIC_ICO.help+'使用教學</button>'+
    '<button class="herosub" data-act="watchopen">'+LIC_ICO.watch+'觀看比賽<small data-wsm>輸入代碼或掃描 QR code，觀看其他記錄台</small></button>'+
    (rec?'<button class="herosub" data-act="history">'+LIC_ICO.hist+'賽事與紀錄<small>只能看、印、匯出</small></button>':'')+'</div>'}
function licPrac(m){""")
# 圖示：從主畫面原本的按鈕拿
m1=re.search(r'data-act="history">(<svg.*?</svg>)賽事與紀錄',s);m2=re.search(r'data-act="helpopen">(<svg.*?</svg>)使用教學',s);m3=re.search(r'data-act="watchopen">(<svg.*?</svg>)觀看比賽',s)
assert m1 and m2 and m3
ico={'hist':m1.group(1),'help':m2.group(1),'watch':m3.group(1),'play':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>'}
import json
one("function licLocked(){","var LIC_ICO="+json.dumps(ico,ensure_ascii=False)+";\nfunction licLocked(){")
# 主畫面
one("'+licHomeHtml()+'<button class=\"primary herocta","'+licHomeHtml()+(licLocked()?licTrialBtns():'<button class=\"primary herocta")
one("觀看其他記錄台</small></button></div></section>","觀看其他記錄台</small></button></div>')+'</section>")
one("""  return licOn()?'<button class="lichome" data-act="about">正式記錄需要授權碼</button>':''}""",
    """  return licOn()?'<button class="lichome trial" data-act="licopen">試用模式・正式記錄需要授權碼</button>':''}""")
one("""  if(licInfo)return '<button class="lichome'+(st.ok?'':' bad')+'" data-act="about">授權：'+esc(licInfo.n)+'・'+(st.ok?(licInfo.e?'可以用到 '+licDate(licInfo.e):'不限期'):st.why)+'</button>';""",
    """  if(licInfo&&(st.ok||!licOn()))return '<button class="lichome'+(st.ok?'':' bad')+'" data-act="about">授權：'+esc(licInfo.n)+'・'+(st.ok?(licInfo.e?'可以用到 '+licDate(licInfo.e):'不限期'):st.why)+'</button>';
  if(licInfo)return '<button class="lichome trial" data-act="licopen">試用模式・授權碼（'+esc(licInfo.n)+'）'+st.why+'</button>';""")
# 動作擋
one("""  if(po&&['serve','replay','point','timeout','toyes','libcell','libback','libout','subopen','subcancel','subclose','swap8','endset','injopen'].indexOf(act)>=0){""",
    """  var lro=licRO(act,b,m,s);if(lro){ui.toast={t:lro,until:Date.now()+3500};render();return} // 11/29 試用模式
  if(po&&['serve','replay','point','timeout','toyes','libcell','libback','libout','subopen','subcancel','subclose','swap8','endset','injopen'].indexOf(act)>=0){""")
one("    case 'liccopy':","    case 'licopen': ui.about='about'; setTimeout(function(){var li=document.getElementById('lic-in');if(li){li.scrollIntoView({block:'center'});try{li.focus({preventScroll:true})}catch(e){}}},60); break;\n    case 'liccopy':")
one("function commitNumber(k,t){\n","function commitNumber(k,t){\n  if(licLocked()){var lcm=current(),lcs=lcm&&reduce(lcm.events);if(lcs&&!lcs.sets[1].started){ui.entry[k]='';ui.msg[k]=lcs.info.sample?'範例比賽的球員是固定的':'試用模式不能改名單';return true}}\n")
one("  else if(kind==='teamname')dispatch('TEAM_NAME_SET',{team:k,value:val});","  else if(kind==='teamname'){if(!licLocked())dispatch('TEAM_NAME_SET',{team:k,value:val})}")
one("""data-kind="teamname" data-team="'+k+'"'+(t.locked?' disabled':'')""","""data-kind="teamname" data-team="'+k+'"'+(t.locked||licLocked()?' disabled':'')""")
one("function loadBtnHtml(m,s,k){var t=s.teams[k];if(t.locked)return '';","function loadBtnHtml(m,s,k){var t=s.teams[k];if(t.locked||licLocked())return '';")
# 開始第 1 局的視窗：拿掉練習
one("""這個程式目前只在作者同意的賽事試用。有授權碼請貼在下面；沒有的話可以當作練習記錄（記錄表會標「練習」，不能當正式紀錄）。""","""這個程式目前只在作者同意的賽事試用，正式記錄要有授權碼。請貼在下面；沒有授權碼的話，可以回主畫面「試玩範例比賽」。""")
one("""<button data-act="licprac">當作練習記錄</button>""","")
# 賽事與紀錄、資料夾：唯讀提示
one("function historyHtml(){","function historyHtml(){var h=historyHtml0();if(!licLocked())return h;return h.replace('<main class=\"page\">','<main class=\"page\">'+licRoBar()).replace(/<button[^>]*data-act=\"cupcreate\"[^>]*>新增資料夾<\/button>/,'')}\nfunction historyHtml0(){")
one("function cupHtml(){","function cupHtml(){var h=cupHtml0();return view==='cup'?h.replace('<main class=\"page\">','<main class=\"page\">'+licRoBar()):h}\nfunction cupHtml0(){")
one("</style>","""/* 11/29 試用模式 */
.hero .lichome.trial{background:#F2C14E;color:#1a1a1a;border-color:#1a1a1a!important}
.licro{margin:0 0 12px;padding:10px 12px;border-radius:10px;border:1.5px solid var(--ink);background:var(--card);font-size:14px;line-height:1.5}
</style>""")
open(SRC,'w',encoding='utf8').write(s);print('ok')
