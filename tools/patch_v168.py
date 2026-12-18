#!/usr/bin/env python3
"""12/18 Ken：觀看端（二裁、一裁的手機）可以送自由球員上下給記錄台，記錄台按「記入」才記（不按就不記）。
- 觀看畫面點球場號碼：這隊有自由球員、點的是後排（不是正要發球的人）或場上的自由球員，跳小選單：
  「自由球員 N 號換上（送記錄台）」「換回 X 號（送記錄台）」「標成／取消舉球員（只在這支手機）」「取消」。其他情況照舊直接標舉球員。
- 送出：寫在雲端 m/代碼/w/自己的 uid/p（一筆，新的蓋舊的）。Firebase 規則要允許 p（tools/firebase-rules.json 已加，要到 Firebase 主控台貼上）。
- 記錄台：分享中、球場畫面，收到還沒處理的提案就在提示列換成「○○（裝置名）：範例藍隊 自由球員 16 號換上 10 號［記入］［不記］」。
  按記入＝跟自己點的一樣記成 LIBERO_IN／LIBERO_OUT；已經不成立（換過了、球在進行中、局換了）就不顯示。處理過的記在本機，不會重複跳。
- 事件種類、存檔 key 都沒變；觀看端不會直接改記錄。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 觀看端送自由球員 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)

# 觀看端：點號碼的選單
one("""    case 'wpcell': if(wt&&wt.s){var wc=wt.s.sets[wt.s.setNo],wno=courtPlayer(wc,b.getAttribute('data-team'),Number(b.getAttribute('data-pos')));if(wno!=null)wtSetToggle(b.getAttribute('data-team'),wno)} return true; // 12/7""",
"""    case 'wpcell': if(wt&&wt.s){var wc=wt.s.sets[wt.s.setNo],wk=b.getAttribute('data-team'),wpo=Number(b.getAttribute('data-pos')),wno=courtPlayer(wc,wk,wpo);if(wno!=null){var wo=wtLibOpts(wt.s,wk,wpo);if(wo)wt.menu={team:wk,pos:wpo,no:wno,o:wo};else wtSetToggle(wk,wno)}} return true; // 12/7；12/18 自由球員選單
    case 'wmenux': if(wt)wt.menu=null; return true;
    case 'wmset': if(wt&&wt.menu){var wm=wt.menu;wt.menu=null;wtSetToggle(wm.team,wm.no)} return true;
    case 'wlibp': if(wt&&wt.menu){var wm2=wt.menu;wt.menu=null;wtLibSend(wm2,b.getAttribute('data-v'),Number(b.getAttribute('data-no')))} return true;""")

one("""function watchBoard(s){s=wtSetters(s);""","""/* 12/18 觀看端送自由球員 */
/* 這一格可以送自由球員的選項：{ins:[可換上的自由球員], out:換回的背號} 或 null（照舊直接標舉球員） */
function wtLibOpts(s,k,pos){var c=s.sets[s.setNo],t=s.teams[k];if(!c||!c.started||c.ended||c.live||!t.liberos.length||matchOver(s)||setWinner(s))return null;
  var no=courtPlayer(c,k,pos);if(no==null)return null;
  if(t.liberos.indexOf(no)>=0)return c.libOut[k]?{ins:[],out:c.libOut[k].no}:null;
  if(c.libOut[k]||[0,4,5].indexOf(pos)<0||(pos===0&&c.serving===k))return null;
  var ins=t.liberos.filter(function(q){return c.cur[k].indexOf(q)<0&&c.expelled[k].indexOf(q)<0&&s.matchOut[k].indexOf(q)<0});
  return ins.length?{ins:ins,out:null}:null}
function wtMenuHtml(s){var m=wt&&wt.menu;if(!m||!s)return '';var nm=tName(s,m.team),t=s.teams[m.team],isLib=t.liberos.indexOf(m.no)>=0,cur=wtSetters(s).setters[m.team]||[];
  var b=m.o.ins.map(function(q){return '<button class="primary" data-act="wlibp" data-v="in" data-no="'+q+'">自由球員 '+q+' 號換上 '+m.no+' 號</button>'}).join('')+(m.o.out!=null?'<button class="primary" data-act="wlibp" data-v="out" data-no="'+m.no+'">換回 '+m.o.out+' 號</button>':'');
  return '<div class="scrim" data-act="wmenux"></div><div class="sheet wmenu" role="dialog" aria-modal="true"><h2><span class="tpill '+m.team+'">'+esc(nm)+'</span> '+m.no+' 號</h2><p class="muted">送到記錄台，記錄台按「記入」才會記。</p>'+b+
    (isLib?'':'<button data-act="wmset">'+(cur.indexOf(m.no)>=0?'取消舉球員':'標成舉球員')+'（只在這支手機）</button>')+'<button class="ghost" data-act="wmenux">取消</button></div>'}
function wtLibSend(m,kind,no){var s=wt&&wt.s;if(!s||!fb||!sy.conn||!wt.code){wt.note='沒有連線，送不出去';wt.noteUntil=Date.now()+4000;return}
  var c=s.sets[s.setNo],p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),k:kind==='out'?'out':'in',team:m.team,set:s.setNo,rally:c.rally,no:kind==='out'?m.o.out:m.no,lib:kind==='out'?m.no:no};
  fb.update('m/'+wt.code+'/w/'+fb.uid,{p:JSON.stringify(p)}).then(function(){wt.note='已送到記錄台：'+(p.k==='in'?'自由球員 '+p.lib+' 號換上 '+p.no+' 號':'換回 '+p.no+' 號')+'，等記錄台按「記入」';wt.noteUntil=Date.now()+6000;render()},
    function(){wt.note='送不出去（記錄台的版本可能還不支援），請口頭告訴記錄台';wt.noteUntil=Date.now()+6000;render()});
  wt.note='送出中…';wt.noteUntil=Date.now()+4000}
/* 記錄台：還沒處理、而且現在還成立的提案（一次一筆，最舊的先） */
var PSEEN_KEY=KEY+'-pseen';
function propSeen(){try{var a=JSON.parse(localStorage.getItem(PSEEN_KEY));return Array.isArray(a)?a:[]}catch(e){return []}}
function propMark(id){var a=propSeen().filter(function(x){return x!==id});a.push(id);try{localStorage.setItem(PSEEN_KEY,JSON.stringify(a.slice(-60)))}catch(e){}}
function propNow(s){if(!share||!share.made||share.lost||share.take||!sy.vw)return null;var m=current();if(!m||share.mid!==m.id)return null;
  var c=s.sets[s.setNo],seen=propSeen(),best=null;if(!c||!c.started||c.ended||c.live||setWinner(s)||matchOver(s))return null;
  Object.keys(sy.vw).forEach(function(u){var w=sy.vw[u],p=null;try{p=w&&w.p?JSON.parse(w.p):null}catch(e){}
    if(!p||!p.id||seen.indexOf(p.id)>=0||p.set!==s.setNo||(p.team!=='t1'&&p.team!=='t2'))return;
    var k=p.team,t=s.teams[k];if(t.liberos.indexOf(p.lib)<0)return;
    if(p.k==='in'){var ix=c.cur[k].indexOf(p.no);if(c.libOut[k]||ix<0||!canLib(c,k)||c.cur[k].indexOf(p.lib)>=0)return;p.idx=ix}
    else if(!(c.libOut[k]&&c.libOut[k].no===p.no&&c.cur[k].indexOf(p.lib)>=0&&canLib(c,k)))return;
    p.who=String(w.n||w.d||'觀看裝置').slice(0,20);if(!best||p.id<best.id)best=p});
  return best}
function watchBoard(s){s=wtSetters(s);""")

