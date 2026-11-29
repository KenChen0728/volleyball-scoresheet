#!/usr/bin/env python3
r"""11/30 凌晨使用者交辦（南社盃要用）。先跑 patch_v152。測試版，使用者試過說上線，最晚 12/3 上正式版。
6  賽程每場可以帶 deuce 上限（dcap='30/30/20'）：賽程編輯多「Deuce 上限：無上限｜30・30・20」；從賽程開賽時寫進那場的 c1～c3
7  球員備註（例如「體保」）：PLAYER_NOTE_SET；名單每列多一格備註；資料夾名冊文字「7 王小明 體保」或「7 王小明（體保）」；
   載入、挑球員、比完補名冊都帶備註；記錄表、協會記錄表印在姓名後面（協會記錄表姓名欄本來就會縮字）
8  「選這場出賽的球員」上方切換：一般球員｜自由球員（L），一次挑完 12＋2
9  比賽資訊的時間：改用自己的數字鍵（24 小時制，跟賽程一樣）；0～6 點提醒「是凌晨嗎？」可以一鍵改成下午
12 「經過」：還沒結束、超過 3 小時（例如好幾天前開的局）顯示「—」
13 打完隊名直接點載入鈕：按鈕原地換字，不整個換掉，第一次點就有效
14 積分表「局數」「得失分」也是兩層表頭"""
import sys
SRC='/home/claude/nanshe/nanshe-scoresheet.html'
s=open(SRC,encoding='utf8').read()
if 'PLAYER_NOTE_SET' in s:sys.exit('already patched')
def one(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
def anchor(*cs): # 11/30 正式版可能不含授權碼（v150～v152）：沒有授權碼的錨點就用下一個
    for c in cs:
        if s.count(c)==1:return c
    raise AssertionError(('找不到錨點',cs))

# ---------- 7 備註 ----------
one("      case 'PLAYER_NAME_SET': t.players.forEach(function(p){if(p.no===d.no)p.name=d.name}); break;",
    "      case 'PLAYER_NAME_SET': t.players.forEach(function(p){if(p.no===d.no)p.name=d.name}); break;\n      case 'PLAYER_NOTE_SET': t.players.forEach(function(p){if(p.no===d.no){if(d.note)p.note=d.note;else delete p.note}}); break; // 11/30 備註（例如體保）")
one("function bookName(t,n){","/* 11/30 姓名加備註：「王小明（體保）」，記錄表用 */\nfunction pnm(p){return p?(p.name||'')+(p.note?'（'+p.note+'）':''):''}\nfunction bookNote(t,n){var b=t&&Array.isArray(t.book)?t.book:[];for(var i=0;i<b.length;i++)if(b[i].no!=null&&b[i].no===n)return b[i].note||'';return ''}\nfunction bookName(t,n){")
# bookSnap 帶備註
one("if(typeof p.no==='number')by[p.no]={no:p.no,name:p.name||(by[p.no]&&by[p.no].name)||''};",
    "if(typeof p.no==='number'){var bo=by[p.no];by[p.no]={no:p.no,name:p.name||(bo&&bo.name)||''};var bnt=p.note||(bo&&bo.note)||'';if(bnt)by[p.no].note=bnt}")
# 名冊文字：顯示和解析
one("t.players.forEach(function(p){a.push(p.no==null?(p.name||''):p.no+' '+(p.name||'')+(t.liberos.indexOf(p.no)>=0?' L':'')+(t.captain===p.no?' 隊長':''))});",
    "t.players.forEach(function(p){a.push(p.no==null?(p.name||''):p.no+' '+(p.name||'')+(p.note?'（'+p.note+'）':'')+(t.liberos.indexOf(p.no)>=0?' L':'')+(t.captain===p.no?' 隊長':''))});")
one("""    t.players.push({no:no,name:nm});
    if(/(^|\\s)(L|Ｌ|自由)/i.test(role))t.liberos.push(no);""",
    """    var pnt=role.replace(/(^|\\s)(L|Ｌ|自由球員|自由|隊長|C)(?=\\s|$)/gi,' ').replace(/\\s+/g,' ').trim().slice(0,10); // 11/30 剩下的字當備註（例如體保）
    t.players.push(pnt?{no:no,name:nm,note:pnt}:{no:no,name:nm});
    if(/(^|\\s)(L|Ｌ|自由)/i.test(role))t.liberos.push(no);""")
# 名冊表格
one("'<tr><td>'+(p.no==null?'—':p.no)+'</td><td>'+(p.name?esc(p.name):'<span class=\"muted\">（沒填）</span>')+'</td></tr>'",
    "'<tr><td>'+(p.no==null?'—':p.no)+'</td><td>'+(p.name?esc(p.name):'<span class=\"muted\">（沒填）</span>')+(p.note?' <span class=\"bknote\">'+esc(p.note)+'</span>':'')+'</td></tr>'")
# 比完補名冊：帶備註
one("if(!q){bk.push({no:p.no,name:p.name||''});ch=true}else if(!q.name&&p.name){q.name=p.name;ch=true}});",
    "if(!q){var nq={no:p.no,name:p.name||''};if(p.note)nq.note=p.note;bk.push(nq);ch=true}else{if(!q.name&&p.name){q.name=p.name;ch=true}if(!q.note&&p.note){q.note=p.note;ch=true}}});")
one("var sig=m.cup+'#'+['t1','t2'].map(function(k){return s.teams[k].name+'='+lists[k].map(function(p){return p.no+':'+(p.name||'')}).join(',')}).join('|');",
    "var sig=m.cup+'#'+['t1','t2'].map(function(k){return s.teams[k].name+'='+lists[k].map(function(p){return p.no+':'+(p.name||'')+(p.note?'/'+p.note:'')}).join(',')}).join('|');")
# 名單每列：備註格
one("""data-kind="pname" data-team="'+k+'" data-no="'+(p?p.no:'')+'"'+(p&&(!t.locked||late)?'':' disabled')+'></div>';""",
    """data-kind="pname" data-team="'+k+'" data-no="'+(p?p.no:'')+'"'+(p&&(!t.locked||late)?'':' disabled')+'><input class="pnote" id="pt-'+k+'-'+kind+idx+'" aria-label="'+(p?p.no+' 號':'')+'備註" placeholder="'+(p&&(!t.locked||late)?'備註':'')+'" maxlength="6" value="'+esc(p&&p.note||'')+'" data-kind="pnote" data-team="'+k+'" data-no="'+(p?p.no:'')+'"'+(p&&(!t.locked||late)?'':' disabled')+'></div>';""")
one("  else if(kind==='pname'&&el.getAttribute('data-no')!=='')dispatch('PLAYER_NAME_SET',{team:k,no:Number(el.getAttribute('data-no')),name:val});",
    "  else if(kind==='pname'&&el.getAttribute('data-no')!=='')dispatch('PLAYER_NAME_SET',{team:k,no:Number(el.getAttribute('data-no')),name:val});\n  else if(kind==='pnote'&&el.getAttribute('data-no')!=='')dispatch('PLAYER_NOTE_SET',{team:k,no:Number(el.getAttribute('data-no')),note:String(val||'').trim().slice(0,10)});")
# 打背號：名冊有備註就帶
one("      if(bn&&(!curNm||curNm===ob))dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bn});",
    "      if(bn&&(!curNm||curNm===ob))dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bn});\n      var bnn=bookNote(t,n);if(bnn)dispatch('PLAYER_NOTE_SET',{team:k,no:n,note:bnn});")
one("    if(bn)dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bn});","    if(bn)dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bn});\n    var bnt2=bookNote(t,n);if(bnt2)dispatch('PLAYER_NOTE_SET',{team:k,no:n,note:bnt2});")
# 記錄表、協會記錄表印備註
one("ctFit(c1+3,c2-3,y,p.name||'',12,'middle')","ctFit(c1+3,c2-3,y,pnm(p),12,'middle')")
one("'</td><td>'+(p?esc(p.name):'')+'</td></tr>'}","'</td><td>'+(p?esc(pnm(p)):'')+'</td></tr>'}")
# 分享出去不帶備註（跟姓名一樣）
one("(d.snapshot.players||[]).forEach(function(p){if(p)p.name=''});","(d.snapshot.players||[]).forEach(function(p){if(p){p.name='';delete p.note}});")

# ---------- 8 挑球員：一般／自由 ----------
one("function ipkPool(team){var by={};","function ipkModeHtml(x,k){var lb=x.mode==='lib';return '<div class=\"ipkmode\" role=\"group\" aria-label=\"點背號時\"><span>現在點的是</span><div class=\"seg\"><button data-act=\"ipkmode\" data-team=\"'+k+'\" data-v=\"reg\" aria-pressed=\"'+!lb+'\">一般球員</button><button data-act=\"ipkmode\" data-team=\"'+k+'\" data-v=\"lib\" aria-pressed=\"'+lb+'\">自由球員（L）</button></div></div>'}\nfunction ipkPool(team){var by={};")
one("nsel=Object.keys(x.sel).length;\n","nsel=Object.keys(x.sel).length,nlib=Object.keys(x.lib||{}).length;\n")
one("照球隊交的名單點背號，點到的會打勾；隊長、自由球員之後再指定。</p>'+","照球隊交的名單點背號，點到的會打勾；自由球員切到「自由球員（L）」再點。隊長之後再指定。</p>'+ipkModeHtml(x,k)+")
one("""var on=!!x.sel[p.no];return '<button class="ipk'+(p.add?' add':'')+'" data-act="ipktog" data-team="'+k+'" data-no="'+p.no+'" aria-pressed="'+on+'"><b>'+p.no+'</b>'""",
    """var on=!!x.sel[p.no],lb=!!(x.lib&&x.lib[p.no]);return '<button class="ipk'+(p.add?' add':'')+(lb?' lib':'')+'" data-act="ipktog" data-team="'+k+'" data-no="'+p.no+'" aria-pressed="'+(on||lb)+'"'+(lb?' aria-label="'+p.no+' 號 自由球員"':'')+'><b>'+p.no+'</b>'+(lb?'<i class="ipkl" aria-hidden="true">L</i>':'')""")
one("""'+(nsel?'':' disabled')+'>確定，放進名單（'+nsel+' 人）</button>""","""'+(nsel+nlib?'':' disabled')+'>確定，放進名單（'+nsel+' 人'+(nlib?'＋自由 '+nlib:'')+'）</button>""")
import re
m=re.search(r"    case 'ipktog': [^\n]*\n",s);assert m
s=s.replace(m.group(0),r"""    case 'ipkmode': if(ui.sheet&&ui.sheet.type==='imppick')ui.sheet.mode=b.getAttribute('data-v')==='lib'?'lib':'reg'; break;
    case 'ipktog': var it=ui.sheet,ino=Number(b.getAttribute('data-no'));if(it&&it.type==='imppick'){it.lib=it.lib||{};
      if(it.mode==='lib'){if(it.lib[ino])delete it.lib[ino];else if(Object.keys(it.lib).length<MAX_LIBEROS){delete it.sel[ino];it.lib[ino]=1}else ui.toast={t:'自由球員最多 '+MAX_LIBEROS+' 位',until:Date.now()+3000}}
      else if(it.lib[ino]){delete it.lib[ino];if(Object.keys(it.sel).length<MAX_PLAYERS)it.sel[ino]=1}
      else if(it.sel[ino])delete it.sel[ino];else if(Object.keys(it.sel).length<MAX_PLAYERS)it.sel[ino]=1;else ui.toast={t:'一般球員最多 '+MAX_PLAYERS+' 位；自由球員請切到「自由球員（L）」再點',until:Date.now()+3500}} break;
""",1)
one("var ap=ipkPool(ia.pick.team).map(function(p){return p.no}).concat(ia.extra);","var ap=ipkPool(ia.pick.team).map(function(p){return p.no}).concat(ia.extra).filter(function(n){return !(ia.lib&&ia.lib[n])});")
one("ix.extra.push(nn);if(Object.keys(ix.sel).length<MAX_PLAYERS)ix.sel[nn]=1}","ix.extra.push(nn);ix.lib=ix.lib||{};if(ix.mode==='lib'){if(Object.keys(ix.lib).length<MAX_LIBEROS)ix.lib[nn]=1}else if(Object.keys(ix.sel).length<MAX_PLAYERS)ix.sel[nn]=1}")
one("if(ipkPool(ix.pick.team).some(function(p){return p.no===nn})||ix.extra.indexOf(nn)>=0){if(!ix.sel[nn]&&Object.keys(ix.sel).length<MAX_PLAYERS)ix.sel[nn]=1;break}",
    "if(ipkPool(ix.pick.team).some(function(p){return p.no===nn})||ix.extra.indexOf(nn)>=0){ix.lib=ix.lib||{};if(ix.mode==='lib'){if(!ix.lib[nn]&&Object.keys(ix.lib).length<MAX_LIBEROS){delete ix.sel[nn];ix.lib[nn]=1}}else if(!ix.sel[nn]&&Object.keys(ix.sel).length<MAX_PLAYERS){delete ix.lib[nn];ix.sel[nn]=1}break}")
one("""      if(act==='ipkok'){var bkn={};ipkPool(io.pick.team).forEach(function(p){bkn[p.no]=p.name||''});
        Object.keys(io.sel).map(Number).sort(function(a,b){return a-b}).forEach(function(n){dispatch('PLAYER_ADDED',{team:k,no:n});if(bkn[n])dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bkn[n]})})}""",
"""      if(act==='ipkok'){var bkn={},bkt={};ipkPool(io.pick.team).forEach(function(p){bkn[p.no]=p.name||'';bkt[p.no]=p.note||''});
        var ipadd=function(n){dispatch('PLAYER_ADDED',{team:k,no:n});if(bkn[n])dispatch('PLAYER_NAME_SET',{team:k,no:n,name:bkn[n]});if(bkt[n])dispatch('PLAYER_NOTE_SET',{team:k,no:n,note:bkt[n]})};
        Object.keys(io.sel).map(Number).sort(function(a,b){return a-b}).forEach(ipadd);
        Object.keys(io.lib||{}).map(Number).sort(function(a,b){return a-b}).forEach(function(n){ipadd(n);dispatch('LIBERO_SET',{team:k,no:n,on:true})})}""")
# ipkPool 帶備註
one("if(p&&typeof p.no==='number'&&!by[p.no])by[p.no]={no:p.no,name:p.name||''};","if(p&&typeof p.no==='number'&&!by[p.no]){by[p.no]={no:p.no,name:p.name||''};if(p.note)by[p.no].note=p.note}")

# ---------- 6 deuce 上限 ----------
one("""<div class="scmeta"><div class="seg scstage" role="group" aria-label="賽別">'+STAGES.map(function(q){return '<button data-act="scstage" data-v="'+q+'" aria-pressed="'+((f.stage||'預賽')===q)+'">'+q+'</button>'}).join('')+'</div></div>""",
    """<div class="scmeta"><div class="seg scstage" role="group" aria-label="賽別">'+STAGES.map(function(q){return '<button data-act="scstage" data-v="'+q+'" aria-pressed="'+((f.stage||'預賽')===q)+'">'+q+'</button>'}).join('')+'</div></div><div class="scmeta sccapr"><span class="muted">Deuce 上限</span><div class="seg sccap" role="group" aria-label="Deuce 上限"><button data-act="sccap" data-v="" aria-pressed="'+!f.dcap+'">無上限</button><button data-act="sccap" data-v="30/30/20" aria-pressed="'+(f.dcap==='30/30/20')+'">30・30・20</button></div></div>""")
one("    case 'scstage': if(x&&x.f){x.f.stage=b.getAttribute('data-v');x.warn=null} return true;",
    "    case 'scstage': if(x&&x.f){x.f.stage=b.getAttribute('data-v');x.warn=null} return true;\n    case 'sccap': if(x&&x.f){x.f.dcap=b.getAttribute('data-v')||'';x.warn=null} return true;")
one("case 'scstage': case 'scref':","case 'scstage': case 'sccap': case 'scref':")
one("if(it)return {type:'scedit',id:it.id,f:{date:it.date,time:it.time,court:it.court,division:it.division,t1:it.t1||'',t2:it.t2||'',n1:it.n1||'',n2:it.n2||'',r1:it.r1||'',r2:it.r2||'',stage:stageOf(it)}};",
    "if(it)return {type:'scedit',id:it.id,f:{date:it.date,time:it.time,court:it.court,division:it.division,t1:it.t1||'',t2:it.t2||'',n1:it.n1||'',n2:it.n2||'',r1:it.r1||'',r2:it.r2||'',stage:stageOf(it),dcap:it.dcap||''}};")
one("t1:'',t2:'',n1:'',n2:'',r1:'',r2:'',stage:same?stageOf(last):'預賽'}};","t1:'',t2:'',n1:'',n2:'',r1:'',r2:'',stage:same?stageOf(last):'預賽',dcap:same&&last.dcap||''}};")
one("it.stage=g.stage&&g.stage!=='預賽'?g.stage:'';it.at=now;","it.stage=g.stage&&g.stage!=='預賽'?g.stage:'';if(g.dcap)it.dcap=g.dcap;else delete it.dcap;it.at=now;")
one("t1:'',t2:'',n1:'',n2:'',r1:'',r2:'',stage:stageOf(it)},saved:","t1:'',t2:'',n1:'',n2:'',r1:'',r2:'',stage:stageOf(it),dcap:it.dcap||''},saved:")
one("inf.name=c.name;inf.division=it.division;inf.game=String(schedNos(c)[it.id]||'');inf.date=it.date||today();inf.time=it.time||'';inf.court=it.court||'';",
    "inf.name=c.name;inf.division=it.division;inf.game=String(schedNos(c)[it.id]||'');inf.date=it.date||today();inf.time=it.time||'';inf.court=it.court||'';\n  String(it.dcap||'').split('/').forEach(function(v,i){var n=Number(v);if(i<3&&n>=5&&n<=99)inf['c'+(i+1)]=n}); // 11/30 賽程帶 deuce 上限")
one("['time','end','court','t1','t2','n1','n2','mid','r1','r2','stage'].every(","['time','end','court','t1','t2','n1','n2','mid','r1','r2','stage','dcap'].every(")

# ---------- 9 時間：24 小時數字鍵 ----------
one("    field('i-time','時間',i.time,lk,{field:'time',kind:'info',type:'time'})+","    timeFieldHtml(i,lk)+")
one("function infoHtml(s){",r"""/* 11/30 比賽時間：自己的數字鍵（24 小時制），不用手機的上午／下午選單；0～6 點提醒 */
function hmPad(n){return ('0'+n).slice(-2)}
function earlyPm(hm){var m=String(hm||'').match(/^(\d\d):(\d\d)$/);return m&&+m[1]<=6?hmPad(+m[1]+12)+':'+m[2]:''}
function timeFieldHtml(i,lk){var hm=String(i.time||''),pm=earlyPm(hm);
  return '<label for="i-time">時間<button type="button" id="i-time" class="tmbtn" data-act="itopen"'+(lk?' disabled':'')+'>'+(hm?'<b>'+esc(hm)+'</b>':'<span class="muted">點這裡打時間</span>')+'</button></label>'+
    (pm&&!lk?'<div class="wide earlyw" role="alert"><span>時間是 <b>'+esc(hm)+'</b>，是凌晨嗎？</span><button data-act="itpm">改成下午 '+pm+'</button></div>':'')}
function infoHtml(s){""")
A1=anchor("  }else if(x.type==='lic'){","  }else if(x.type==='imppick'){")
one(A1,r"""  }else if(x.type==='itime'){
    var tb=x.tbuf||'',kk='';[1,2,3,4,5,6,7,8,9,0].forEach(function(n){kk+='<button data-act="itk" data-v="'+n+'"'+(scTkOk(tb,n)?'':' disabled')+'>'+n+'</button>'});
    kk+='<button class="sctkdel" data-act="itkdel" aria-label="刪除"'+(tb?'':' disabled')+'>⌫</button>';
    var pmT=x.ask?earlyPm(scTkFmt(tb)):'';
    h='<h2>比賽時間</h2><div class="sctin"><div class="sctdisp" role="status" aria-label="打的時間 '+(tb||'還沒打')+'"><b>'+scTkFmt(tb)+'</b><span class="muted">24 小時制，打四個數字：下午 4 點打 1600</span></div><div class="sctkp">'+kk+'</div>'+(x.err?'<p class="cuperr" role="alert">'+esc(x.err)+'</p>':'')+'</div>'+
      (x.ask?'<div class="warning earlyw" role="alert"><b>'+scTkFmt(tb)+' 是凌晨嗎？</b><div class="row"><button class="primary" data-act="itpm">改成下午 '+pmT+'</button><button data-act="itam">是凌晨，沒錯</button></div></div>':'')+
      '<div class="row itbtns"><button data-act="itnone">清除時間</button><button data-act="close">取消</button>'+(x.ask?'':'<button class="primary" data-act="itok">完成</button>')+'</div>';
"""+A1)
A2=anchor("    case 'licgo':","    case 'ldgo':")
one(A2,r"""    case 'itopen': ui.sheet={type:'itime',tbuf:''}; break;
    case 'itk': var xt=ui.sheet;if(xt&&xt.type==='itime'&&scTkOk(xt.tbuf||'',+b.getAttribute('data-v'))){xt.tbuf=(xt.tbuf||'')+b.getAttribute('data-v');xt.err='';xt.ask=false} break;
    case 'itkdel': var xd=ui.sheet;if(xd&&xd.type==='itime'){xd.tbuf=(xd.tbuf||'').slice(0,-1);xd.err='';xd.ask=false} break;
    case 'itok': case 'itam': var xo=ui.sheet;if(!xo||xo.type!=='itime')break;var ce=scTkCheck(xo.tbuf||'');if(ce){xo.err=ce;break}
      if(act==='itok'&&earlyPm(scTkFmt(xo.tbuf))){xo.ask=true;break}
      dispatch('INFO_SET',{field:'time',value:scTkFmt(xo.tbuf)}); ui.sheet=null; break;
    case 'itpm': var xp=ui.sheet&&ui.sheet.type==='itime'?ui.sheet:null,pmv=earlyPm(xp?scTkFmt(xp.tbuf||''):s.info.time);
      if(pmv){dispatch('INFO_SET',{field:'time',value:pmv});ui.toast={t:'時間改成 '+pmv,until:Date.now()+2500}} if(xp)ui.sheet=null; break;
    case 'itnone': dispatch('INFO_SET',{field:'time',value:''}); ui.sheet=null; break;
"""+A2)

# ---------- 12 經過 ----------
one("  var n=Math.max(0,Math.floor(((to?new Date(to):new Date())-new Date(from))/1000));\n",
    "  var n=Math.max(0,Math.floor(((to?new Date(to):new Date())-new Date(from))/1000));\n  if(!to&&n>10800)return '—'; // 11/30 還沒結束、超過 3 小時（例如好幾天前開的局）：不顯示\n")

# ---------- 13 載入鈕原地換字 ----------
one("    var ld=document.getElementById('rld-'+k);if(ld){var lh=loadBtnHtml(m,s,k);if(ld.innerHTML!==lh)ld.innerHTML=lh}",
    "    var ld=document.getElementById('rld-'+k);if(ld){var lh=loadBtnHtml(m,s,k);if(ld.innerHTML!==lh)rldSwap(ld,lh)}")
one("function loadBtnHtml(m,s,k){",r"""/* 11/30 打完隊名直接點載入鈕：失焦時先更新按鈕，整顆換掉會吃掉這次點擊；同一顆按鈕原地換字和動作 */
function rldSwap(box,html){var old=box.querySelector('button'),tmp=document.createElement('div');tmp.innerHTML=html;var nb=tmp.querySelector('button');
  if(!old||!nb){box.innerHTML=html;return}
  [].slice.call(old.attributes).forEach(function(a){if(!nb.hasAttribute(a.name))old.removeAttribute(a.name)});
  [].slice.call(nb.attributes).forEach(function(a){old.setAttribute(a.name,a.value)});old.innerHTML=nb.innerHTML}
function loadBtnHtml(m,s,k){""")

# ---------- 14 積分表兩層表頭 ----------
one("""<th colspan="3" class="rkgh">場次</th><th rowspan="2">積分</th><th rowspan="2">勝局:敗局<small>局數比</small></th><th rowspan="2">得分:失分<small>得失分比</small></th><th rowspan="2" class="rkdc"><span class="vh">明細</span></th></tr><tr><th>勝</th><th>敗</th><th>剩</th></tr>""",
    """<th colspan="3" class="rkgh">場次</th><th rowspan="2">積分</th><th class="rkgh">局數</th><th class="rkgh">得失分</th><th rowspan="2" class="rkdc"><span class="vh">明細</span></th></tr><tr><th>勝</th><th>敗</th><th>剩</th><th>勝:敗<small>比值</small></th><th>得:失<small>比值</small></th></tr>""")

# ---------- CSS ----------
one("</style>","""/* 11/30 備註、挑自由球員、時間鍵、deuce 上限 */
.rr{grid-template-columns:42px minmax(0,1fr) 3.4em}
.rr input.pnote{font-size:12px;border-left:1px dashed var(--line);text-align:center;padding:0 2px;color:var(--ink)}
.rr input.pnote::placeholder{color:var(--muted);opacity:.7}
.bknote{display:inline-block;font-size:12px;padding:0 6px;border:1px solid var(--ink);border-radius:99px;margin-left:4px}
.ipkmode{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}.ipkmode>span{font-size:14px;color:var(--muted)}.ipkmode .seg{flex:1;min-width:220px}
.ipk.lib{border-style:solid;outline-style:dashed}
.ipkl{position:absolute;top:2px;left:5px;font-style:normal;font-size:12px;font-weight:900;background:var(--ink);color:var(--card);border-radius:4px;padding:0 4px;line-height:1.3}
.ipk.lib[aria-pressed="true"]::after{content:none}
.tmbtn{width:100%;min-height:44px;justify-content:flex-start;text-align:left;font-family:var(--num);font-size:18px}
.earlyw{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border:2px solid #B3261E;border-radius:10px;background:var(--card)}
.earlyw button{width:auto;min-height:40px}
.itbtns{display:flex;gap:8px}.itbtns button{flex:1}
.sccapr{display:flex;align-items:center;gap:8px}.sccapr>span{flex:none;font-size:14px}.sccap{flex:1}
</style>""")
open(SRC,'w',encoding='utf8').write(s);print('ok')
