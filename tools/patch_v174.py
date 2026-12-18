#!/usr/bin/env python3
"""12/18 Ken：二裁不會亂換，不用擋。觀看端送來的自由球員、舉球員直接記入；
記錄台跳出明顯的黃色提示（外框閃），有「知道了」「不記」，按不記就換回來。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 直接記入 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 1 提示列：收到就自動記入；記入後顯示黃色提示
one("""  if(pp)lock='<div class="lockline wprop '+pp.team+'" role="alert"><span><b>'+esc(pp.who)+'</b>：'""",
"""  /* 12/18 直接記入 */
  if(pp&&propAutoId!==pp.id){propAutoId=pp.id;var ppid=pp.id;setTimeout(function(){var hb=document.createElement('button');hb.setAttribute('data-act','propok');hb.setAttribute('data-v',ppid);hb.style.display='none';app.appendChild(hb);hb.click();hb.remove();render()},0)}
  var wa=!ui.lib&&!ui.sub?wappNow(s):null;
  if(wa)lock='<div class="lockline wprop wapp '+wa.team+'" role="alert"><span><b>'+esc(wa.who)+'</b> 已換：'+esc(tName(s,wa.team))+' '+esc(wa.txt)+'</span><button class="go" data-act="wappok">知道了</button><button data-act="wappno">不記</button></div>';
  else if(pp)lock='<div class="lockline wprop '+pp.team+'" role="alert"><span><b>'+esc(pp.who)+'</b>：'""")
# 2 記入時記下是哪一筆，給「不記」用
one("""case 'propok': var pq=propNow(s);if(pq&&pq.id===b.getAttribute('data-v')){propMark(pq.id);propReply(pq.id,'ok');""",
"""case 'propok': var pq=propNow(s);if(pq&&pq.id===b.getAttribute('data-v')){propMark(pq.id);propReply(pq.id,'ok');setTimeout(function(){var mm=current(),le=mm&&mm.events[mm.events.length-1];
      ui.wapp={id:pq.id,who:pq.who,team:pq.team,k:pq.k,no:pq.no,on:!!pq.on,set:n,ev:le&&le.id,at:Date.now(),txt:pq.k==='set'?(pq.on?pq.no+' 號為舉球員':'取消 '+pq.no+' 號舉球員'):pq.k==='in'?'自由球員 '+pq.lib+' 號換上 '+pq.no+' 號':'自由球員 '+pq.lib+' 號換回 '+pq.no+' 號'};ui.toast=null;render()},0);""")
one("""    case 'propno': propMark(b.getAttribute('data-v'));""","""    case 'wappok': ui.wapp=null; break;
    case 'wappno': var wq=wappNow(s);ui.wapp=null;if(wq){propReply(wq.id,'no');
      if(wq.k==='set')dispatch('SETTER_SET',{set:wq.set,team:wq.team,no:wq.no,on:!wq.on});else dispatch('UNDO',{target:wq.ev});
      ui.toast={t:'已換回：'+tName(s,wq.team)+' '+wq.txt,until:Date.now()+3500}} break;
    case 'propno': propMark(b.getAttribute('data-v'));""")
# 3 提示什麼時候還有效：自由球員要「還是最後一筆」；舉球員一分鐘內
one("""function propMark(id){""","""var propAutoId=null;
function wappNow(s){var w=ui.wapp;if(!w)return null;var m=current();if(!m||w.set!==s.setNo){ui.wapp=null;return null}
  if(w.k==='set'){if(Date.now()-w.at>60000){ui.wapp=null;return null}return w}
  var le=lastUndoable(m);if(!le||le.id!==w.ev){ui.wapp=null;return null}return w}
function propMark(id){""")
# 4 觀看端：記錄台事後按不記，也顯示換回
one("""function wtPrCheck(v){if(!wt||!wt.pend)return;""","""function wtPrCheck(v){if(wt&&!wt.pend&&wt.done){var pr0=null;try{pr0=v&&v.pr?JSON.parse(v.pr):null}catch(e){}
    if(pr0&&pr0.id===wt.done.id&&pr0.r!=='ok'){wt.note='記錄台按了不記，已換回：'+wt.done.txt;wt.noteUntil=Date.now()+6000;wt.done=null;wt.lov=null}}
  if(!wt||!wt.pend)return;""")
one("""wt.noteUntil=Date.now()+6000;wt.pend=null}}""","""wt.noteUntil=Date.now()+6000;wt.done=pr.r==='ok'?{id:wt.pend.id,txt:wt.pend.txt}:null;wt.pend=null}}""")
# 5 樣式：黃底、外框閃
one(""".lockline.wprop span{flex:1;""",""".lockline.wapp{background:#FFF1A8;color:#3A2C00;animation:wappline .9s step-end infinite}
@keyframes wappline{0%{box-shadow:0 0 0 4px #E0A800}50%{box-shadow:0 0 0 1px #C99700}}
@media (prefers-reduced-motion:reduce){.lockline.wapp{animation:none;box-shadow:0 0 0 3px #E0A800}}
.lockline.wprop span{flex:1;""")
open(SRC,'w',encoding='utf8').write(s);print('v174 ok')