one("""  return '<div class="watch"><div class="wshell">'+head+trow+note+'<main class="page wpage">'+(s?watchBoard(s):watchMsg())+'</main></div>'+wp+wtRemindHtml(s)+'</div>'+ask+tk;""",
"""  return '<div class="watch"><div class="wshell">'+head+trow+note+'<main class="page wpage">'+(s?watchBoard(s):watchMsg())+'</main></div>'+wp+wtRemindHtml(s)+'</div>'+ask+tk+wtMenuHtml(s);""")

# 記錄台：收到就重畫球場
one("""    c=fb.on('m/'+code+'/w',function(v){if(share&&share.code===code){sy.vw=v&&typeof v==='object'?v:{};vwPaint()}},function(){}),""",
"""    c=fb.on('m/'+code+'/w',function(v){if(share&&share.code===code){sy.vw=v&&typeof v==='object'?v:{};vwPaint();if(view==='setup'&&ui.page==='play'&&!typingNow())render()}},function(){}),""")

# 記錄台：提示列換成提案
one("""  if(ui.lib)lock='<div class="subhint libhint '+ui.lib.team+'">點後排要換下的球員</div>';""","""  if(ui.lib)lock='<div class="subhint libhint '+ui.lib.team+'">點後排要換下的球員</div>';
  var pp=!ui.lib&&!ui.sub&&!lfr?propNow(s):null; /* 12/18 觀看端送來的自由球員：提示列換成提案＋記入／不記 */
  if(pp)lock='<div class="lockline wprop '+pp.team+'" role="alert"><span><b>'+esc(pp.who)+'</b>：'+esc(tName(s,pp.team))+' '+(pp.k==='in'?'自由球員 '+pp.lib+' 號換上 '+pp.no+' 號':'自由球員 '+pp.lib+' 號換回 '+pp.no+' 號')+'</span><button class="go" data-act="propok" data-v="'+esc(pp.id)+'">記入</button><button data-act="propno" data-v="'+esc(pp.id)+'">不記</button></div>';""")
# 記錄台：記入／不記
one("""    case 'swap8': dispatch('SIDES_SWAPPED',{set:n}); break;""","""    case 'swap8': dispatch('SIDES_SWAPPED',{set:n}); break;
    case 'propok': var pq=propNow(s);if(pq&&pq.id===b.getAttribute('data-v')){propMark(pq.id);if(pq.k==='in')dispatch('LIBERO_IN',{set:n,team:pq.team,lib:pq.lib,idx:pq.idx});else dispatch('LIBERO_OUT',{set:n,team:pq.team});ui.toast={t:'已記入：'+(pq.k==='in'?'自由球員 '+pq.lib+' 號換上 '+pq.no+' 號':pq.no+' 號換回'),until:Date.now()+3000}} break; /* 12/18 觀看端送來的自由球員 */
    case 'propno': propMark(b.getAttribute('data-v')); break;""")
# 樣式
one(""".cf small .csno{font-size:1.35em;font-family:var(--num)}""",""".cf small .csno{font-size:1.35em;font-family:var(--num)}
/* 12/18 觀看端送來的自由球員 */
.lockline.wprop{display:flex;align-items:center;gap:8px;height:auto;min-height:48px;padding:4px 6px 4px 10px;white-space:normal;line-height:1.25;background:#E8F0F7;color:#12324F;border-radius:10px;font-weight:700}
.lockline.wprop span{flex:1;min-width:0;text-align:left}.lockline.wprop button{flex:none;min-height:44px;min-width:64px;padding:0 12px}
.watch .sheet.wmenu button{min-height:52px;font-size:17px}""")
open(SRC,'w',encoding='utf8').write(s);print('v168 ok')
