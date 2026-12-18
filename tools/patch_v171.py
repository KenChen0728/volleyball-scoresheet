#!/usr/bin/env python3
"""12/18 Ken（實測後語音）：觀看端換自由球員要跟記錄台一樣的做法。
- 點球場號碼 → 選單只有「換自由」「設為舉球員」（不能換時「換自由」變灰寫原因；場上的自由球員是「換回 X 號」）。
- 「換自由」→ 有兩位可上的自由球員時，再選哪一位（15 號／20 號）；只有一位就直接送。
- 也可以先點下面的自由球員格（L）→ 這隊可以換的後排格子閃 → 點要換下的人；點「換下」格＝換回。
- 一樣只送給記錄台，記錄台按「記入」才記。隊長格在觀看端不能點。"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if '/* 12/18 觀看端跟記錄台一樣的換自由 */' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# 原因
one("""function wtMenuHtml(s){""","""/* 12/18 觀看端跟記錄台一樣的換自由 */
function wtLibWhy(s,k,pos){var c=s.sets[s.setNo],t=s.teams[k],no=courtPlayer(c,k,pos);
  if(!c||!c.started||c.ended||matchOver(s)||setWinner(s))return '這局沒有在進行';if(c.live)return '球在進行中，得分後才能換';
  if(t.liberos.indexOf(no)>=0)return c.libOut[k]?(canLib(c,k)?'':'要打完一球才能再換'):'';
  if(c.libOut[k])return '自由球員已經在場上';if([1,2,3].indexOf(pos)>=0)return '前排不能換自由球員';if(pos===0&&c.serving===k)return '要發球的人不能換自由球員';
  if(!canLib(c,k))return '要打完一球才能再換';
  var ins=t.liberos.filter(function(q){return c.cur[k].indexOf(q)<0&&c.expelled[k].indexOf(q)<0&&s.matchOut[k].indexOf(q)<0});return ins.length?'':'沒有可以上場的自由球員'}
function wtMenuHtml(s){""")
# 選單改成兩顆（＋第二層選哪一位）
one("""  var b=m.o.ins.map(function(q){return '<button class="primary" data-act="wlibp" data-v="in" data-no="'+q+'">自由球員 '+q+' 號換上 '+m.no+' 號</button>'}).join('')+(m.o.out!=null?'<button class="primary" data-act="wlibp" data-v="out" data-no="'+m.no+'">換回 '+m.o.out+' 號</button>':'');""",
"""  var why=wtLibWhy(s,m.team,m.pos),b;
  if(m.step==='lib')b='<p class="subhint">換上哪一位？</p><div class="wlibpick">'+m.o.ins.map(function(q){return '<button class="primary" data-act="wlibp" data-v="in" data-no="'+q+'">'+q+' 號</button>'}).join('')+'</div><button data-act="wmback">‹ 返回</button>';
  else if(isLib)b=m.o&&m.o.out!=null?'<button class="primary" data-act="wlibp" data-v="out" data-no="'+m.no+'">換回 '+m.o.out+' 號</button>'+(why?'<p class="muted">'+esc(why)+'</p>':''):'<p class="muted">'+esc(why||'現在不能換回')+'</p>';
  else b='<button class="primary" data-act="wmlib"'+(why?' disabled':'')+'>換自由'+(why?'<small>'+esc(why)+'</small>':'')+'</button>';
  if(m.step==='lib')return '<div class="scrim" data-act="wmenux"></div><div class="sheet wmenu" role="dialog" aria-modal="true"><h2><span class="tpill '+m.team+'">'+esc(nm)+'</span> '+m.no+' 號換自由</h2>'+b+'<button class="ghost" data-act="wmenux">取消</button></div>';""")
one("""    (isLib?'':'<button data-act="wmset">'+(cur.indexOf(m.no)>=0?'取消舉球員':'標成舉球員')+'（只在這支手機）</button>')+'<button class="ghost" data-act="wmenux">取消</button></div>'}""",
"""    (isLib?'':'<button data-act="wmset">'+(cur.indexOf(m.no)>=0?'取消舉球員':'設為舉球員')+'</button>')+'<button class="ghost" data-act="wmenux">取消</button></div>'}""")
one("""<p class="muted">送到記錄台，記錄台按「記入」才會記。</p>'+b+""","""<p class="muted">會送到記錄台，記錄台按「記入」才會記。</p>'+b+""")
# 點號碼：先點了自由球員格就直接換；不然一律開選單（這隊沒有自由球員才直接標舉球員）
one("""wno=courtPlayer(wc,wk,wpo);if(wno!=null){var wo=wtLibOpts(wt.s,wk,wpo);if(wo)wt.menu={team:wk,pos:wpo,no:wno,o:wo};else wtSetToggle(wk,wno)}} return true;""",
"""wno=courtPlayer(wc,wk,wpo);if(wno!=null){var wo=wtLibOpts(wt.s,wk,wpo);
      if(wt.lsel&&wt.lsel.team===wk){var ls=wt.lsel;wt.lsel=null;if(wo&&wo.ins.indexOf(ls.no)>=0)wtLibSend({team:wk,pos:wpo,no:wno,o:wo},'in',ls.no);else{wt.note=wtLibWhy(wt.s,wk,wpo)||'這一格不能換自由球員';wt.noteUntil=Date.now()+4000}return true}
      wt.lsel=null;if(wt.s.teams[wk].liberos.length)wt.menu={team:wk,pos:wpo,no:wno,o:wo||{ins:[],out:null}};else wtSetToggle(wk,wno)}} return true;
    case 'wmlib': if(wt&&wt.menu&&wt.menu.o){var mm=wt.menu;if(mm.o.ins.length===1){wt.menu=null;wtLibSend(mm,'in',mm.o.ins[0])}else if(mm.o.ins.length>1)mm.step='lib'} return true;
    case 'wmback': if(wt&&wt.menu)wt.menu.step=''; return true;
    case 'wlcell': if(wt&&wt.s){var lk=b.getAttribute('data-team'),lno=Number(b.getAttribute('data-no'));wt.menu=null;
      if(wt.lsel&&wt.lsel.team===lk&&wt.lsel.no===lno)wt.lsel=null;else{wt.lsel={team:lk,no:lno};wt.note='點後排要換下的球員';wt.noteUntil=Date.now()+4000}} return true;
    case 'wlback': if(wt&&wt.s){var bk=b.getAttribute('data-team'),bc=wt.s.sets[wt.s.setNo],bno=Number(b.getAttribute('data-no'));wt.lsel=null;
      if(bc&&bc.libOut[bk]){var bp=-1;for(var bi=0;bi<6;bi++)if(courtPlayer(bc,bk,bi)===bno)bp=bi;var bw=bp>=0?wtLibWhy(wt.s,bk,bp):'找不到場上的自由球員';
        if(bw){wt.note=bw;wt.noteUntil=Date.now()+4000}else wtLibSend({team:bk,pos:bp,no:bno,o:{ins:[],out:bc.libOut[bk].no}},'out',bno)}} return true;
    case 'wnoop': return true;""")
# 觀看畫面：先點自由球員時可以換的格子閃（跟記錄台一樣）；自由球員格可以點，隊長格不能點
one("""  cells=cells.replace(/data-act="pcell"/g,'data-act="wpcell"'); // 12/7 球場可以點：標舉球員""",
"""  cells=cells.replace(/data-act="pcell"/g,'data-act="wpcell"'); // 12/7 球場可以點：標舉球員""")
one("""'</div><div class="strips" inert>'+libStrip(s,L,false,true)+libStrip(s,R,true,true)+'</div>""",
"""'</div><div class="strips">'+wtStrip(s,L,false)+wtStrip(s,R,true)+'</div>""")
one("""function watchBoard(s){s=wtSetters(s);""","""function wtStrip(s,k,mir){var h=libStrip(s,k,mir,true),ls=wt&&wt.lsel;
  h=h.replace(/data-act="libcell"/g,'data-act="wlcell"').replace(/data-act="libback"/g,'data-act="wlback"').replace(/data-act="(libaway|gcappick|libwrong)"/g,'data-act="wnoop"');
  if(ls&&ls.team===k)h=h.replace('class="lc '+k+'" data-act="wlcell" data-team="'+k+'" data-no="'+ls.no+'"','class="lc '+k+' sel" data-act="wlcell" data-team="'+k+'" data-no="'+ls.no+'"');
  return h}
/* 先點了自由球員格：借記錄台的 ui.lib 畫出閃的格子（其他格不能點），畫完還原 */
function watchBoard(s){var u0=ui.lib;ui.lib=wt&&wt.lsel||null;try{return watchBoard0(s)}finally{ui.lib=u0}}
function watchBoard0(s){s=wtSetters(s);""")
open(SRC,'w',encoding='utf8').write(s);print('v171 ok')
